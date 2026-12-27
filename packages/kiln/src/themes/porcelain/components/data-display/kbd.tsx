/*!
 * Kiln · Porcelain · Kbd
 * Ported from UI Stacks (https://github.com/nazmijavier/uistacks), components/data-display/kbd.tsx @ 71248f2.
 * Copyright (c) 2026 UI Stacks (Meya Lab). MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: design tokens and theme utilities, the shared reduced-motion hook, motion tokens.
 */
"use client";

import { Fragment, type ComponentProps, type ReactNode } from "react";
import { motion } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { springs } from "../../../../core/motion.js";

export type KbdVariant = "outline" | "soft" | "inverse";
export type KbdSize = "sm" | "md";

type NativeKbd = Omit<ComponentProps<"kbd">, "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd">;

/** The names screen readers and the tooltip give symbol keys. */
export interface KbdLabels {
  /** "Command": ⌘ */
  command: string;
  /** "Shift": ⇧ */
  shift: string;
  /** "Option": ⌥ */
  option: string;
  /** "Control": ⌃ */
  control: string;
  /** "Enter": ↵ */
  enter: string;
  /** "Backspace": ⌫ */
  backspace: string;
  /** "Tab": ⇥ */
  tab: string;
  /** "Escape": ⎋ */
  escape: string;
  /** "Up arrow": ↑ */
  up: string;
  /** "Down arrow": ↓ */
  down: string;
  /** "Left arrow": ← */
  left: string;
  /** "Right arrow": → */
  right: string;
}

const DEFAULT_LABELS: KbdLabels = {
  command: "Command",
  shift: "Shift",
  option: "Option",
  control: "Control",
  enter: "Enter",
  backspace: "Backspace",
  tab: "Tab",
  escape: "Escape",
  up: "Up arrow",
  down: "Down arrow",
  left: "Left arrow",
  right: "Right arrow",
};

export interface KbdProps extends NativeKbd {
  /** The Figma "Style" axis. Inverse sits on dark fills: a Primary button, a tooltip. */
  variant?: KbdVariant;
  /** 20 or 22 px tall. */
  size?: KbdSize;
  /** Draws the key held down: it sinks 1 px and darkens. Wire it to real key presses. */
  pressed?: boolean;
  /** The names of symbol keys, e.g. `{ command: "Commande", option: "Option" }`. */
  labels?: Partial<KbdLabels>;
}

export interface KbdComboProps extends Omit<ComponentProps<"kbd">, "children"> {
  /** The keys in order, e.g. ["⌘", "K"]. */
  keys: string[];
  variant?: KbdVariant;
  size?: KbdSize;
  /** Between keys: nothing for a chord (⌘ K), or a word for a sequence (G then I). */
  separator?: ReactNode;
  /** Labels of the keys to draw held down, e.g. ["⌘"]. */
  pressed?: string[];
  /** The names of symbol keys, passed to each key, e.g. `{ command: "Commande" }`. */
  labels?: Partial<KbdLabels>;
}

// Symbol keys get a readable name as a tooltip.
const NAMES: Record<string, keyof KbdLabels> = {
  "⌘": "command",
  "⇧": "shift",
  "⌥": "option",
  "⌃": "control",
  "↵": "enter",
  "⌫": "backspace",
  "⇥": "tab",
  "⎋": "escape",
  "↑": "up",
  "↓": "down",
  "←": "left",
  "→": "right",
};

const VARIANTS: Record<KbdVariant, { up: string; down: string }> = {
  outline: {
    up: "bg-panel text-ink-muted shadow-[var(--kiln-shadow-hairline),inset_0_-1px_0_var(--kiln-line-faint)]",
    down: "bg-tint text-ink shadow-hairline",
  },
  soft: { up: "bg-tint text-ink-muted", down: "bg-rail text-ink" },
  inverse: {
    up: "bg-[color-mix(in_srgb,var(--kiln-on-contrast)_18%,var(--kiln-contrast))] text-[color:color-mix(in_srgb,var(--kiln-on-contrast)_70%,transparent)]",
    down: "bg-[color-mix(in_srgb,var(--kiln-on-contrast)_30%,var(--kiln-contrast))] text-on-contrast",
  },
};

const SIZES: Record<KbdSize, string> = {
  sm: "h-5 min-w-5 px-1 [&_svg]:size-3.5",
  md: "h-[22px] min-w-[22px] px-1.5 [&_svg]:size-4",
};

export function Kbd({ variant = "outline", size = "sm", pressed = false, labels, title, children, className = "", ...rest }: KbdProps) {
  const reduce = useReduceMotion();
  const v = VARIANTS[variant];
  const key = typeof children === "string" ? NAMES[children] : undefined;
  const name = key ? (labels?.[key] ?? DEFAULT_LABELS[key]) : undefined;
  return (
    <motion.kbd
      dir="ltr"
      {...rest}
      title={title ?? name}
      initial={false}
      animate={{ y: pressed && !reduce ? 1 : 0 }}
      transition={springs.snap}
      className={`inline-grid shrink-0 place-items-center rounded-chip font-sans text-caption font-medium leading-4 transition-[background-color,color,box-shadow] duration-150 ${SIZES[size]} ${pressed ? v.down : v.up} ${className}`}
    >
      {/* Symbol keys read as their name ("Command"), not the raw glyph. */}
      {name ? (
        <>
          <span aria-hidden>{children}</span>
          <span className="sr-only">{name}</span>
        </>
      ) : (
        children
      )}
    </motion.kbd>
  );
}

export function KbdCombo({ keys, variant = "outline", size = "sm", separator, pressed = [], labels, className = "", ...rest }: KbdComboProps) {
  return (
    <kbd dir="ltr" {...rest} className={`inline-flex items-center gap-1 font-sans ${className}`}>
      {keys.map((k, i) => (
        <Fragment key={`${k}-${i}`}>
          {i > 0 && separator != null && (
            <span className={`px-0.5 text-caption font-normal ${variant === "inverse" ? "text-[color:color-mix(in_srgb,var(--kiln-on-contrast)_64%,transparent)]" : "text-ink-muted"}`}>{separator}</span>
          )}
          <Kbd variant={variant} size={size} pressed={pressed.includes(k)} labels={labels}>
            {k}
          </Kbd>
        </Fragment>
      ))}
    </kbd>
  );
}
