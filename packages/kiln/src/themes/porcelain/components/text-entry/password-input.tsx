/*!
 * Kiln · Porcelain · Password input
 * Ported from UI Stacks (https://github.com/nazmijavier/uistacks), components/text-entry/password-input.tsx @ 71248f2.
 * Copyright (c) 2026 UI Stacks (Meya Lab). MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from Arc (https://github.com/kuratlielia/uiarc), registry/components/password-strength/password-strength.tsx @
 * 8302b52. Copyright (c) 2026 Elia Kuratli.
 * Also from beUI (https://github.com/starc007/ui-components), components/motion/password-reveal.tsx @ 76c1804 (the
 * lids). Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: design tokens and theme utilities, the shared reduced-motion hook, motion tokens.
 * Also: the show toggle keeps one name and says with aria-pressed whether the password shows (accessibility fix); `eye`
 * picks a slash that draws across it or lids that shut; dots and letters resolve into each other on a toggle; a new
 * error shakes the field once; a rule can count what it still needs (`remaining`); the strength word morphs.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useEffect, useId, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { AnimatePresence, animate, motion } from "motion/react";
import { Lock, Minus } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { EyeLidsGlyph, EyeSlashGlyph, useShake } from "../../../../core/forms.js";
import { ActionSwapText } from "../actions/action-swap.js";
import { useMergedRefs } from "../../../../core/refs.js";
import { useNativeValue } from "../../../../core/form-fields.js";

export type PasswordStrength = "empty" | "weak" | "fair" | "good" | "strong";

export interface PasswordRule {
  label: string;
  test: (value: string) => boolean;
  /** Characters still missing, shown beside the rule while it is unmet, e.g. (v) => Math.max(0, 12 - v.length). */
  remaining?: (value: string) => number;
}

/** Every word PasswordInput shows or says, in English by default. Rules bring their own words (`rules`). */
export const passwordInputLabels = {
  placeholder: "Create a password",
  /** The eye's name; `aria-pressed` says whether the password shows. */
  show: "Show password",
  strength: "Password strength",
  /** Read in place of a level while the field is empty. */
  none: "None yet",
  weak: "Weak",
  fair: "Fair",
  good: "Good",
  strong: "Strong",
  met: ", met",
  unmet: ", not met yet",
  /** Beside a rule that counts what it still needs. */
  more: (count: number) => `${count} more`,
};

export type PasswordInputLabels = typeof passwordInputLabels;
export type PasswordInputSize = "sm" | "md" | "lg";

export interface PasswordInputProps extends Omit<ComponentProps<"input">, "type" | "size" | "value" | "defaultValue"> {
  label?: ReactNode;
  /** Helper text under the field. An error message takes its place. */
  hint?: ReactNode;
  /** Error message under the field. Setting it turns the field red. */
  error?: ReactNode;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Live rules under the meter. Defaults to 12+ characters, a number or symbol, and not a common password. */
  rules?: PasswordRule[];
  /** Show the 4-step meter and the rules. Turn it off on a sign-in form. */
  meter?: boolean;
  /** Called whenever the strength level changes. */
  onStrengthChange?: (strength: PasswordStrength) => void;
  /** Start with the password shown. */
  defaultVisible?: boolean;
  /** The show toggle's eye. "slash": a slash draws across it while the password shows. "lids": the lids shut with
   *  lashes while it is hidden, and open, the pupil follows the caret. */
  eye?: "slash" | "lids";
  /** 32, 36 or 40 px tall, as Input. */
  size?: PasswordInputSize;
  /** The words it shows and says; see `passwordInputLabels`. */
  labels?: Partial<PasswordInputLabels>;
  /** Class for the wrapper that holds the label, the field, the meter and the rules. */
  className?: string;
}

const SIZES: Record<PasswordInputSize, { field: string; text: string }> = {
  sm: { field: "h-8 rounded-control-sm ps-2.5 pe-1", text: "text-label leading-5" },
  md: { field: "h-9 rounded-control ps-3 pe-1.5", text: "text-body leading-5" },
  lg: { field: "h-10 rounded-control ps-3 pe-1.5", text: "text-body-lg leading-[22px]" },
};

const spring = springs.snap;

const COMMON = ["password", "123456", "12345678", "qwerty", "letmein", "welcome", "iloveyou", "admin", "monkey", "dragon", "abc123", "111111", "football", "baseball", "sunshine", "princess"];

export const DEFAULT_PASSWORD_RULES: PasswordRule[] = [
  { label: "At least 12 characters", test: (v) => v.length >= 12 },
  { label: "One number or symbol", test: (v) => /[\d\W_]/.test(v) },
  {
    label: "Not a common password",
    test: (v) => {
      const s = v.toLowerCase();
      return v.length >= 8 && !COMMON.some((c) => s.includes(c)) && !/^(.)\1+$/.test(s);
    },
  },
];

