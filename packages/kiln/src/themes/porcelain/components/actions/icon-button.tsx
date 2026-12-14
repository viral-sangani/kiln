/*!
 * Kiln · Porcelain · Icon button
 * Ported from UI Stacks (https://github.com/nazmijavier/uistacks), components/actions/icon-button.tsx @ 71248f2.
 * Copyright (c) 2026 UI Stacks (Meya Lab). MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: design tokens and theme utilities, the shared reduced-motion hook, motion tokens.
 * Also: a position utility in `className` (absolute, fixed or sticky) replaces the button's own `relative`.
 */
"use client";

import type { ComponentProps, ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { springs } from "../../../../core/motion.js";
import { useSkin } from "../../../../core/skin.js";

export type IconButtonVariant = "solid" | "outline" | "ghost" | "soft";
export type IconButtonShape = "circle" | "square";
export type IconButtonSize = "xs" | "sm" | "md" | "lg";

type NativeButton = Omit<ComponentProps<"button">, "children" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd">;

export interface IconButtonProps extends NativeButton {
  /** Required: the button has no visible text. Mention the indicator too, e.g. "Notifications, 3 unread". */
  "aria-label": string;
  /** The glyph. Sized for you: 16 px at XS, 20 px from SM. */
  children: ReactNode;
  /** The Figma "Style" axis. */
  variant?: IconButtonVariant;
  shape?: IconButtonShape;
  /** 28, 32, 36 and 40 px. */
  size?: IconButtonSize;
  /** A small dot in the top corner, e.g. unread notifications. It pops in and out. */
  indicator?: boolean;
}

const spring = springs.glide;
// A caller's absolute, fixed or sticky (in `className`) replaces the button's own `relative`.
const POSITIONED = /(?:^|\s)(?:absolute|fixed|sticky)(?=\s|$)/;

const SIZES: Record<IconButtonSize, { box: string; round: string; dot: string }> = {
  xs: { box: "size-7 [&_svg]:size-4", round: "rounded-control-xs", dot: "right-0.5 top-0.5 size-[7px]" },
  sm: { box: "size-8 [&_svg]:size-5", round: "rounded-control-sm", dot: "right-0.5 top-0.5 size-2" },
  md: { box: "size-9 [&_svg]:size-5", round: "rounded-control", dot: "right-[3px] top-[3px] size-2" },
  lg: { box: "size-10 [&_svg]:size-5", round: "rounded-control", dot: "right-[3px] top-[3px] size-2.5" },
};

// Hover and press tint a ::before layer under the glyph, so each fill keeps its colour.
const VARIANTS: Record<IconButtonVariant, string> = {
  solid:
    "bg-[image:var(--kiln-button-primary-fill)] text-on-contrast shadow-button-primary before:bg-on-contrast hover:before:opacity-[0.08] active:before:opacity-[0.14]",
  // In Dark a surface fill reads like Soft, so Outline keeps only its line there (as on Button).
  outline:
    "bg-panel text-ink shadow-[0_0_0_1px_var(--kiln-line-soft)] before:bg-ink hover:before:opacity-[0.04] active:before:opacity-[0.08] dark:bg-transparent dark:shadow-[0_0_0_1px_var(--kiln-line)]",
  ghost: "text-ink-muted before:bg-ink hover:text-ink hover:before:opacity-[0.06] active:before:opacity-[0.1]",
  soft: "bg-tint text-ink before:bg-ink hover:before:opacity-[0.04] active:before:opacity-[0.1]",
};

export function IconButton({
  variant = "ghost",
  shape = "circle",
  size = "md",
  indicator = false,
  type = "button",
  disabled,
  children,
  className = "",
  ...rest
}: IconButtonProps) {
  const reduce = useReduceMotion();
  // A theme that draws its material (Liquid Glass) puts it here; it then answers the press itself.
  const skin = useSkin("icon-button", variant, disabled);
  const s = SIZES[size];

  return (
    <motion.button
      {...rest}
      {...skin?.host}
      type={type}
      disabled={disabled}
      whileTap={reduce || skin ? undefined : { scale: disabled ? 1 : 0.92 }}
      transition={spring}
      className={`${POSITIONED.test(className) ? "" : "relative "}isolate inline-grid shrink-0 select-none place-items-center outline-none transition-[box-shadow,color,opacity] before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-[inherit] before:opacity-0 before:transition-opacity before:duration-150 focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page disabled:pointer-events-none disabled:opacity-[0.45] ${s.box} ${shape === "circle" ? "rounded-full" : s.round} ${VARIANTS[variant]} ${className}`}
    >
      {skin?.layer}
      {children}
      <AnimatePresence initial={false}>
        {indicator && (
          <motion.span
            key="indicator"
            aria-hidden
            className={`absolute rounded-full bg-critical ring-2 ring-panel ${s.dot}`}
            initial={reduce ? { opacity: 0 } : { scale: 0 }}
            animate={reduce ? { opacity: 1 } : { scale: 1 }}
            exit={reduce ? { opacity: 0 } : { scale: 0 }}
            transition={{ type: "spring", stiffness: 520, damping: 22 }}
          />
        )}
      </AnimatePresence>
    </motion.button>
  );
}
