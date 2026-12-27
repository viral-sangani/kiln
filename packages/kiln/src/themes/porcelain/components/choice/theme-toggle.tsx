/*!
 * Kiln · Porcelain · Theme toggle
 * Ported from UI Stacks (https://github.com/nazmijavier/uistacks), components/choice/theme-toggle.tsx @ 71248f2.
 * Copyright (c) 2026 UI Stacks (Meya Lab). MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from Arc (https://github.com/kuratlielia/uiarc), registry/components/theme-switch/theme-switch.tsx @ 8302b52
 * (the button; eclipse, split and rise rebuilt from their descriptions). Copyright (c) 2026 Elia Kuratli.
 * Also from beUI (https://github.com/starc007/ui-components), components/motion/theme-toggle.tsx @ 76c1804 (the
 * reveal). Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: design tokens and theme utilities, the shared reduced-motion hook, motion tokens.
 * Also: a "button" variant, one icon button that turns between Sun and Moon; `transition` repaints the page with a
 * reveal, eclipse, split or rise on the View Transitions API, and applies the change at once without it or with reduced
 * motion.
 */
"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from "motion/react";
import { Moon, Sun } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { springs } from "../../../../core/motion.js";
import { themeTransition, type ThemeTransitionEffect } from "../../../../core/forms.js";
import { IconButton } from "../actions/icon-button.js";
import { fillLabel, isRtl, logicalKey } from "../../../../core/controls.js";

export type ThemeMode = "light" | "dark";
/** How the page changes theme: at once, a cross-fade, or a shaped wipe (see ThemeToggleProps.transition). */
export type ThemeToggleTransition = ThemeTransitionEffect;
export type ThemeToggleVariant = "segmented" | "button";

export interface ThemeToggleProps {
  value?: ThemeMode;
  defaultValue?: ThemeMode;
  onValueChange?: (mode: ThemeMode) => void;
  /** Segmented: Light and Dark side by side with a sliding thumb. Button: one round button whose sun turns into the
   *  moon, a toggle named "Dark mode" (`content` doesn't apply). */
  variant?: ThemeToggleVariant;
  /** How the whole page changes to the picked theme (View Transitions; at once where unsupported or with reduced
   *  motion). "reveal": a circle grows from the toggle. "eclipse": the next theme's disc crosses the page. "split": it
   *  opens from a seam down the middle. "rise": it rises from the bottom edge. "fade": a cross-fade. "none" (default).
   *  Apply the theme synchronously in onValueChange, e.g. by setting state that toggles the `.dark` class. */
  transition?: ThemeToggleTransition;
  /** Icons only (74 × 36, for headers and sidebars) or the mode names (138 × 36, for settings pages). */
  content?: "icons" | "labels";
  /** The names of the two modes: shown with `content="labels"`, and always the radios' accessible names. */
  lightLabel?: string;
  darkLabel?: string;
  /** Swap the 16 px glyphs (Lucide Sun and Moon by default). */
  lightIcon?: ReactNode;
  darkIcon?: ReactNode;
  disabled?: boolean;
  className?: string;
  /** Names the group (default "Theme"), or the button with variant="button" (default "Dark mode"). */
  "aria-label"?: string;
  "aria-labelledby"?: string;
  /** Ties the group to a note, such as a settings row's hint. */
  "aria-describedby"?: string;
  /** The other words it writes itself, to translate them, e.g. `{ theme: "Design", darkMode: "{dark}-Modus" }`. */
  labels?: Partial<ThemeToggleLabels>;
}

/** The words Theme toggle writes itself, besides `lightLabel` and `darkLabel`. */
export interface ThemeToggleLabels {
  /** Names the group with no `aria-label`: "Theme". */
  theme: string;
  /** Names the button with variant="button" and no `aria-label`; `{dark}` is `darkLabel`: "{dark} mode". */
  darkMode: string;
}

const DEFAULT_LABELS: ThemeToggleLabels = {
  theme: "Theme",
  darkMode: "{dark} mode",
};

// "Spring Gentle" on the kit's 180 ms base: the thumb slides and the picked glyph turns upright.
const gentle = { type: "spring", visualDuration: 0.18, bounce: 0.18 } as const;
const ring = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";
// The glyph angles (CSS, clockwise) when the mode is not picked: the sun turns back 45°, the moon tips 30° so its
// opening faces right. Picking a mode turns its glyph upright.
const REST = { light: -45, dark: 30 } as const;

/**
 * Light or Dark: two segments on a grey track, one white thumb that slides under the picked mode.
 * It only reports the choice; apply the theme yourself (a `.dark` class, a data attribute, a cookie).
 */