const LEVEL: Record<PasswordStrength, { steps: number; bar: string; text: string }> = {
  empty: { steps: 0, bar: "", text: "text-ink-faint" },
  weak: { steps: 1, bar: "bg-critical", text: "text-critical-ink" },
  fair: { steps: 2, bar: "bg-caution", text: "text-caution-ink" },
  good: { steps: 3, bar: "bg-positive", text: "text-positive-ink" },
  strong: { steps: 4, bar: "bg-positive", text: "text-positive-ink" },
};

/** Every rule met and 14+ characters is Strong; every rule met is Good; two is Fair; fewer is Weak. */
function strengthOf(value: string, passed: number, total: number): PasswordStrength {
  if (!value) return "empty";
  if (passed >= total) return value.length >= 14 ? "strong" : "good";
  if (passed >= total - 1 && total > 1) return "fair";
  return "weak";
}

function Check({ reduce }: { reduce: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <motion.path d="M20 6 9 17l-5-5" initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.22, ease: "easeOut" }} />
    </svg>
  );
}

/** A key that stays unique when two entries share a name. */
const keyAt = (ids: string[], i: number) => `${ids[i]}\u0000${ids.slice(0, i).filter((x) => x === ids[i]).length}`;

export function PasswordInput({
  label,
  hint,
  error,
  value,
  defaultValue,
  onValueChange,
  rules = DEFAULT_PASSWORD_RULES,
  meter = true,
  onStrengthChange,
  defaultVisible = false,
  eye = "slash",
  className = "",
  id,
  ref,
  disabled,
  onChange,
  placeholder,
  autoComplete,
  "aria-describedby": describedBy,
  size = "md",
  labels,
  ...rest
}: PasswordInputProps) {
  const fieldSkin = useSkin("field", "control");
  const words = { ...passwordInputLabels, ...labels };
  const s = SIZES[size];
  const autoId = useId();
  const inputId = id ?? autoId;
  const msgId = `${inputId}-message`;
  const meterId = `${inputId}-meter`;
  const inner = useRef<HTMLInputElement>(null);
  const refs = useMergedRefs(inner, ref);
  const reduce = !!useReduceMotion();
  // Without `value` the field is the browser's own (a password manager fills it); the meter reads what is in it.
  const current = useNativeValue(inner, value, defaultValue);
  const [visible, setVisible] = useState(defaultVisible);
  // Dots and letters resolve into each other when the toggle flips (from Arc's Password strength); not on first paint.
  const shownOnce = useRef(visible);
  useEffect(() => {
    if (shownOnce.current === visible) return;
    shownOnce.current = visible;
    if (reduce || !inner.current) return;
    const run = animate(inner.current, { opacity: [0.35, 1], filter: ["blur(2px)", "blur(0px)"] }, { duration: durations.base, ease: easings.out });
    return () => run.stop();
  }, [visible, reduce]);
  // A new error shakes the field once.
  const shake = useShake(error, reduce);

  const results = rules.map((r) => current.length > 0 && r.test(current));
  const strength = strengthOf(current, results.filter(Boolean).length, rules.length);
  const level = LEVEL[strength];
  const levelWord = strength === "empty" ? "" : words[strength];
  // A rule that flips while typing is read out once by the sr-only status line.
  const ticks = results.map((r) => (r ? "1" : "0")).join("");
  const [ruleNote, setRuleNote] = useState({ ticks, text: "" });
  if (ruleNote.ticks !== ticks) {
    const flipped = current ? rules.filter((_, i) => (ruleNote.ticks[i] === "1") !== results[i]) : [];
    setRuleNote({ ticks, text: flipped.map((r) => `${r.label}, ${results[rules.indexOf(r)] ? "met" : "not met"}`).join(". ") });
  }
  const report = useRef(onStrengthChange);
  useEffect(() => {
    report.current = onStrengthChange;
  });
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    report.current?.(strength);
  }, [strength]);

  const invalid = Boolean(error);
  const message = error || hint;
  const edge = invalid ? "shadow-[0_0_0_1px_var(--kiln-critical)]" : "shadow-control";
  const ring = `has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-offset-2 has-[input:focus-visible]:ring-offset-page ${
    invalid ? "has-[input:focus-visible]:ring-critical" : "has-[input:focus-visible]:ring-signal"
  }`;

  return (
    <div className={`flex w-full flex-col ${className}`}>
      {label && (
        <label htmlFor={inputId} className="mb-1.5 w-fit text-body font-medium leading-5 text-ink">
          {label}
        </label>
      )}

      <motion.div
        {...fieldSkin?.host}
        style={{ x: shake }}
        className={`flex items-center gap-2 bg-panel ${s.field} transition-[background-color,box-shadow] duration-150 ${edge} ${ring} ${
          disabled ? "cursor-not-allowed opacity-50" : "cursor-text hover:not-focus-within:bg-inset"
        }`}
        onMouseDown={(e) => {
          if (e.target === e.currentTarget && !disabled) {
            e.preventDefault();
            inner.current?.focus();
          }
        }}
      >
        {fieldSkin?.layer}
        <Lock size={16} strokeWidth={1.5} aria-hidden className="pointer-events-none shrink-0 text-ink-muted" />
        <input
          ref={refs}
          id={inputId}
          type={visible ? "text" : "password"}
          value={value}
          defaultValue={defaultValue}
          disabled={disabled}
          placeholder={placeholder ?? words.placeholder}
          autoComplete={autoComplete ?? (meter ? "new-password" : "current-password")}
          spellCheck={false}
          autoCapitalize="off"
          aria-invalid={invalid || undefined}
          aria-describedby={[describedBy, meter ? meterId : undefined, message ? msgId : undefined].filter(Boolean).join(" ") || undefined}
          onChange={(e) => {
            onChange?.(e);
            onValueChange?.(e.target.value);
          }}
          className={`h-full min-w-0 flex-1 bg-transparent ${s.text} text-ink outline-none placeholder:text-ink-faint disabled:cursor-not-allowed ${
            visible || !current ? "" : "tracking-[0.12em]"
          }`}
          {...rest}
        />
        <button
          type="button"
          disabled={disabled}
          // A pressed toggle keeps one name; aria-pressed says whether the password shows.
          aria-label={words.show}
          aria-pressed={visible}
          aria-controls={inputId}
          onClick={() => setVisible((v) => !v)}
          className="grid size-7 shrink-0 place-items-center rounded-full text-ink-muted transition-colors hover:bg-tint hover:text-ink disabled:pointer-events-none outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page"
        >
          {eye === "lids" ? <EyeLidsGlyph open={visible} reduce={reduce} input={inner} /> : <EyeSlashGlyph slashed={visible} reduce={reduce} />}
        </button>
      </motion.div>

      <AnimatePresence initial={false}>
        {message && (
          <motion.div
            key="message"
            initial={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
            transition={spring}
            className="overflow-hidden"
          >
            <p id={msgId} className={`pt-1.5 text-label leading-5 ${invalid ? "text-critical-ink" : "text-ink-muted"}`}>
              {message}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {meter && (
        <div id={meterId} className="mt-3 flex flex-col">
          <div className="grid grid-cols-4 gap-1" aria-hidden>
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className="relative h-1 overflow-hidden rounded-full bg-rail">
                <motion.span
                  initial={false}
                  animate={{ scaleX: i < level.steps ? 1 : 0 }}
                  transition={reduce ? { duration: 0 } : { ...spring, delay: i < level.steps ? i * 0.04 : 0 }}
                  className={`absolute inset-0 origin-left rtl:origin-right rounded-full ${level.bar}`}
                />
              </span>
            ))}
          </div>
          <div className="mt-2 flex items-center justify-between gap-3 text-caption leading-4">
            <span aria-hidden className="text-ink-muted">{words.strength}</span>
            <span aria-live="polite" className={`font-medium ${level.text}`}>
              <span className="sr-only">{words.strength}: </span>
              {levelWord ? <ActionSwapText text={levelWord} /> : <Minus size={16} strokeWidth={1.5} aria-label={words.none} />}
            </span>
          </div>
          <ul className="mt-2 flex flex-col gap-1">
            {rules.map((r, i) => {
              const left = current && !results[i] ? (r.remaining?.(current) ?? 0) : 0;
              return (
                <li key={keyAt(rules.map((x) => x.label), i)} className={`flex items-center gap-2 text-caption leading-4 transition-colors ${results[i] ? "text-ink" : "text-ink-muted"}`}>
                  <span className={`flex size-4 shrink-0 ${results[i] ? "text-positive-ink" : "text-ink-faint"}`}>
                    {results[i] ? <Check reduce={reduce} /> : <Minus size={16} strokeWidth={1.5} aria-hidden />}
                  </span>
                  <span>
                    {r.label}
                    <span className="sr-only">{results[i] ? words.met : words.unmet}</span>
                  </span>
                  {/* Characters still missing, counting down as you type (from Arc's Password strength). */}
                  <AnimatePresence initial={false}>
                    {left > 0 && (
                      <motion.span
                        key="left"
                        aria-hidden
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0, transition: { duration: reduce ? 0 : 0.12 } }}
                        className="ms-auto ps-2 tabular-nums text-ink-muted"
                      >
                        <ActionSwapText text={words.more(left)} />
                      </motion.span>
                    )}
                  </AnimatePresence>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {meter && (
        <span role="status" aria-live="polite" className="sr-only">
          {ruleNote.text}
        </span>
      )}
    </div>
  );
}
