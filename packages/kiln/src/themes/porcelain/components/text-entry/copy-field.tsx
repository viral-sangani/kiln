/*!
 * Kiln · Porcelain · Copy field
 * Ported from UI Stacks (https://github.com/nazmijavier/uistacks), components/text-entry/copy-field.tsx @ 71248f2.
 * Copyright (c) 2026 UI Stacks (Meya Lab). MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: design tokens and theme utilities, the shared reduced-motion hook, motion tokens; `ref` is the input
 * and the handle moved to `actionsRef`, a large size, `labels`, form props, right-to-left padding.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useEffect, useId, useImperativeHandle, useRef, useState, type ClipboardEvent, type ComponentProps, type ReactNode, type Ref } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Copy, Eye, EyeOff, KeyRound, Link } from "lucide-react";
import { fillLabel } from "../../../../core/controls.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { springs } from "../../../../core/motion.js";
import { useMergedRefs } from "../../../../core/refs.js";
import { FormValue } from "../../../../core/form-fields.js";

export type CopyFieldContent = "link" | "secret";
export type CopyFieldSize = "sm" | "md" | "lg";

/** Drive the field from code. */
export interface CopyFieldHandle {
  /** Writes the value to the clipboard; resolves true when it worked (Copied shows then). */
  copy: () => Promise<boolean>;
  /** Shows Copied without touching the clipboard, e.g. in a product tour. */
  flash: () => void;
  focus: () => void;
}

/** Every word the field shows or says, in English by default. `{label}` is the field's label. */
export const copyFieldLabels = {
  copy: "Copy",
  copied: "Copied",
  show: "Show {label}",
  hide: "Hide {label}",
  hidden: "{label}, hidden",
  /** Announced after a copy. */
  done: "{label} copied",
  /** Announced when the clipboard is blocked and the text is selected instead. */
  failed: "Couldn’t copy. The text is selected, press Command C or Control C.",
  /** The same for a hidden secret, which can't be selected. */
  failedHidden: "Couldn’t copy the {label}. Show it and copy it by hand.",
};

export type CopyFieldLabels = typeof copyFieldLabels;

export interface CopyFieldProps extends Omit<ComponentProps<"div">, "children" | "onCopy" | "ref"> {
  /** What gets copied. */
  value: string;
  /** "link" shows the value as it is; "secret" masks it and adds an eye to show it. */
  content?: CopyFieldContent;
  /** What the field shows when it differs from what gets copied, e.g. a shortened link. A hidden secret shows it instead of the default mask. */
  display?: string;
  /** The leading 16 px glyph: a link for links, a key for secrets. `null` hides it. */
  icon?: ReactNode;
  /** Names the field and its buttons for screen readers: “Copy invite link”, “Show API key”. */
  label?: string;
  /** 32, 36 or 40 px tall. */
  size?: CopyFieldSize;
  /** Whether a secret shows, when you control it. */
  revealed?: boolean;
  /** Whether a secret starts shown. */
  defaultRevealed?: boolean;
  /** Called when the eye shows or hides the secret. */
  onRevealedChange?: (revealed: boolean) => void;
  /** Called after the clipboard write resolves. */
  onCopy?: (value: string) => void;
  /** How long Copied stays, in ms. */
  copiedFor?: number;
  /** The words it shows and announces; see `copyFieldLabels`. */
  labels?: Partial<CopyFieldLabels>;
  /** Greys it out; it copies nothing and posts nothing. */
  disabled?: boolean;
  /** The input's id. */
  id?: string;
  /** Posts the value under this name with its form. */
  name?: string;
  /** The id of its form, when it sits outside it. */
  form?: string;
  /** The read-only input that shows the value. */
  ref?: Ref<HTMLInputElement>;
  /** Copy, flash and focus from code. */
  actionsRef?: Ref<CopyFieldHandle>;
}

const spring = springs.snap;
const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";

// A secret's value sits one step smaller than a link's, as in the kit.
const SIZES: Record<CopyFieldSize, { field: string; text: string; secretText: string }> = {
  sm: { field: "h-8 ps-3 pe-0.5", text: "text-label leading-5", secretText: "text-caption leading-5" },
  md: { field: "h-9 ps-3 pe-1", text: "text-body leading-5", secretText: "text-label leading-5" },
  lg: { field: "h-10 ps-3.5 pe-1.5", text: "text-body leading-5", secretText: "text-label leading-5" },
};

/** “uis_live_••••••••a9Xq”: the prefix up to the last underscore, eight dots, then the last four characters. Eight characters or fewer show dots only. */
export function maskSecret(value: string) {
  // A short value would be shown almost whole by its last four characters, so it gets dots only.
  if (value.length <= 8) return "••••••••";
  const tail = value.slice(-4);
  const head = value.slice(0, value.length - 4).match(/^.*_/)?.[0] ?? "";
  return `${head}••••••••${tail}`;
}

