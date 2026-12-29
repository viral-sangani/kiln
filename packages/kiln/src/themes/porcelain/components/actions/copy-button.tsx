/*!
 * Kiln · Porcelain · Copy button
 * Ported from UI Stacks (https://github.com/nazmijavier/uistacks), components/actions/copy-button.tsx @ 71248f2.
 * Copyright (c) 2026 UI Stacks (Meya Lab). MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: design tokens and theme utilities, the shared reduced-motion hook, motion tokens.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useEffect, useRef, useState, type ComponentProps } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Copy } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { useMergedRefs } from "../../../../core/refs.js";

export type CopyButtonSize = "sm" | "md";
export type CopyButtonVariant = "ghost" | "secondary";

/** Words the button says itself, for another language. */
export interface CopyButtonLabels {
  /** The name of an icon-only button with no `aria-label` or `label`. Default "Copy". */
  copy?: string;
  /** The hint above the button when the clipboard refused, on a Mac. Default "Press ⌘C". */
  pressMac?: string;
  /** The same hint elsewhere. Default "Press Ctrl+C". */
  pressOther?: string;
  /** Spoken when the clipboard refused, on a Mac. Default "Couldn’t copy. The text is selected, press Command C." */
  failedMac?: string;
  /** The same elsewhere. Default "Couldn’t copy. The text is selected, press Control C." */
  failedOther?: string;
}

const LABELS: Required<CopyButtonLabels> = {
  copy: "Copy",
  pressMac: "Press ⌘C",
  pressOther: "Press Ctrl+C",
  failedMac: "Couldn’t copy. The text is selected, press Command C.",
  failedOther: "Couldn’t copy. The text is selected, press Control C.",
};

type NativeButton = Omit<ComponentProps<"button">, "children" | "value" | "onCopy" | "type">;

/** Native button props (`ref`, `id`, `data-*`, handlers) go to the button; `className` and `style` to its wrapper. */
export interface CopyButtonProps extends NativeButton {
  /** What gets copied. */
  value: string;
  /** A visible label, e.g. "Copy". Leave it out for an icon-only button. */
  label?: string;
  /** Names the button for screen readers, e.g. "Copy install command". Defaults to the label or "Copy". */
  "aria-label"?: string;
  /** The label while Copied shows. */
  copiedLabel?: string;
  /** 28 or 36 px tall. */
  size?: CopyButtonSize;
  /** Ghost for rows and code blocks, secondary for a button on its own. */
  variant?: CopyButtonVariant;
  /** How long Copied stays (ms). */
  copiedFor?: number;
  /** Called after the text is on the clipboard. */
  onCopy?: (value: string) => void;
  /** Called when the clipboard refused; the text is selected so ⌘C / Ctrl+C still works. */
  onCopyError?: (error: unknown) => void;
  /** Dims the button and ignores presses. */
  disabled?: boolean;
  /** Replaces the words the button says itself, e.g. `{ pressMac: "⌘C drücken" }`. */
  labels?: CopyButtonLabels;
}

const spring = { type: "spring", stiffness: 520, damping: 32 } as const;
const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";

const SIZES: Record<CopyButtonSize, { box: string; gap: string; icon: string; text: string }> = {
  sm: { box: "h-7 px-2.5", gap: "gap-1.5", icon: "size-7", text: "text-caption leading-4" },
  md: { box: "h-9 px-3.5", gap: "gap-2", icon: "size-9", text: "text-body leading-5" },
};
const VARIANTS: Record<CopyButtonVariant, string> = {
  ghost: "bg-transparent hover:bg-ink/[0.06]",
  secondary:
    "bg-panel shadow-button after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:opacity-0 after:shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--kiln-ink)_18%,transparent)] dark:after:opacity-100 before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-full before:bg-ink before:opacity-0 before:transition-opacity hover:before:opacity-[0.04] dark:bg-float",
};

type State = "idle" | "copied" | "manual";

