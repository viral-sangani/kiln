/*!
 * Kiln · Porcelain · Inline edit
 * Ported from UI Stacks (https://github.com/nazmijavier/uistacks), components/text-entry/inline-edit.tsx @ 71248f2.
 * Copyright (c) 2026 UI Stacks (Meya Lab). MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: design tokens and theme utilities, the shared reduced-motion hook, motion tokens; `ref` is the root
 * and the handle moved to `actionsRef`, `labels`, form props.
 */
"use client";

import { useEffect, useId, useImperativeHandle, useRef, useState, type ComponentProps, type HTMLAttributes, type KeyboardEvent, type Ref } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CircleAlert, LoaderCircle, Pencil } from "lucide-react";
import { fillLabel } from "../../../../core/controls.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { springs } from "../../../../core/motion.js";
import { useMergedRefs } from "../../../../core/refs.js";
import { FormValue, useFormReset } from "../../../../core/form-fields.js";

export type InlineEditVariant = "title" | "field";

export interface InlineEditHandle {
  /** Turns the text into the input. `focus: false` leaves focus where it is (for a scripted tour). */
  edit: (options?: { focus?: boolean }) => void;
  /** Saves the current draft, as Enter does. */
  save: () => void;
  /** Drops the draft, as Escape does. */
  cancel: () => void;
  /** Replaces the draft while editing. */
  setDraft: (text: string) => void;
}

/** Every word it shows or says, in English by default. `{name}` is the label, `{value}` the saved text. */
export const inlineEditLabels = {
  placeholder: "Empty",
  /** The read-only text's name for screen readers. */
  edit: "{name}: {value}. Edit",
  /** Read out for `{value}` while the value is empty. */
  empty: "empty",
  saving: "Saving",
  saved: "Saved",
  /** Shown when `onSave` rejects without a message. */
  failed: "Couldn't save. Try again.",
  /** The name when there is neither a label nor an aria-label. */
  value: "Value",
};

export type InlineEditLabels = typeof inlineEditLabels;

export interface InlineEditProps extends Omit<ComponentProps<"div">, "defaultValue" | "onChange" | "children" | "ref"> {
  /** The saved text, when you control it. */
  value?: string;
  /** The text it starts with, when it keeps its own. */
  defaultValue?: string;
  /** Called with the saved text (not on every keystroke). */
  onValueChange?: (value: string) => void;
  /** Return a promise to show "Saving" until it settles. A rejection reopens the input with its message. */
  onSave?: (value: string) => void | Promise<unknown>;
  /** Return a message to block the save and show it under the input. */
  validate?: (value: string) => string | null | undefined;
  /** title: large text that edits in place. field: a "Label: value" row. */
  variant?: InlineEditVariant;
  /** The row's label (field variant), also used to name the button and the input. */
  label?: string;
  /** Shown when the value is empty; defaults to `labels.placeholder`. */
  placeholder?: string;
  /** Blurring the input saves it (on) or drops the draft (off). */
  saveOnBlur?: boolean;
  /** Input type and keyboard hints for phones. */
  type?: "text" | "email" | "url" | "tel";
  /** The phone keyboard to show. */
  inputMode?: HTMLAttributes<HTMLInputElement>["inputMode"];
  /** The most characters the input takes. */
  maxLength?: number;
  /** Greys it out; it can't be edited and posts nothing. */
  disabled?: boolean;
  /** Posts the saved text under this name with its form. */
  name?: string;
  /** The id of its form, when it sits outside it. */
  form?: string;
  /** The words it shows and announces; see `inlineEditLabels`. */
  labels?: Partial<InlineEditLabels>;
  /** The root element. */
  ref?: Ref<HTMLDivElement>;
  /** Edit, save, cancel and setDraft from code. */
  actionsRef?: Ref<InlineEditHandle>;
}

const spring = springs.snap;
const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";

// The box hangs 8 px past the text on both sides, so the text lines up with what sits above and below.
const SIZES: Record<InlineEditVariant, { box: string; radius: string; text: string; icon: number }> = {
  title: { box: "min-h-10 py-1.5 px-2 -mx-2", radius: "rounded-control-sm", text: "text-title font-medium leading-7 tracking-[-0.015em]", icon: 20 },
  field: { box: "min-h-8 py-1.5 px-2 -mx-2", radius: "rounded-control-xs", text: "text-body leading-5", icon: 16 },
};

type Status = "idle" | "saving" | "saved";