export function CopyField({
  value,
  content = "link",
  display,
  icon,
  label = content === "secret" ? "Secret" : "Link",
  size = "md",
  revealed: revealedProp,
  defaultRevealed = false,
  onRevealedChange,
  onCopy,
  copiedFor = 2000,
  labels,
  disabled = false,
  id,
  name,
  form,
  ref,
  actionsRef,
  className = "",
  onMouseDown,
  ...rest
}: CopyFieldProps) {
  const fieldSkin = useSkin("field", "control");
  const words = { ...copyFieldLabels, ...labels };
  const reduce = useReduceMotion();
  const autoId = useId();
  const inputId = id ?? autoId;
  const s = SIZES[size];
  const secret = content === "secret";
  const [innerRevealed, setInnerRevealed] = useState(defaultRevealed);
  const revealed = revealedProp ?? innerRevealed;
  const hidden = secret && !revealed;
  const shown = hidden ? (display ?? maskSecret(value)) : secret ? value : (display ?? value);
  // Bumped on every copy, so a second copy restarts the Copied timer.
  const [round, setRound] = useState(0);
  const [copied, setCopied] = useState(false);
  const [said, setSaid] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const inputRefs = useMergedRefs(input, ref);
  const nativeCopied = useRef(false);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), copiedFor);
    return () => clearTimeout(t);
  }, [copied, round, copiedFor]);

  // The same line twice is not read again, so every new line toggles a trailing space.
  const say = (line: string) => setSaid(line + (said.endsWith(" ") ? "" : " "));

  const confirm = (announce: boolean) => {
    setCopied(true);
    setRound((r) => r + 1);
    if (announce) say(fillLabel(words.done, { label }));
  };

  const copy = async () => {
    if (disabled) return false;
    try {
      await navigator.clipboard.writeText(value);
      confirm(true);
      onCopy?.(value);
      return true;
    } catch {
      // Clipboard blocked: no Copied. The text is selected so ⌘C / Ctrl+C still works, and the status line says so.
      setCopied(false);
      if (hidden) say(fillLabel(words.failedHidden, { label }));
      else {
        say(fillLabel(words.failed, { label }));
        input.current?.focus();
        input.current?.select();
      }
      return false;
    }
  };

  useImperativeHandle(actionsRef, () => ({ copy, flash: () => confirm(false), focus: () => input.current?.focus() }));

  // Copying from the field itself: a hidden secret copies the real value, not the dots.
  const onNativeCopy = (e: ClipboardEvent<HTMLInputElement>) => {
    nativeCopied.current = true;
    const el = e.currentTarget;
    const all = el.selectionStart === 0 && el.selectionEnd === el.value.length;
    if (hidden || (all && shown !== value)) {
      e.preventDefault();
      e.clipboardData.setData("text/plain", value);
    } else if (!all) return;
    confirm(true);
    onCopy?.(value);
  };

  const setRevealed = (next: boolean) => {
    if (revealedProp === undefined) setInnerRevealed(next);
    onRevealedChange?.(next);
  };

  const split = hidden ? shown.match(/^([^•]*)(•+)(.*)$/) : null;
  const text = secret ? s.secretText : s.text;
  const glyph = icon === undefined ? secret ? <KeyRound size={16} strokeWidth={1.5} /> : <Link size={16} strokeWidth={1.5} /> : icon;
  const fade = reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6 };

  return (
    <div
      {...fieldSkin?.host}
      className={`@container relative flex w-full min-w-0 items-center gap-2 rounded-control-sm bg-inset shadow-control dark:bg-page dark:shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--kiln-glint)_4%,transparent)] transition-[box-shadow,opacity] duration-150 has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-signal has-[input:focus-visible]:ring-offset-2 has-[input:focus-visible]:ring-offset-page ${s.field} ${
        disabled ? "cursor-not-allowed opacity-50" : ""
      } ${className}`}
      {...rest}
      onMouseDown={(e) => {
        onMouseDown?.(e);
        // A press on the padding or the icon focuses the value.
        if (e.target === e.currentTarget && !disabled && !e.defaultPrevented) {
          e.preventDefault();
          input.current?.focus();
        }
      }}
    >
      {fieldSkin?.layer}
      {glyph && (
        <span aria-hidden className="pointer-events-none grid size-4 shrink-0 place-items-center text-ink-faint [&_svg]:size-4">
          {glyph}
        </span>
      )}
      <span className="relative flex h-full min-w-0 flex-1 items-center">
        <input
          ref={inputRefs}
          id={inputId}
          readOnly
          disabled={disabled}
          value={shown}
          aria-label={hidden ? fillLabel(words.hidden, { label }) : label}
          // A link or a key reads left to right on every page, and stays beside the field's icon.
          dir="auto"
          spellCheck={false}
          autoComplete="off"
          onFocus={(e) => {
            if (!split) e.currentTarget.select();
          }}
          onCopy={onNativeCopy}
          onKeyDown={(e) => {
            // ⌘C / Ctrl+C on a hidden secret copies the real value. There is no selection, so some browsers skip the
            // copy event: run it ourselves (onNativeCopy writes the value synchronously, which works where the async
            // clipboard is blocked), and only fall back to the clipboard API when no copy event came.
            if (hidden && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "c") {
              e.preventDefault();
              nativeCopied.current = false;
              try {
                document.execCommand("copy");
              } catch {}
              if (!nativeCopied.current) void copy();
            }
          }}
          className={`h-full w-full min-w-0 truncate bg-transparent outline-none rtl:text-right disabled:cursor-not-allowed ${text} ${split ? "text-transparent" : "text-ink"}`}
        />
        {/* A hidden secret drops dots first when the field is narrow, so the prefix and the last four stay readable.
            Only whole dots show: one that doesn't fit wraps onto a hidden second line instead of being cut in half,
            and the dots that stay share out the room it left, so no gap opens before the last four. Only a field too
            narrow for the prefix and the last four (about 5ch) cuts the prefix, with an ellipsis. */}
        {split && (
          <span aria-hidden dir="auto" className={`pointer-events-none absolute inset-0 flex min-w-0 items-center whitespace-nowrap text-ink rtl:justify-end ${text}`}>
            <span className="max-w-[calc(100%-5ch)] shrink-0 truncate">{split[1]}</span>
            <span className="flex h-5 min-w-0 flex-wrap justify-evenly overflow-hidden">
              {Array.from(split[2], (dot, i) => (
                <span key={i}>{dot}</span>
              ))}
            </span>
            <span className="shrink-0">{split[3]}</span>
          </span>
        )}
      </span>
      <FormValue name={name} form={form} value={value} disabled={disabled} />
      <span className="flex shrink-0 items-center gap-0.5">
        {secret && (
          <button
            type="button"
            aria-label={fillLabel(revealed ? words.hide : words.show, { label })}
            aria-pressed={revealed}
            aria-controls={inputId}
            disabled={disabled}
            onClick={() => setRevealed(!revealed)}
            className={`grid size-7 shrink-0 place-items-center rounded-full text-ink-muted transition-[background-color,color,scale] duration-150 hover:bg-ink/[0.06] hover:text-ink motion-safe:active:scale-[0.92] disabled:pointer-events-none ${focusRing}`}
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span key={revealed ? "hide" : "show"} initial={fade} animate={{ opacity: 1, scale: 1 }} exit={fade} transition={spring} className="grid place-items-center">
                {revealed ? <EyeOff size={16} strokeWidth={1.5} aria-hidden /> : <Eye size={16} strokeWidth={1.5} aria-hidden />}
              </motion.span>
            </AnimatePresence>
          </button>
        )}
        <button
          type="button"
          aria-label={`${words.copy} ${label}`}
          disabled={disabled}
          onClick={copy}
          className={`relative isolate inline-flex h-7 shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-full bg-panel px-2.5 text-caption @max-[260px]:w-7 @max-[260px]:px-0 font-medium leading-4 shadow-button dark:bg-float after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:opacity-0 after:shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--kiln-ink)_18%,transparent)] dark:after:opacity-100 transition-[scale] duration-150 before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-full before:bg-ink before:opacity-0 before:transition-opacity hover:before:opacity-[0.04] motion-safe:active:scale-[0.96] disabled:pointer-events-none ${focusRing} ${
            copied ? "text-positive-ink" : "text-ink"
          }`}
        >
          <span aria-hidden className="grid [&>*]:col-start-1 [&>*]:row-start-1 size-4 shrink-0 place-items-center">
            <AnimatePresence mode="popLayout" initial={false}>
              {copied ? (
                <motion.svg
                  key="check"
                  viewBox="0 0 24 24"
                  width={16}
                  height={16}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.75}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={fade}
                  transition={spring}
                >
                  <motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.28, ease: "easeOut", delay: 0.04 }} />
                </motion.svg>
              ) : (
                <motion.span key="copy" initial={fade} animate={{ opacity: 1, scale: 1 }} exit={fade} transition={spring} className="grid place-items-center">
                  <Copy size={16} strokeWidth={1.5} />
                </motion.span>
              )}
            </AnimatePresence>
          </span>
          {/* Both labels share one cell, so the button keeps the longer one's width and nothing beside it moves.
              Under 260 px the field keeps its room for the value: the button drops to the round icon (its name stays). */}
          <span aria-hidden className="grid @max-[260px]:hidden">
            <motion.span
              className="col-start-1 row-start-1 text-center"
              initial={false}
              animate={{ opacity: copied ? 0 : 1, y: copied && !reduce ? -4 : 0 }}
              transition={spring}
            >
              {words.copy}
            </motion.span>
            <motion.span
              className="col-start-1 row-start-1 text-center"
              initial={false}
              animate={{ opacity: copied ? 1 : 0, y: copied || reduce ? 0 : 4 }}
              transition={spring}
            >
              {words.copied}
            </motion.span>
          </span>
        </button>
      </span>
      <span className="sr-only" role="status" aria-live="polite">
        {said}
      </span>
    </div>
  );
}