export function CopyButton({
  value,
  label,
  "aria-label": ariaLabel,
  copiedLabel = "Copied",
  size = "md",
  variant = "ghost",
  copiedFor = 2000,
  onCopy,
  onCopyError,
  disabled = false,
  labels,
  className = "",
  style,
  ref,
  onClick,
  ...rest
}: CopyButtonProps) {
  const buttonSkin = useSkin("button", variant, disabled);
  const text = { ...LABELS, ...labels };
  const reduce = useReduceMotion();
  const [state, setState] = useState<State>("idle");
  // Bumped on every copy so a second click restarts the timer.
  const [round, setRound] = useState(0);
  const [said, setSaid] = useState("");
  const [mac, setMac] = useState(true);
  const hidden = useRef<HTMLInputElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const buttonRef = useMergedRefs(button, ref);
  const s = SIZES[size];
  const name = ariaLabel ?? label ?? text.copy;
  useEffect(() => {
    if (state !== "copied") return;
    const t = setTimeout(() => setState("idle"), copiedFor);
    return () => clearTimeout(t);
  }, [state, round, copiedFor]);

  // The same line twice is not read again, so every new line toggles a trailing space.
  const say = (line: string) => setSaid((prev) => line + (prev.endsWith(" ") ? "" : " "));

  const done = () => {
    setState("copied");
    setRound((r) => r + 1);
    say(`${copiedLabel}`);
    onCopy?.(value);
  };

  const copy = async () => {
    if (disabled) return;
    try {
      await navigator.clipboard.writeText(value);
      done();
    } catch (error) {
      // The clipboard API is blocked: select the text in the hidden field and try the older copy command.
      const el = hidden.current;
      let ok = false;
      if (el) {
        el.focus({ preventScroll: true });
        el.setSelectionRange(0, el.value.length);
        try {
          ok = document.execCommand("copy");
        } catch {}
      }
      if (ok) {
        // Back on the button without a keyboard ring (a click never shows one), and no stray selection left behind.
        window.getSelection()?.removeAllRanges();
        button.current?.focus({ preventScroll: true, focusVisible: false } as FocusOptions);
        done();
        return;
      }
      // Still nothing: the text stays selected for ⌘C / Ctrl+C, and the hint says so.
      const isMac = /Mac|iPhone|iPad/.test(navigator.userAgent);
      setMac(isMac);
      setState("manual");
      say(isMac ? text.failedMac : text.failedOther);
      onCopyError?.(error);
    }
  };

  const copied = state === "copied";
  const fade = reduce ? { opacity: 0 } : { opacity: 0, scale: 0.5 };
  const bubble = state === "manual" ? (mac ? text.pressMac : text.pressOther) : copied && !label ? copiedLabel : null;

  return (
    <span className={`relative inline-flex shrink-0 ${className}`} style={style}>
      <button
        {...buttonSkin?.host}
        {...rest}
        ref={buttonRef}
        type="button"
        aria-label={name}
        disabled={disabled}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) void copy();
        }}
        className={`relative isolate inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-full font-medium transition-[scale,background-color,color] duration-150 motion-safe:active:scale-[0.95] disabled:pointer-events-none disabled:opacity-50 ${
          label ? `${s.box} ${s.text}` : s.icon
        } ${VARIANTS[variant]} ${copied ? "text-positive-ink" : variant === "ghost" ? "text-ink-muted hover:text-ink" : "text-ink"} ${focusRing}`}
      >
        {buttonSkin?.layer}
        {/* Idle (icon + label) and Copied (check + Copied, 4 px apart) are two centred groups in one cell, with no popLayout:
            the button keeps the wider group's width so nothing beside it moves, and fast clicks can't knock an icon out of place. */}
        <span aria-hidden className="grid place-items-center">
          <motion.span className={`col-start-1 row-start-1 inline-flex items-center ${s.gap}`} initial={false} animate={{ opacity: copied ? 0 : 1 }} transition={spring}>
            <motion.span className="grid size-4 shrink-0 place-items-center" initial={false} animate={copied ? fade : { opacity: 1, scale: 1 }} transition={spring}>
              <Copy size={16} strokeWidth={1.5} />
            </motion.span>
            {label && (
              <motion.span initial={false} animate={{ y: copied && !reduce ? -6 : 0 }} transition={spring}>
                {label}
              </motion.span>
            )}
          </motion.span>
          <motion.span className="col-start-1 row-start-1 inline-flex items-center gap-1" initial={false} animate={{ opacity: copied ? 1 : 0 }} transition={spring}>
            {/* The view box is cropped to the check's ink (same 16 px scale), so the 4 px gap is what you see. */}
            <motion.svg
              viewBox="4.125 6.625 15.75 11.25"
              width={10.5}
              height={7.5}
              className="shrink-0 overflow-visible"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.75}
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={false}
              animate={copied ? { opacity: 1, scale: 1 } : fade}
              transition={spring}
            >
              <motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={false} animate={{ pathLength: copied || reduce ? 1 : 0 }} transition={copied ? { duration: 0.26, ease: "easeOut", delay: 0.05 } : { duration: 0.15 }} />
            </motion.svg>
            {label && (
              <motion.span initial={false} animate={{ y: copied || reduce ? 0 : 6 }} transition={spring}>
                {copiedLabel}
              </motion.span>
            )}
          </motion.span>
        </span>
      </button>
      {/* Copied (icon-only) or the keyboard hint, above the button. */}
      <AnimatePresence>
        {bubble && (
          <motion.span
            key={bubble}
            aria-hidden
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 4, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 4, scale: 0.96, transition: { duration: 0.12 } }}
            transition={spring}
            className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 -translate-x-1/2 whitespace-nowrap rounded-full bg-contrast px-2.5 py-1 text-caption font-medium leading-4 text-on-contrast shadow-floating"
          >
            {bubble}
          </motion.span>
        )}
      </AnimatePresence>
      {/* Holds the text for the fallback: selectable but out of sight. Fixed, so selecting it never scrolls the page or a panel. A copy from here counts as Copied. */}
      <input
        ref={hidden}
        readOnly
        tabIndex={-1}
        aria-hidden
        value={value}
        onCopy={() => {
          if (state === "manual") done();
        }}
        onBlur={() => setState((st) => (st === "manual" ? "idle" : st))}
        className="pointer-events-none fixed left-0 top-0 size-px opacity-0"
      />
      <span className="sr-only" role="status" aria-live="polite">
        {said}
      </span>
    </span>
  );
}
