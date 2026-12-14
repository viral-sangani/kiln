/*!
 * Kiln · Porcelain · Button
 * Ported from UI Stacks (https://github.com/nazmijavier/uistacks), components/actions/button.tsx @ 71248f2.
 * Copyright (c) 2026 UI Stacks (Meya Lab). MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/motion/button/base.tsx @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: design tokens and theme utilities, the shared reduced-motion hook, motion tokens.
 * Also: a position utility in `className` (absolute, fixed or sticky) replaces the button's own `relative`; `ripple`
 * spreads a soft ripple from where the pointer pressed; a label can truncate, and a screen-reader-only one adds no gap.
 */
"use client";

import { isValidElement, type ComponentProps, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { easings, springs } from "../../../../core/motion.js";
import { useRipples } from "../../../../core/buttons.js";
import { useSkin } from "../../../../core/skin.js";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "destructive";
export type ButtonSize = "xs" | "sm" | "md" | "lg" | "xl";
export type ButtonShape = "pill" | "rounded";

type NativeButton = Omit<ComponentProps<"button">, "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd">;

export interface ButtonProps extends NativeButton {
  /** One Primary per view. Destructive is for actions that delete or can't be undone. */
  variant?: ButtonVariant;
  /** 28, 32, 36, 40 and 48 px tall. */
  size?: ButtonSize;
  /** Pill is fully round; Rounded keeps soft corners. */
  shape?: ButtonShape;
  /** Shows a spinner and ignores clicks while keeping the width. The spinner takes the leading icon's place, or covers the label when there is no icon. */
  loading?: boolean;
  /** Before the label. Sized for you: 16 px at XS and SM, 20 px from MD. */
  leadingIcon?: ReactNode;
  /** After the label, e.g. a chevron. */
  trailingIcon?: ReactNode;
  /** Keys after the label, e.g. ["⌘", "↵"]. */
  shortcut?: string[];
  /** A soft ripple spreads from where the pointer pressed. Off by default; skipped under reduced motion. */
  ripple?: boolean;
}

const spring = springs.glide;
// A caller's absolute, fixed or sticky (in `className`) replaces the button's own `relative`.
const POSITIONED = /(?:^|\s)(?:absolute|fixed|sticky)(?=\s|$)/;

const SIZES: Record<ButtonSize, { box: string; round: string; icon: string; key: string }> = {
  xs: { box: "h-7 gap-1 px-2.5 text-caption leading-4", round: "rounded-control-xs", icon: "[&_svg]:size-4", key: "h-[18px] min-w-[18px] rounded-key" },
  sm: { box: "h-8 gap-1.5 px-3 text-label leading-[18px]", round: "rounded-control-sm", icon: "[&_svg]:size-4", key: "h-[18px] min-w-[18px] rounded-key" },
  md: { box: "h-9 gap-2 px-3.5 text-body leading-5", round: "rounded-control", icon: "[&_svg]:size-5", key: "h-5 min-w-5 rounded-chip" },
  lg: { box: "h-10 gap-2 px-4 text-body-lg leading-5", round: "rounded-control", icon: "[&_svg]:size-5", key: "h-5 min-w-5 rounded-chip" },
  xl: { box: "h-12 gap-2 px-5 text-lead leading-6", round: "rounded-control-lg", icon: "[&_svg]:size-5", key: "h-[22px] min-w-[22px] rounded-chip" },
};

// Hover and press tint a ::before layer that sits under the label, so every fill keeps its own colour.
const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "bg-[image:var(--kiln-button-primary-fill)] text-on-contrast shadow-button-primary before:bg-on-contrast hover:before:opacity-[0.08] active:before:opacity-[0.14]",
  secondary: "bg-panel text-ink shadow-button dark:bg-float after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:opacity-0 after:shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--kiln-ink)_18%,transparent)] dark:after:opacity-100 before:bg-ink hover:before:opacity-[0.04] active:before:opacity-[0.08]",
  // In Dark the drop shadows that lift Secondary don't show, so Outline loses its fill there and keeps only the line.
  outline:
    "bg-panel text-ink shadow-[0_0_0_1px_var(--kiln-line-soft)] before:bg-ink hover:before:opacity-[0.04] active:before:opacity-[0.08] dark:bg-transparent dark:shadow-[0_0_0_1px_var(--kiln-line)]",
  ghost: "text-ink before:bg-ink hover:before:opacity-[0.06] active:before:opacity-[0.1]",
  // A deeper mix of --kiln-critical keeps the white label at AA with Kiln's tokens: 5.7:1 in Light, 5.2:1 in Dark (scripts/check-contrast.mjs).
  destructive:
    "bg-[color-mix(in_srgb,var(--kiln-critical)_85%,black)] text-white shadow-[0_0_0_1px_color-mix(in_srgb,var(--kiln-shade)_8%,transparent)] before:bg-black hover:before:opacity-[0.08] active:before:opacity-[0.16] dark:bg-[color-mix(in_srgb,var(--kiln-critical)_72%,black)]",
};

function Spinner() {
  const reduce = useReduceMotion();
  return (
    <motion.svg
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden
      className="size-5"
      animate={reduce ? { opacity: [1, 0.4, 1] } : { rotate: 360 }}
      transition={reduce ? { duration: 1.4, repeat: Infinity, ease: "easeInOut" } : { duration: 0.75, repeat: Infinity, ease: "linear" }}
    >
      <circle cx="10" cy="10" r="7.25" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2" />
      <path d="M17.25 10A7.25 7.25 0 0 0 10 2.75" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </motion.svg>
  );
}