function SavedMark({ instant }: { instant: boolean }) {
  return (
    <svg viewBox="0 0 16 16" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="shrink-0">
      <motion.path d="M3 8.5 6.5 12 13 4.5" initial={{ pathLength: instant ? 1 : 0 }} animate={{ pathLength: 1 }} transition={{ duration: instant ? 0 : 0.25, ease: [0.22, 1, 0.36, 1] }} />
    </svg>
  );
}

export function InlineEdit({
  value,
  defaultValue = "",
  onValueChange,
  onSave,
  validate,
  variant = "field",
  label,
  placeholder: placeholderProp,
  saveOnBlur = true,
  type = "text",
  inputMode,
  maxLength,
  disabled = false,
  name: fieldName,
  form,
  labels,
  ref,
  actionsRef,
  "aria-label": ariaLabel,
  className = "",
  ...rest
}: InlineEditProps) {
  const words = { ...inlineEditLabels, ...labels };
  const placeholder = placeholderProp ?? words.placeholder;
  const root = useRef<HTMLDivElement>(null);
  const rootRefs = useMergedRefs(root, ref);
  const uid = useId();
  const reduce = useReduceMotion();
  const [own, setOwn] = useState(defaultValue);
  const current = value ?? own;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(current);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const input = useRef<HTMLInputElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const focusOnEdit = useRef(false);
  const refocus = useRef(false);
  const leaving = useRef(false); // Enter or Escape already closed it: the blur that follows does nothing
  const saveRun = useRef(0);
  const s = SIZES[variant];
  const name = label ?? ariaLabel ?? words.value;

  const begin = (focus = true) => {
    if (disabled) return;
    focusOnEdit.current = focus;
    leaving.current = false;
    setDraft(current);
    setError(null);
    setStatus("idle");
    setEditing(true);
  };

  const cancel = (keyboard = false) => {
    leaving.current = true;
    refocus.current = keyboard;
    setError(null);
    setEditing(false);
  };

  const commit = (text: string, keyboard = false) => {
    const next = text.trim();
    const message = validate?.(next);
    if (message) {
      setError(message);
      return;
    }
    leaving.current = true;
    refocus.current = keyboard;
    setError(null);
    setEditing(false);
    if (next === current) return;
    const before = current;
    if (value === undefined) setOwn(next);
    onValueChange?.(next);
    const result = onSave?.(next);
    const run = ++saveRun.current;
    if (!(result instanceof Promise)) return setStatus("saved");
    setStatus("saving");
    result.then(
      () => run === saveRun.current && setStatus("saved"),
      (err: unknown) => {
        if (run !== saveRun.current) return;
        // Put the old value back and reopen the input with what they typed.
        if (value === undefined) setOwn(before);
        onValueChange?.(before);
        setStatus("idle");
        setDraft(next);
        setError(err instanceof Error && err.message ? err.message : words.failed);
        focusOnEdit.current = keyboard;
        leaving.current = false;
        setEditing(true);
      }
    );
  };

  useImperativeHandle(actionsRef, () => ({
    edit: (o) => begin(o?.focus ?? true),
    save: () => editing && commit(draft),
    cancel: () => editing && cancel(),
    setDraft: (text) => {
      setDraft(text);
      setError(null);
    },
  }));

  // A form reset puts the starting text back, when it keeps its own.
  useFormReset(
    root,
    () => {
      saveRun.current++;
      if (value === undefined) setOwn(defaultValue);
      setEditing(false);
      setError(null);
      setStatus("idle");
    },
    form
  );

  // Into the input: focus and select it. Out by keyboard: focus goes back to the text.
  useEffect(() => {
    if (editing && focusOnEdit.current) {
      focusOnEdit.current = false;
      input.current?.focus({ preventScroll: true });
      input.current?.select();
    } else if (!editing && refocus.current) {
      refocus.current = false;
      button.current?.focus({ preventScroll: true });
    }
  }, [editing]);

  // "Saved" shows for a moment, then the pencil hint comes back.
  useEffect(() => {
    if (status !== "saved") return;
    const t = setTimeout(() => setStatus("idle"), 1600);
    return () => clearTimeout(t);
  }, [status]);

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    // An IME is still composing (Enter picks a candidate, Escape drops it): the keys belong to it.
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    if (e.key === "Enter") {
      e.preventDefault();
      commit(draft, true);
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      cancel(true);
    }
  };

  const onBlur = () => {
    if (leaving.current || !editing) return;
    if (saveOnBlur) commit(draft);
    else cancel();
  };

  const msgId = `${uid}-msg`;
  const empty = current.length === 0;
  const pop = reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6 };

  return (
    <div ref={rootRefs} {...rest} className={`${variant === "field" ? "flex flex-wrap items-start gap-x-3" : "flex flex-col"} min-w-0 ${className}`}>
      {variant === "field" && label && (
        <span id={`${uid}-label`} className="w-[112px] shrink-0 truncate pt-1.5 text-label leading-5 text-ink-muted">
          {label}
        </span>
      )}
      <div className={variant === "field" ? "min-w-0 flex-[1_1_11rem]" : "min-w-0 flex-1"}>
        <div className="relative flex min-w-0">
          {editing ? (
            <>
              <motion.span
                aria-hidden
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.12 }}
                className={`pointer-events-none absolute inset-y-0 -left-2 -right-2 bg-panel ${s.radius} ${
                  error ? "shadow-[0_0_0_1px_var(--kiln-critical)]" : "shadow-control"
                }`}
              />
              <input
                ref={input}
                type={type}
                inputMode={inputMode}
                maxLength={maxLength}
                value={draft}
                placeholder={placeholder}
                aria-label={name}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? msgId : undefined}
                onChange={(e) => {
                  setDraft(e.target.value);
                  if (error) setError(null);
                }}
                onKeyDown={onKeyDown}
                onBlur={onBlur}
                className={`relative min-w-0 flex-1 bg-transparent text-ink placeholder:text-ink-faint ${s.box} ${s.radius} ${s.text} outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-page ${
                  error ? "focus-visible:ring-critical" : "focus-visible:ring-signal"
                }`}
              />
            </>
          ) : (
            <button
              ref={button}
              type="button"
              disabled={disabled}
              onClick={() => begin()}
              aria-label={fillLabel(words.edit, { name, value: empty ? words.empty : current })}
              className={`group/ie flex min-w-0 flex-1 items-center gap-2 text-start transition-colors ${s.box} ${s.radius} ${s.text} ${
                disabled ? "cursor-not-allowed opacity-50" : "cursor-text hover:bg-[color-mix(in_srgb,var(--kiln-ink)_5%,transparent)]"
              } ${focusRing}`}
            >
              <span className={`min-w-0 flex-1 wrap-anywhere line-clamp-2 ${empty ? "text-ink-faint" : "text-ink"}`}>{empty ? placeholder : current}</span>
              <span aria-hidden className="flex shrink-0 items-center">
                <AnimatePresence mode="popLayout" initial={false}>
                  {status === "saving" ? (
                    <motion.span key="saving" initial={pop} animate={{ opacity: 1, scale: 1 }} exit={pop} transition={spring} className="flex items-center gap-1.5 text-caption font-normal leading-4 tracking-normal text-ink-muted">
                      <LoaderCircle size={16} strokeWidth={1.75} className="motion-safe:animate-spin" />
                      {words.saving}
                    </motion.span>
                  ) : status === "saved" ? (
                    <motion.span key="saved" initial={pop} animate={{ opacity: 1, scale: 1 }} exit={pop} transition={spring} className="flex items-center gap-1 text-caption font-normal leading-4 tracking-normal text-positive-ink">
                      <SavedMark instant={reduce} />
                      {words.saved}
                    </motion.span>
                  ) : disabled ? null : (
                    <motion.span
                      key="hint"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="flex text-ink-faint"
                    >
                      {/* Shows on hover and keyboard focus; always on touch screens. */}
                      <span className="flex opacity-0 transition-opacity group-hover/ie:opacity-100 group-focus-visible/ie:opacity-100 [@media(hover:none)]:opacity-100">
                        <Pencil size={s.icon} strokeWidth={1.5} />
                      </span>
                    </motion.span>
                  )}
                </AnimatePresence>
              </span>
            </button>
          )}
        </div>
        <AnimatePresence initial={false}>
          {editing && error && (
            <motion.p
              key="error"
              id={msgId}
              role="alert"
              initial={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
              transition={spring}
              className="flex items-start gap-1.5 overflow-hidden text-caption leading-4 text-critical-ink"
            >
              <CircleAlert aria-hidden size={16} strokeWidth={1.5} className="mt-2 shrink-0" />
              <span className="pt-2">{error}</span>
            </motion.p>
          )}
        </AnimatePresence>
        <FormValue name={fieldName} form={form} value={current} disabled={disabled} />
        <span role="status" className="sr-only">
          {status === "saving" ? words.saving : status === "saved" ? words.saved : ""}
        </span>
      </div>
    </div>
  );
}