export function ThemeToggle({
  value,
  defaultValue = "light",
  onValueChange,
  variant = "segmented",
  transition = "none",
  content = "icons",
  lightLabel = "Light",
  darkLabel = "Dark",
  lightIcon,
  darkIcon,
  disabled = false,
  className = "",
  "aria-label": ariaLabel,
  "aria-labelledby": labelledBy,
  "aria-describedby": describedBy,
  labels: labelsProp,
}: ThemeToggleProps) {
  const words = { ...DEFAULT_LABELS, ...labelsProp };
  const reduce = useReduceMotion();
  const [own, setOwn] = useState<ThemeMode>(defaultValue);
  const mode = value ?? own;
  const labels = content === "labels";
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  // One motion value places the thumb (0 Light, 1 Dark). The segments split the track in two equal columns, so
  // the thumb's left edge runs from 4 px to half the track plus 1 px (the 2 px gap): true at any width or zoom.
  const t = useMotionValue(mode === "dark" ? 1 : 0);
  const left = useTransform(t, (v) => `calc(4px + ${v.toFixed(4)} * (50% - 3px))`);
  useEffect(() => {
    const to = mode === "dark" ? 1 : 0;
    if (reduce) {
      t.set(to);
      return;
    }
    const run = animate(t, to, gentle);
    return () => run.stop();
  }, [mode, reduce, t]);

  const pick = (next: ThemeMode, from?: Element | null) => {
    if (disabled || next === mode) return;
    themeTransition(
      () => {
        if (value === undefined) setOwn(next);
        onValueChange?.(next);
      },
      { effect: transition, from, forward: next === "dark", reduce },
    );
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    const key = logicalKey(e.key, isRtl(e.currentTarget));
    const next: ThemeMode | undefined =
      key === "ArrowRight" || key === "ArrowDown" || key === "End"
        ? "dark"
        : key === "ArrowLeft" || key === "ArrowUp" || key === "Home"
          ? "light"
          : undefined;
    if (!next) return;
    e.preventDefault();
    const target = buttons.current[next === "light" ? 0 : 1];
    target?.focus();
    pick(next, target);
  };

  const segments = [
    { mode: "light" as const, label: lightLabel, icon: lightIcon ?? <Sun size={16} strokeWidth={1.5} /> },
    { mode: "dark" as const, label: darkLabel, icon: darkIcon ?? <Moon size={16} strokeWidth={1.5} /> },
  ];

  if (variant === "button") {
    const dark = mode === "dark";
    return (
      <IconButton
        variant="soft"
        aria-label={ariaLabel ?? fillLabel(words.darkMode, { dark: darkLabel })}
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        aria-pressed={dark}
        disabled={disabled}
        onClick={(e) => pick(dark ? "light" : "dark", e.currentTarget)}
        className={className}
      >
        {/* Both glyphs turn the same way (clockwise into Dark, back out of it), so the swap reads as one turn. */}
        <AnimatePresence initial={false} mode="popLayout">
          <motion.span
            key={mode}
            aria-hidden
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.7, rotate: dark ? -30 : 30, filter: "blur(1px)" }}
            animate={{ opacity: 1, scale: 1, rotate: 0, filter: "blur(0px)" }}
            exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, scale: 0.7, rotate: dark ? 30 : -30, filter: "blur(1px)", transition: { duration: 0.15 } }}
            transition={reduce ? { duration: 0.1 } : springs.snap}
            className="grid place-items-center"
          >
            {dark ? (darkIcon ?? <Moon size={16} strokeWidth={1.5} />) : (lightIcon ?? <Sun size={16} strokeWidth={1.5} />)}
          </motion.span>
        </AnimatePresence>
      </IconButton>
    );
  }

  return (
    <div
      role="radiogroup"
      aria-label={labelledBy ? undefined : (ariaLabel ?? words.theme)}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      aria-disabled={disabled || undefined}
      className={`relative inline-grid h-9 shrink-0 grid-cols-[1fr_1fr] gap-0.5 rounded-full bg-tint p-1 transition-colors duration-200 ${disabled ? "opacity-50" : ""} ${className}`}
    >
      <motion.span
        aria-hidden
        style={{ insetInlineStart: left, width: "calc(50% - 5px)" }}
        className="absolute inset-y-1 rounded-full bg-panel shadow-[inset_0_0_0_1px_var(--kiln-line)] transition-colors duration-200 dark:shadow-none"
      />
      {segments.map((s, i) => {
        const on = s.mode === mode;
        return (
          <button
            key={s.mode}
            ref={(el) => {
              buttons.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={labels ? undefined : s.label}
            title={labels ? undefined : s.label}
            tabIndex={on && !disabled ? 0 : -1}
            disabled={disabled}
            onClick={(e) => pick(s.mode, e.currentTarget)}
            onKeyDown={onKeyDown}
            className={`relative flex h-7 min-w-0 items-center justify-center whitespace-nowrap rounded-full transition-colors duration-200 disabled:cursor-not-allowed ${
              labels ? "min-w-16 px-3 text-label font-medium leading-5 tracking-[-0.003em]" : "w-8"
            } ${on ? "text-ink" : labels ? "text-ink-muted enabled:hover:text-ink" : "text-ink-faint enabled:hover:text-ink"} ${ring}`}
          >
            {labels ? (
              s.label
            ) : (
              <motion.span
                aria-hidden
                initial={false}
                animate={{ rotate: on ? 0 : REST[s.mode] }}
                transition={reduce ? { duration: 0 } : gentle}
                className="grid size-4 place-items-center [&_svg]:size-4"
              >
                {s.icon}
              </motion.span>
            )}
          </button>
        );
      })}
    </div>
  );
}
