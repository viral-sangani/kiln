/*!
 * Kiln · Porcelain · Copy prompt box
 * Based on UI Stacks (https://github.com/nazmijavier/uistacks), components/marketing/copy-prompt-box.tsx @ 71248f2.
 * Copyright (c) 2026 UI Stacks (Meya Lab). MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: design tokens and theme utilities, the shared reduced-motion hook, motion tokens.
 * Rewritten for Kiln: native props on the root; every word in `labels`.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useEffect, useId, useState, type ComponentProps, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Copy } from "lucide-react";
import { fillLabel } from "../../../../core/controls.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { springs } from "../../../../core/motion.js";

export interface PromptAssistant {
  /** Read out and shown on hover. */
  name: string;
  /** A 16–20 px mark, e.g. the assistant's logo. */
  icon: ReactNode;
}

/** Every word the box writes itself. `{names}` is the assistants' names. */
export const copyPromptBoxLabels = {
  /** The line above the prompt, unless `label` says. */
  label: "Using an AI assistant? Paste this:",
  copy: "Copy prompt",
  copied: "Copied",
  worksWith: "Works with {names}",
  /** Announced after copying. */
  copiedStatus: "Prompt copied to the clipboard",
  failedStatus: "Couldn't copy. Select the prompt to copy it.",
};

export type CopyPromptBoxLabels = typeof copyPromptBoxLabels;

export interface CopyPromptBoxProps extends Omit<ComponentProps<"div">, "children" | "onCopy"> {
  /** The prompt people paste into their assistant. */
  prompt: string;
  /** The line above the prompt. Default `labels.label`. */
  label?: ReactNode;
  /** Small marks on the right of the label, read as "Works with Claude, ChatGPT…". */
  assistants?: PromptAssistant[];
  /** How long the Copied state stays, in ms. Default 2000. */
  resetAfter?: number;
  /** Called after the copy, with the prompt (also when the clipboard is blocked; Copied then isn't shown). */
  onCopy?: (prompt: string) => void;
  /** Replace any built-in word. */
  labels?: Partial<CopyPromptBoxLabels>;
}

const spring = springs.glide;
const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";

/** A key that stays unique when two entries share a name. */
const keyAt = (ids: string[], i: number) => `${ids[i]}\u0000${ids.slice(0, i).filter((x) => x === ids[i]).length}`;