export function Button({
  variant = "primary",
  size = "md",
  shape = "pill",
  loading = false,
  leadingIcon,
  trailingIcon,
  shortcut,
  ripple = false,
  type = "button",
  disabled,
  onClick,
  onPointerDown,
  children,
  className = "",
  ...rest
}: ButtonProps) {
  const reduce = useReduceMotion();
  // A theme that draws its material (Liquid Glass) puts it here; it then answers the press itself.
  const skin = useSkin("button", variant, disabled);
  const [ripples, spawnRipple, dropRipple] = useRipples(ripple && !reduce);
  const s = SIZES[size];
  // Text for screen readers alone is out of flow: it needs no label box, so it adds no gap beside the icon.
  const unseen = isValidElement<{ className?: string }>(children) && /(?:^|\s)sr-only(?=\s|$)/.test(children.props.className ?? "");
  const hasLabel = !unseen && children !== undefined && children !== null && children !== false && children !== "";
  const pop = reduce ? { opacity: 0 } : { opacity: 0, scale: 0.5 };
  const shown = { opacity: 1, scale: 1 };

  return (
    <motion.button
      {...rest}
      {...skin?.host}
      type={type}
      disabled={disabled}
      aria-busy={loading || rest["aria-busy"] || undefined}
      data-loading={loading || undefined}
      onClick={(e) => {
        if (loading) return e.preventDefault();
        onClick?.(e);
      }}
      onPointerDown={(e) => {
        spawnRipple(e);
        onPointerDown?.(e);
      }}
      // Keep whileTap mounted: removing it mid-press (Enter starts loading) would leave the button scaled down.
      whileTap={reduce || skin ? undefined : { scale: disabled || loading ? 1 : 0.97 }}
      transition={spring}
      className={`${POSITIONED.test(className) ? "" : "relative "}isolate inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap font-medium tracking-[-0.006em] outline-none transition-[box-shadow,color,opacity] before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-[inherit] before:opacity-0 before:transition-opacity before:duration-150 focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page disabled:pointer-events-none disabled:opacity-[0.45] data-[loading]:pointer-events-none ${s.box} ${shape === "pill" ? "rounded-full" : s.round} ${VARIANTS[variant]} ${className}`}
    >
      {skin?.layer}
      {ripples.length > 0 && (
        <span aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit]">
          {ripples.map((r) => (
            <motion.span
              key={r.id}
              className="absolute rounded-full bg-current"
              style={{ left: r.x, top: r.y, width: r.size, height: r.size, x: "-50%", y: "-50%" }}
              initial={{ scale: 0.05, opacity: 0.24 }}
              animate={{ scale: 1, opacity: 0 }}
              transition={{ duration: 0.8, ease: easings.out }}
              onAnimationComplete={() => dropRipple(r.id)}
            />
          ))}
        </span>
      )}
      {leadingIcon && (
        <span className={`grid shrink-0 place-items-center [&>*]:[grid-area:1/1] ${s.icon}`}>
          <motion.span className="grid place-items-center" initial={false} animate={loading ? pop : shown} transition={spring}>
            {leadingIcon}
          </motion.span>
          <AnimatePresence initial={false}>
            {loading && (
              <motion.span key="spinner" className="grid place-items-center" initial={pop} animate={shown} exit={pop} transition={spring}>
                <Spinner />
              </motion.span>
            )}
          </AnimatePresence>
        </span>
      )}
      {/* An icon-only button has no label box: an empty one would still take the gap and push the icon off centre. */}
      {hasLabel || trailingIcon || (shortcut && shortcut.length > 0) ? (
        <motion.span
          // min-w-0, so a label given `truncate` shortens inside a narrow button instead of spilling out of it.
          className="inline-flex min-w-0 items-center gap-[inherit]"
          initial={false}
          animate={{ opacity: loading && !leadingIcon ? 0 : 1 }}
          transition={{ duration: 0.15 }}
        >
          {children}
          {trailingIcon && <span className={`grid shrink-0 place-items-center ${s.icon}`}>{trailingIcon}</span>}
          {shortcut && shortcut.length > 0 && (
            <kbd className="inline-flex items-center gap-1 font-sans">
              {/* The key glyph is a 75% tint of the label and the chip a light wash of it (the wash reads the tinted colour, so 18% lands near 14%): 5:1 or better on the neutral fills. */}
              {shortcut.map((k, i) => (
                <kbd
                  key={`${k}-${i}`}
                  className={`grid place-items-center bg-[color-mix(in_srgb,currentColor_18%,transparent)] px-1 font-sans text-caption font-medium leading-4 text-[color-mix(in_srgb,currentColor_75%,transparent)] ${s.key}`}
                >
                  {k}
                </kbd>
              ))}
            </kbd>
          )}
        </motion.span>
      ) : unseen ? (
        children
      ) : null}
      <AnimatePresence>
        {loading && !leadingIcon && (
          <motion.span key="cover" className={`absolute inset-0 grid place-items-center ${s.icon}`} initial={pop} animate={shown} exit={pop} transition={spring}>
            <Spinner />
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}
