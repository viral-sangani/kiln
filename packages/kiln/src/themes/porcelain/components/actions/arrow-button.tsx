/*!
 * Kiln · Porcelain · Arrow button
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/expanding-arrow-button.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: design tokens instead of fixed colours (the trail fades by opacity, so it works on both variants
 * and in Dark); Kiln's API (`variant`, `size`, `href` for a link); the knob widens on hover only for a pointer that
 * can hover, and on keyboard focus but not a mouse press; the shared reduced-motion hook and Kiln's springs.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useState, type ComponentProps, type ReactNode } from "react";
import { motion } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { isFocusVisible } from "../../../../core/controls.js";

export type ArrowButtonVariant = "primary" | "secondary";
export type ArrowButtonSize = "md" | "lg";

type Native = Omit<ComponentProps<"button">, "children" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd">;

export interface ArrowButtonProps extends Native {
  /** The call to action, e.g. "Start building". */
  children: ReactNode;
  /** Primary is the dark pill with a light knob; Secondary is the light pill with a dark knob. */
  variant?: ArrowButtonVariant;
  /** 48 or 56 px tall. */
  size?: ArrowButtonSize;
}

const SIZES: Record<ArrowButtonSize, { box: string; knob: number; label: string; chevron: string }> = {
  md: { box: "h-12 min-w-56 p-1", knob: 40, label: "ml-[56px] mr-5 text-body-lg", chevron: "h-5 w-3.5" },
  lg: { box: "h-14 min-w-64 p-1.5", knob: 44, label: "ml-[64px] mr-6 text-lead", chevron: "h-6 w-4" },
};

const VARIANTS: Record<ArrowButtonVariant, { box: string; knob: string }> = {
  primary: { box: "bg-contrast text-on-contrast shadow-button-primary", knob: "bg-on-contrast text-contrast" },
  secondary: { box: "bg-panel text-ink shadow-button dark:bg-float", knob: "bg-contrast text-on-contrast" },
};

// Each chevron in the trail is fainter than the one before, so the knob reads as motion toward the label's end.
const TRAIL = [1, 0.78, 0.54, 0.32, 0.16];

function DottedChevron({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 20 28" fill="currentColor" aria-hidden="true" focusable="false" className={className}>
      <circle cx="4" cy="4" r="2" />
      <circle cx="10" cy="9" r="2" />
      <circle cx="16" cy="14" r="2" />
      <circle cx="10" cy="19" r="2" />
      <circle cx="4" cy="24" r="2" />
    </svg>
  );
}

/**
 * A large pill call to action whose round knob of dotted chevrons stretches across the button on hover or keyboard
 * focus, trailing fainter chevrons toward the end, while the label slides out of its way. For one hero action, such
 * as starting a sign-up; use Button everywhere else.
 */
export function ArrowButton({
  children,
  variant = "primary",
  size = "md",
  type = "button",
  disabled,
  onPointerEnter,
  onPointerLeave,
  onFocus,
  onBlur,
  className = "",
  ...rest
}: ArrowButtonProps) {
  const buttonSkin = useSkin("button", variant, disabled);
  const reduce = useReduceMotion();
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const active = !disabled && (hovered || focused);
  const s = SIZES[size];
  const v = VARIANTS[variant];
  const fade = { duration: reduce ? 0 : durations.fast, ease: easings.out };
  const inset = size === "md" ? 4 : 6;

  return (
    <motion.button
      {...buttonSkin?.host}
      {...rest}
      type={type}
      disabled={disabled}
      data-active={active || undefined}
      onPointerEnter={(event) => {
        // A finger "enters" on tap; only a pointer that can hover stretches the knob.
        if (event.pointerType !== "touch") setHovered(true);
        onPointerEnter?.(event);
      }}
      onPointerLeave={(event) => {
        setHovered(false);
        onPointerLeave?.(event);
      }}
      onFocus={(event) => {
        if (isFocusVisible(event.currentTarget)) setFocused(true);
        onFocus?.(event);
      }}
      onBlur={(event) => {
        setFocused(false);
        onBlur?.(event);
      }}
      whileTap={reduce || disabled ? undefined : { scale: 0.97 }}
      transition={springs.snap}
      className={`relative isolate inline-flex shrink-0 select-none items-center overflow-hidden rounded-full font-medium tracking-[-0.01em] outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page disabled:pointer-events-none disabled:opacity-[0.45] ${s.box} ${v.box} ${className}`}
    >
      {buttonSkin?.layer}
      <motion.span
        aria-hidden="true"
        initial={false}
        animate={{ width: active ? `calc(100% - ${inset * 2}px)` : s.knob }}
        transition={reduce ? { duration: 0 } : springs.glide}
        style={{ top: inset, bottom: inset, left: inset }}
        className={`absolute z-10 overflow-hidden rounded-full ${v.knob}`}
      >
        <motion.span initial={false} animate={{ opacity: active ? 0 : 1 }} transition={fade} className="absolute inset-y-0 left-0 grid place-items-center" style={{ width: s.knob }}>
          <DottedChevron className={s.chevron} />
        </motion.span>
        <span className="absolute inset-0 flex items-center justify-around px-3">
          {TRAIL.map((opacity, index) => (
            <motion.span
              key={opacity}
              initial={false}
              animate={{ opacity: active ? opacity : 0, x: active || reduce ? 0 : -6 }}
              transition={{ duration: reduce ? 0 : 0.18, delay: active && !reduce ? 0.04 + index * 0.025 : 0, ease: easings.out }}
              className="inline-grid place-items-center"
            >
              <DottedChevron className={s.chevron} />
            </motion.span>
          ))}
        </span>
      </motion.span>
      <motion.span
        initial={false}
        animate={{ opacity: active ? 0 : 1, x: active && !reduce ? 6 : 0 }}
        transition={{ duration: reduce ? 0 : 0.12, ease: easings.out }}
        className={`relative z-0 whitespace-nowrap ${s.label}`}
      >
        {children}
      </motion.span>
    </motion.button>
  );
}