export function CopyPromptBox({
  prompt,
  label,
  assistants,
  resetAfter = 2000,
  onCopy,
  labels,
  className = "",
  ...rest
}: CopyPromptBoxProps) {
  const cardSkin = useSkin("card", "raised");
  const words = { ...copyPromptBoxLabels, ...labels };
  const reduce = useReduceMotion();
  const id = useId();
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const [round, setRound] = useState(0);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), resetAfter);
    return () => clearTimeout(t);
  }, [copied, round, resetAfter]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopyFailed(false);
      setCopied(true);
      setRound((r) => r + 1);
    } catch {
      /* Clipboard blocked: no Copied state; onCopy still gets the text. */
      setCopied(false);
      setCopyFailed(true);
    }
    onCopy?.(prompt);
  };

  const swap = reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : { initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -10 } };

  return (
    <div {...cardSkin?.host} {...rest} className={`@container w-full max-w-[560px] rounded-panel bg-inset p-5 dark:shadow-resting dark:bg-panel ${className}`}>
      {cardSkin?.layer}
      {/* Narrow boxes tighten the gap and the assistant stack, so the default label stays on one line at a 390 px screen. */}
      <div className="flex items-center justify-between gap-2 @sm:gap-3">
        <p id={`${id}-label`} className="min-w-0 text-pretty text-label leading-5 tracking-[-0.003em] text-ink-muted">
          {label ?? words.label}
        </p>
        {assistants && assistants.length > 0 && (
          <ul aria-label={fillLabel(words.worksWith, { names: assistants.map((a) => a.name).join(", ") })} className="flex shrink-0 items-center">
            {assistants.map((a, i) => (
              <li
                key={keyAt(assistants.map((x) => x.name), i)}
                title={a.name}
                className={`grid size-6 place-items-center rounded-full @sm:size-7 bg-panel shadow-[0_0_0_2px_var(--kiln-inset),var(--kiln-shadow-hairline)] dark:bg-float dark:shadow-[0_0_0_2px_var(--kiln-panel),var(--kiln-shadow-hairline)] ${i ? "-ms-1 @sm:-ms-1.5" : ""}`}
              >
                {a.icon}
                <span className="sr-only">{a.name}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-3 flex flex-col gap-3 @md:flex-row @md:items-center @md:gap-4">
        <div role="group" aria-labelledby={`${id}-label`} className="relative min-w-0 flex-1 overflow-hidden rounded-control">
          <p className="select-all text-body-lg leading-[22px] tracking-[-0.009em] text-ink">
            {prompt}
          </p>
          {/* A soft light passes over the text once it is copied. */}
          <AnimatePresence>
            {copied && !reduce && (
              <motion.span
                key={round}
                aria-hidden
                className="pointer-events-none absolute inset-y-0 start-0 w-1/2 bg-[linear-gradient(90deg,transparent,color-mix(in_srgb,var(--kiln-panel)_70%,transparent),transparent)] dark:bg-[linear-gradient(90deg,transparent,color-mix(in_srgb,var(--kiln-glint)_8%,transparent),transparent)]"
                initial={{ x: "-100%" }}
                animate={{ x: "220%" }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.7, ease: "easeOut" }}
              />
            )}
          </AnimatePresence>
        </div>

        <motion.button
          type="button"
          onClick={copy}
          whileTap={reduce ? undefined : { scale: 0.97 }}
          className={`inline-flex h-10 shrink-0 items-center justify-center gap-2 self-start whitespace-nowrap rounded-full bg-panel px-4 text-body font-medium leading-5 tracking-[-0.006em] text-ink shadow-button relative after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:opacity-0 after:shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--kiln-ink)_18%,transparent)] dark:after:opacity-100 @md:self-auto dark:bg-float ${focusRing}`}
        >
          <span className="relative grid [&>*]:col-start-1 [&>*]:row-start-1 size-5 place-items-center">
            <AnimatePresence initial={false} mode="popLayout">
              {copied ? (
                <motion.svg
                  key="check"
                  width={20}
                  height={20}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15 }}
                >
                  <motion.path
                    d="M5 12.5l4.5 4.5L19 7.5"
                    initial={{ pathLength: reduce ? 1 : 0 }}
                    animate={{ pathLength: 1 }}
                    transition={reduce ? { duration: 0 } : { duration: 0.32, ease: "easeOut" }}
                  />
                </motion.svg>
              ) : (
                <motion.span
                  key="copy"
                  className="grid place-items-center"
                  initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.8 }}
                  transition={reduce ? { duration: 0.15 } : spring}
                >
                  <Copy size={20} strokeWidth={1.5} aria-hidden />
                </motion.span>
              )}
            </AnimatePresence>
          </span>
          {/* Both labels share one grid cell, so the button keeps the wider width and never jumps. */}
          <span className="relative grid overflow-hidden">
            <span aria-hidden className="invisible col-start-1 row-start-1">
              {words.copy}
            </span>
            <span aria-hidden className="invisible col-start-1 row-start-1">
              {words.copied}
            </span>
            <AnimatePresence initial={false} mode="popLayout">
              <motion.span key={copied ? "on" : "off"} {...swap} transition={reduce ? { duration: 0.15 } : spring} className="col-start-1 row-start-1 text-center">
                {copied ? words.copied : words.copy}
              </motion.span>
            </AnimatePresence>
          </span>
        </motion.button>
      </div>
      <span role="status" aria-live="polite" className="sr-only">
        {copied ? words.copiedStatus : copyFailed ? words.failedStatus : ""}
      </span>
    </div>
  );
}
