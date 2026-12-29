/*!
 * Kiln · Porcelain · Switch
 * Ported from UI Stacks (https://github.com/nazmijavier/uistacks), components/choice/switch.tsx @ 71248f2.
 * Copyright (c) 2026 UI Stacks (Meya Lab). MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: design tokens and theme utilities, the shared reduced-motion hook, motion tokens.
 * Also: posts with its form, goes back to its default on reset, and has a 24 px target.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useId, useRef, type ComponentProps, type ReactNode } from "react";
import { motion } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { springs } from "../../../../core/motion.js";
import { useMergedRefs } from "../../../../core/refs.js";
import { useControllableState } from "../../../../core/state.js";
import { FormValue, useFormReset } from "../../../../core/form-fields.js";

export interface SwitchProps extends Omit<ComponentProps<"button">, "type" | "role" | "value" | "defaultValue"> {
  /** Controlled state. */
  checked?: boolean;
  /** Starting state when uncontrolled; a form reset goes back to it. */
  defaultChecked?: boolean;
  /** Called with the new state. */
  onCheckedChange?: (checked: boolean) => void;
  /** Track 36 × 20 px (md) or 28 × 16 px (sm); either way the target is 24 px high. */
  size?: "md" | "sm";
  /** Which side the label sits on. "left" stretches the row: label left, switch right. */
  side?: "right" | "left";
  /** Text beside the switch that names it. Without one, pass aria-label. */
  label?: ReactNode;
  /** A muted line under the label. */
  description?: ReactNode;
  /** Posts `value` under this name while on, and nothing while off, like a native check box. */
  name?: string;
  /** What posts while on. Default "on", as a native check box. */
  value?: string;
  /** Stops the form from being sent while off, e.g. for "I accept the terms". */
  required?: boolean;
  /** Class for the row that holds the switch and its text. */
  className?: string;
  /** The words it writes itself, to translate them, e.g. `{ toggle: "Umschalten" }`. */
  labels?: Partial<SwitchLabels>;
}

/** Every word Switch writes itself. */
export interface SwitchLabels {
  /** Names a switch with no `label`: "Toggle". */
  toggle: string;
}

const DEFAULT_LABELS: SwitchLabels = {
  toggle: "Toggle",
};

const spring = springs.snap;

export function Switch({
  checked,
  defaultChecked = false,
  onCheckedChange,
  size = "md",
  side = "right",
  label,
  description,
  name,
  value = "on",
  required,
  form,
  className = "",
  id,
  ref,
  disabled,
  onClick,
  "aria-describedby": describedBy,
  labels,
  ...rest
}: SwitchProps) {
  const lensSkin = useSkin("lens", "thumb");
  const t = { ...DEFAULT_LABELS, ...labels };
  const autoId = useId();
  const switchId = id ?? autoId;
  const descId = `${switchId}-description`;
  const [on, setOn, setOwn] = useControllableState(checked, defaultChecked, onCheckedChange);
  const button = useRef<HTMLButtonElement>(null);
  const setRef = useMergedRefs(button, ref);
  useFormReset(button, () => setOwn(defaultChecked));
  const reduce = useReduceMotion();
  const md = size === "md";

  // Disabled dims the switch and its label, not the description: that is where the reason stands.
  const dim = disabled ? "opacity-50" : "";
  const control = (
    <span className={`relative flex h-5 shrink-0 items-center ${dim}`}>
      <button
        ref={setRef}
        id={switchId}
        type="button"
        role="switch"
        aria-checked={on}
        // A fallback name when no label, aria-label or aria-labelledby is given (rest overrides it).
        aria-label={label ? undefined : t.toggle}
        aria-describedby={[describedBy, description ? descId : undefined].filter(Boolean).join(" ") || undefined}
        disabled={disabled}
        onClick={(e) => {
          onClick?.(e);
          if (e.defaultPrevented) return;
          setOn(!on);
        }}
        form={form}
        // The pseudo-element stretches the target to 24 px high.
        className={`relative flex shrink-0 before:absolute before:inset-x-0 before:content-[''] ${md ? "before:-inset-y-0.5" : "before:-inset-y-1"} items-center rounded-full p-0.5 transition-colors duration-150 disabled:cursor-not-allowed outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page ${
          md ? "h-5 w-9" : "h-4 w-7"
        } ${on ? "bg-signal enabled:hover:bg-[color-mix(in_oklab,var(--kiln-signal)_88%,white)]" : "bg-rail-strong enabled:hover:bg-[color-mix(in_oklab,var(--kiln-rail-strong)_86%,var(--kiln-ink))]"}`}
        {...rest}
      >
        <motion.span
          {...lensSkin?.host}
          onAnimationStart={lensSkin?.moved && (() => button.current && lensSkin.moved?.(button.current))}
          aria-hidden
          // Mirrored right to left, which turns its travel around.
          className={`block rounded-full bg-white rtl:-scale-x-100 shadow-[0_0_0_1px_color-mix(in_srgb,var(--kiln-shade)_6%,transparent),0_1px_2px_color-mix(in_srgb,var(--kiln-shade)_14%,transparent),0_2px_6px_-2px_color-mix(in_srgb,var(--kiln-shade)_12%,transparent)] ${md ? "size-4" : "size-3"}`}
          initial={false}
          animate={{ x: on ? (md ? 16 : 12) : 0 }}
          whileTap={lensSkin && !reduce && !disabled ? { scale: 1.18 } : undefined}
          transition={reduce ? { duration: 0 } : spring}
        >{lensSkin?.layer}</motion.span>
      </button>
      <FormValue name={name} value={on ? value : null} form={form} disabled={disabled} required={required} onMissing={() => button.current?.focus()} />
    </span>
  );

  if (!label && !description) return <span className={`inline-flex ${className}`}>{control}</span>;

  const text = (
    <span className={`flex min-w-0 flex-col gap-0.5 ${side === "left" ? (md ? "pe-2.5" : "pe-2") : md ? "ps-2.5" : "ps-2"}`}>
      {label && (
        <label htmlFor={switchId} className={`w-fit text-ink ${md ? "text-body leading-5" : "text-label leading-5"} ${disabled ? `cursor-not-allowed ${dim}` : "cursor-pointer"}`}>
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
    <div className={`items-start ${side === "left" ? "flex w-full justify-between" : "inline-flex"} ${className}`}>
      {side === "left" ? text : control}
      {side === "left" ? control : text}
    </div>
  );
}
