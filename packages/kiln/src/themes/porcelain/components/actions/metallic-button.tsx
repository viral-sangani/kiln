/*!
 * Kiln · Porcelain · Metallic button
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/button/metallic.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: built on Kiln's Button, so it keeps Button's sizes, shapes, icons and shortcut; the chrome is
 * mixed from Kiln's shade and glint tokens instead of fixed greys, and the face is the panel colour, so it sits right in
 * Light and Dark; the shared reduced-motion hook stills the drift and the sweep.
 */
"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { easings } from "../../../../core/motion.js";
import { Button, type ButtonProps, type ButtonSize } from "./button.js";

export interface MetallicButtonProps extends Omit<ButtonProps, "variant" | "loading" | "ripple"> {
  /** Stops the slow drift of the rim and the sweep on hover, keeping the chrome itself, e.g. in a dense toolbar. */
  paused?: boolean;
}

const mix = (shade: number) => `color-mix(in srgb, var(--kiln-shade) ${shade}%, var(--kiln-glint))`;

// Dark and bright bands alternate like polished metal catching a room's light.
const CHROME = `linear-gradient(105deg, var(--kiln-shade) 0%, ${mix(55)} 14%, var(--kiln-glint) 26%, ${mix(68)} 38%, var(--kiln-shade) 50%, ${mix(36)} 64%, var(--kiln-glint) 75%, ${mix(75)} 87%, var(--kiln-shade) 100%)`;

// Rounded corners follow Button's size; the layers sit inside its label box, so they can't inherit the radius.
const ROUND: Record<ButtonSize, string> = {
  xs: "rounded-control-xs",
  sm: "rounded-control-sm",
  md: "rounded-control",
  lg: "rounded-control",
  xl: "rounded-control-lg",
};

const DRIFT = { duration: 8, ease: easings.inOut, repeat: Infinity };
// One quick sweep on hover. Leaving resets it at once: both ends sit outside the button, so the jump can't be seen.
const SWEEP = { duration: 0.9, ease: easings.out };

/**
 * A button with a polished chrome rim that drifts slowly and catches a sweep of light on hover. For one premium call
 * to action, such as an upgrade; use Button everywhere else.
 */
export function MetallicButton({ paused = false, size = "md", shape = "pill", onPointerEnter, onPointerLeave, children, className = "", ...rest }: MetallicButtonProps) {
  const reduce = useReduceMotion();
  const still = paused || reduce;
  const [hovered, setHovered] = useState(false);
  const round = shape === "pill" ? "rounded-full" : ROUND[size];

  return (
    <Button
      {...rest}
      variant="ghost"
      size={size}
      shape={shape}
      onPointerEnter={(event) => {
        if (event.pointerType !== "touch") setHovered(true);
        onPointerEnter?.(event);
      }}
      onPointerLeave={(event) => {
        setHovered(false);
        onPointerLeave?.(event);
      }}
      className={`group overflow-hidden shadow-button ${className}`}
    >
      {/* Behind the label: in the button's own layer (it isolates), so negative z-indexes stay inside it. */}
      <motion.span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-y-0 -left-[18%] -z-30 w-[136%] ${round}`}
        style={{ backgroundImage: CHROME }}
        animate={still ? { x: "0%" } : { x: ["0%", "13%", "0%"] }}
        transition={still ? { duration: 0 } : DRIFT}
      />
      <motion.span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 -left-[58%] -z-20 w-[52%] -skew-x-12 bg-[linear-gradient(90deg,transparent,color-mix(in_srgb,var(--kiln-glint)_50%,transparent)_48%,transparent)] opacity-50 blur-[3px] mix-blend-screen"
        initial={false}
        animate={{ x: hovered && !still ? "310%" : "0%" }}
        transition={hovered && !still ? SWEEP : { duration: 0 }}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-[2px] -z-10 bg-panel shadow-[inset_0_1px_0_color-mix(in_srgb,var(--kiln-glint)_28%,transparent),inset_0_-1px_0_color-mix(in_srgb,var(--kiln-shade)_16%,transparent)] transition-colors duration-150 group-hover:bg-[color-mix(in_srgb,var(--kiln-ink)_4%,var(--kiln-panel))] group-active:bg-[color-mix(in_srgb,var(--kiln-ink)_8%,var(--kiln-panel))] dark:bg-float dark:group-hover:bg-[color-mix(in_srgb,var(--kiln-ink)_6%,var(--kiln-float))] ${round}`}
      />
      {children}
    </Button>
  );
}
