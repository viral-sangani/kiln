/*!
 * Kiln · Porcelain · Switch
 * Ported from UI Stacks (https://github.com/nazmijavier/uistacks), components/choice/switch.tsx @ 71248f2.
 * Copyright (c) 2026 UI Stacks (Meya Lab). MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: design tokens and theme utilities, the shared reduced-motion hook, motion tokens.
 */
"use client";

import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { motion } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { springs } from "../../../../core/motion.js";

export interface SwitchProps extends Omit<ComponentProps<"button">, "type" | "role" | "value" | "defaultValue"> {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  size?: "md" | "sm";
  /** Which side the label sits on. "left" stretches the row: label left, switch right. */
  side?: "right" | "left";
  label?: ReactNode;
  description?: ReactNode;
  /** Class for the row that holds the switch and its text. */
  className?: string;
}

const spring = springs.snap;

export function Switch({
  checked,
  defaultChecked = false,
  onCheckedChange,
  size = "md",
  side = "right",
  label,
  description,
  className = "",
  id,
  disabled,
  onClick,
  "aria-describedby": describedBy,
  ...rest
}: SwitchProps) {
  const autoId = useId();
  const switchId = id ?? autoId;
  const descId = `${switchId}-description`;
  const [own, setOwn] = useState(defaultChecked);
  const on = checked ?? own;
  const reduce = useReduceMotion();
  const md = size === "md";

  const control = (
    <span className="flex h-5 shrink-0 items-center">
      <button
        id={switchId}
        type="button"
        role="switch"
        aria-checked={on}
        // A fallback name when no label, aria-label or aria-labelledby is given (rest overrides it).
        aria-label={label ? undefined : "Toggle"}
        aria-describedby={[describedBy, description ? descId : undefined].filter(Boolean).join(" ") || undefined}
        disabled={disabled}
        onClick={(e) => {
          onClick?.(e);
          if (e.defaultPrevented) return;
          if (checked === undefined) setOwn(!on);
          onCheckedChange?.(!on);
        }}
        className={`flex shrink-0 items-center rounded-full p-0.5 transition-colors duration-150 disabled:cursor-not-allowed outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page ${
          md ? "h-5 w-9" : "h-4 w-7"
        } ${on ? "bg-signal enabled:hover:bg-[color-mix(in_oklab,var(--kiln-signal)_88%,white)]" : "bg-rail-strong enabled:hover:bg-[color-mix(in_oklab,var(--kiln-rail-strong)_86%,var(--kiln-ink))]"}`}
        {...rest}
      >
        <motion.span
          aria-hidden
          className={`block rounded-full bg-white shadow-[0_0_0_1px_color-mix(in_srgb,var(--kiln-shade)_6%,transparent),0_1px_2px_color-mix(in_srgb,var(--kiln-shade)_14%,transparent),0_2px_6px_-2px_color-mix(in_srgb,var(--kiln-shade)_12%,transparent)] ${md ? "size-4" : "size-3"}`}
          initial={false}
          animate={{ x: on ? (md ? 16 : 12) : 0 }}
          transition={reduce ? { duration: 0 } : spring}
        />
      </button>
    </span>
  );

  if (!label && !description) return <span className={`inline-flex ${disabled ? "opacity-50" : ""} ${className}`}>{control}</span>;

  const text = (
    <span className={`flex min-w-0 flex-col gap-0.5 ${side === "left" ? (md ? "pr-2.5" : "pr-2") : md ? "pl-2.5" : "pl-2"}`}>
      {label && (
        <label htmlFor={switchId} className={`w-fit text-ink ${md ? "text-body leading-5" : "text-label leading-5"} ${disabled ? "cursor-not-allowed" : "cursor-pointer"}`}>
          {label}
        </label>
      )}
      {description && (
        <span id={descId} className={`max-w-[520px] text-ink-muted ${md ? "text-label leading-5" : "text-caption leading-4"}`}>
          {description}
        </span>
      )}
    </span>
  );

  return (
    <div className={`items-start ${side === "left" ? "flex w-full justify-between" : "inline-flex"} ${disabled ? "opacity-50" : ""} ${className}`}>
      {side === "left" ? text : control}
      {side === "left" ? control : text}
    </div>
  );
}
