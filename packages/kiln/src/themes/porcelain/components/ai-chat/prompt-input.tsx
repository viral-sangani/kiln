/*!
 * Kiln · Porcelain · Prompt input
 * Ported from beUI (https://github.com/starc007/ui-components), components/agents/prompt-input.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from Arc (https://github.com/kuratlielia/uiarc), registry/components/chat-thread/chat-thread.tsx @ 8302b52. Copyright (c) 2026 Elia Kuratli.
 * Changed for Kiln: tokens and utilities instead of beUI's classes; plain English label props instead of beUI's
 * translation helpers; `status` named as the AI SDK's chat status; a configurable send key; attachments as removable
 * chips added with the paperclip, by pasting or by dropping (after Arc's composer), announced to screen readers; a hint
 * and counter slot; disabled and error states; the model menu rebuilt on @floating-ui/react as a listbox that mounts
 * where useLayerHost says. Left out: the add menu and slash commands.
 */
"use client";

import { SkinFrame, useSkin } from "../../../../core/skin.js";
import {
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type ComponentProps,
  type DragEvent,
  type SyntheticEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUp, Check, ChevronDown, CircleAlert, FileText, Paperclip, Square, X } from "lucide-react";
import {
  FloatingFocusManager,
  FloatingPortal,
  autoUpdate,
  flip,
  offset,
  shift,
  useClick,
  useFloating,
  useInteractions,
  useListNavigation,
  useMergeRefs,
  useRole,
  useTypeahead,
  useFloatingNodeId,
} from "@floating-ui/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { claimEscape, useLayerHost } from "../../../../core/layer.js";
import { useLayerDismiss } from "../../../../core/layer-dismiss.js";
import { useLayerFocus } from "../../../../core/layer-container.js";
import { acceptsFile, formatBytes, isImageType } from "../../../../core/files.js";
import { fillLabel } from "../../../../core/controls.js";
import { IconButton } from "../actions/icon-button.js";

/** The chat's state, as the AI SDK's `useChat` names it. */
export type PromptInputStatus = "ready" | "submitted" | "streaming" | "error";
/** "enter": Enter sends and Shift+Enter starts a line. "mod-enter": ⌘ or Ctrl+Enter sends and Enter starts a line. */
export type PromptInputSendKey = "enter" | "mod-enter";

export interface PromptInputAttachment {
  /** Unique key, e.g. "att-1". */
  id: string;
  /** The file name on the chip, e.g. "q3-report.pdf". */
  name: string;
  /** Size in bytes, shown as "1.2 MB". */
  size?: number;
  /** MIME type, e.g. "image/png". Images show a thumbnail. */
  type?: string;
  /** A preview URL for an image: an object URL for a picked file, or your upload's URL. */
  url?: string;
  /** The picked, pasted or dropped file, for your upload. */
  file?: File;
}

type NativeTextarea = Omit<ComponentProps<"textarea">, "value" | "defaultValue" | "onChange" | "onSubmit" | "children" | "rows">;

export interface PromptInputProps extends NativeTextarea {
  /** The prompt text, when you control it. */
  value?: string;
  /** The starting text when uncontrolled, e.g. "Summarise this thread". */
  defaultValue?: string;
  /** Called with the text on every edit, and with "" after a send. */
  onValueChange?: (value: string) => void;
  /** Called with the trimmed text and the attachments on Enter or Send. The text and the chips clear after it. */
  onSubmit?: (text: string, attachments: PromptInputAttachment[]) => void;
  /** The chat's state, e.g. straight from `useChat`. While "submitted" or "streaming", Send turns into Stop and the send key does nothing. */
  status?: PromptInputStatus;
  /** Called by the Stop button while a reply is on its way, e.g. the AI SDK's `stop`. */
  onStop?: () => void;
  /** Which keys send. Default "enter": Enter sends, Shift+Enter starts a new line. */
  sendKey?: PromptInputSendKey;
  /** The attached files, when you control them. */
  attachments?: PromptInputAttachment[];
  /** The starting files when uncontrolled. */
  defaultAttachments?: PromptInputAttachment[];
  /** Called with the new list when files are added or removed, and with [] after a send. */
  onAttachmentsChange?: (attachments: PromptInputAttachment[]) => void;
  /** Lets people attach files with the paperclip, by pasting or by dropping. Default true. */
  allowAttachments?: boolean;
  /** File types to take, as for `<input type="file">`, e.g. "image/*,.pdf". Pasted and dropped files are filtered too. */
  accept?: string;
  /** The most files at once (default 10). Files past it are left out, and that is announced. */
  maxAttachments?: number;
  /** Controls in the footer after the paperclip, e.g. a `PromptInputModelPicker` or a mode toggle. */
  toolbar?: ReactNode;
  /** Text by the Send button, e.g. "≈ 120 tokens". A function gets the current text. With `maxLength` and no hint, a used/limit counter shows. */
  hint?: ReactNode | ((text: string) => ReactNode);
  /** An error under the field, e.g. "Couldn't send. Check your connection." It turns the edge red and is announced. */
  error?: ReactNode;
  /** Visible lines when empty. Default 1. */
  minRows?: number;
  /** Lines it grows to before it scrolls. Default 8. */
  maxRows?: number;
  /** Replaces the words it writes and announces itself, e.g. `{ send: "Senden" }`. `{name}` and `{count}` are filled in. */
  labels?: Partial<PromptInputLabels>;
  /** Class for the outer wrapper, which holds the field and its error. */
  className?: string;
}

const ring = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel";
const swap = { type: "spring", stiffness: 520, damping: 34 } as const;

/** Every word a PromptInput writes or announces itself. `{name}` and `{count}` are filled in. */
export const promptInputLabels = {
  /** Names the field when it has no `aria-label`. */
  field: "Message",
  send: "Send message",
  stop: "Stop generating",
  attach: "Attach files",
  attachments: "Attachments",
  remove: "Remove {name}",
  drop: "Drop files to attach",
  attachedOne: "Attached {name}.",
  attachedMany: "Attached {count} files.",
  leftOutOne: "1 file was left out.",
  leftOutMany: "{count} files were left out.",
  /** Announced when an attachment is removed. */
  removed: "Removed {name}.",
  /** The counter under the field when there is a `maxLength`; `{count}` is the characters typed, `{max}` the limit. */
  counter: "{count}/{max}",
  /** How the counter reads to screen readers. */
  counterSpoken: "{count}/{max} characters used",
};

export type PromptInputLabels = typeof promptInputLabels;

export function PromptInput({
  value,
  defaultValue = "",
  onValueChange,
  onSubmit,
  status = "ready",
  onStop,
  sendKey = "enter",
  attachments: attachmentsProp,
  defaultAttachments,
  onAttachmentsChange,
  allowAttachments = true,
  accept,
  maxAttachments = 10,
  toolbar,
  hint,
  error,
  minRows = 1,
  maxRows = 8,
  labels,
  placeholder = "Ask anything…",
  "aria-label": ariaLabel,
  "aria-describedby": describedBy,
  disabled = false,
  maxLength,
  id,
  ref,
  onKeyDown,
  onPaste,
  className = "",
  ...rest
}: PromptInputProps) {
  const fieldSkin = useSkin("field", "control");
  const reduce = useReduceMotion();
  const words = { ...promptInputLabels, ...labels };
  const autoId = useId();
  const fieldId = id ?? autoId;
  const errorId = `${fieldId}-error`;
  const hintId = `${fieldId}-hint`;
  const inner = useRef<HTMLTextAreaElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => inner.current as HTMLTextAreaElement, []);

  const [ownText, setOwnText] = useState(defaultValue);
  const text = value ?? ownText;
  const [ownFiles, setOwnFiles] = useState<PromptInputAttachment[]>(defaultAttachments ?? []);
  const files = attachmentsProp ?? ownFiles;
  const [dragging, setDragging] = useState(false);
  const [said, setSaid] = useState("");

  const busy = status === "submitted" || status === "streaming";
  const canSend = !disabled && !busy && (text.trim().length > 0 || files.length > 0);
  const attach = allowAttachments && !disabled;

  const setText = (next: string) => {
    if (value === undefined) setOwnText(next);
    onValueChange?.(next);
  };
  const setFiles = (next: PromptInputAttachment[]) => {
    if (attachmentsProp === undefined) setOwnFiles(next);
    onAttachmentsChange?.(next);
  };
  // The same line twice is not read again, so every new line toggles a trailing space.
  const say = (line: string) => setSaid((prev) => line + (prev.endsWith(" ") ? "" : " "));

  // Object URLs made here for image previews. Removing a chip frees its URL; a sent file's URL passes to you with it;
  // the rest are freed when the input unmounts.
  const made = useRef(new Set<string>());
  const count = useRef(0);
  useEffect(() => {
    const urls = made.current;
    return () => {
      for (const url of urls) URL.revokeObjectURL(url);
      urls.clear();
    };
  }, []);

  const add = (list: FileList | File[] | null | undefined) => {
    if (!attach || !list) return;
    const all = Array.from(list);
    const taken = all.filter((file) => acceptsFile(file, accept));
    const room = Math.max(0, maxAttachments - files.length);
    const picked = taken.slice(0, room);
    const next = picked.map((file): PromptInputAttachment => {
      const url = isImageType(file.type) && typeof URL.createObjectURL === "function" ? URL.createObjectURL(file) : undefined;
      if (url) made.current.add(url);
      count.current += 1;
      return { id: `${autoId}-file-${count.current}`, name: file.name, size: file.size, type: file.type || undefined, url, file };
    });
    if (next.length) setFiles([...files, ...next]);
    const left = all.length - picked.length;
    const added = next.length === 1 ? fillLabel(words.attachedOne, { name: next[0].name }) : next.length > 1 ? fillLabel(words.attachedMany, { count: next.length }) : "";
    const skipped = left === 1 ? words.leftOutOne : left > 1 ? fillLabel(words.leftOutMany, { count: left }) : "";
    if (added || skipped) say(`${added} ${skipped}`.trim());
  };

  // After a chip goes, focus moves to the next chip's remove button, else the one before, else the text.
  const pendingFocus = useRef<string | null>(null);
  useEffect(() => {
    const target = pendingFocus.current;
    if (target === null) return;
    pendingFocus.current = null;
    const button = target ? root.current?.querySelector<HTMLElement>(`[data-remove="${CSS.escape(target)}"]`) : null;
    (button ?? inner.current)?.focus();
  }, [files]);

  const remove = (attachment: PromptInputAttachment) => {
    const at = files.findIndex((f) => f.id === attachment.id);
    const next = files.filter((f) => f.id !== attachment.id);
    if (attachment.url && made.current.has(attachment.url)) {
      URL.revokeObjectURL(attachment.url);
      made.current.delete(attachment.url);
    }
    pendingFocus.current = next[at]?.id ?? next[at - 1]?.id ?? "";
    setFiles(next);
    say(fillLabel(words.removed, { name: attachment.name }));
  };

  const submit = (event?: SyntheticEvent) => {
    event?.preventDefault();
    if (!canSend) return;
    const sent = files;
    for (const f of sent) if (f.url) made.current.delete(f.url);
    onSubmit?.(text.trim(), sent);
    setText("");
    if (sent.length) setFiles([]);
    inner.current?.focus({ preventScroll: true });
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    onKeyDown?.(event);
    // Enter that confirms an IME composition (Japanese, Chinese, Korean input) never sends.
    if (event.defaultPrevented || event.key !== "Enter" || event.nativeEvent.isComposing || event.keyCode === 229) return;
    const sends = sendKey === "enter" ? !event.shiftKey : event.metaKey || event.ctrlKey;
    if (!sends) return;
    event.preventDefault();
    submit();
  };

  const handlePaste = (event: ClipboardEvent<HTMLTextAreaElement>) => {
    onPaste?.(event);
    if (event.defaultPrevented || !attach || !event.clipboardData.files.length) return;
    event.preventDefault();
    add(event.clipboardData.files);
  };

  const hasFiles = (event: DragEvent) => attach && Array.from(event.dataTransfer?.types ?? []).includes("Files");

  // Grow with the text from minRows to maxRows, then scroll. A width change re-wraps the lines, so it measures again.
  const measure = () => {
    const el = inner.current;
    if (!el) return;
    el.style.height = "auto";
    const cs = getComputedStyle(el);
    const line = parseFloat(cs.lineHeight) || 24;
    const pad = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
    const max = line * maxRows + pad;
    el.style.height = `${Math.min(el.scrollHeight, max)}px`;
    el.style.overflowY = el.scrollHeight > max ? "auto" : "hidden";
  };
  useLayoutEffect(measure);
  useEffect(() => {
    const el = inner.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    let width = el.clientWidth;
    const observer = new ResizeObserver(() => {
      if (el.clientWidth === width) return;
      width = el.clientWidth;
      measure();
    });
    observer.observe(el);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- measure reads only maxRows and the element
  }, [maxRows]);

  const hintNode = typeof hint === "function" ? hint(text) : hint;
  const counter =
    hintNode == null && maxLength !== undefined ? (
      // Amber in the last 10% before the limit, red at it.
      <span className={text.length >= maxLength ? "text-critical-ink" : text.length >= maxLength * 0.9 ? "text-caution-ink" : undefined}>
        <span aria-hidden>{fillLabel(words.counter, { count: text.length, max: maxLength })}</span>
        <span className="sr-only">{fillLabel(words.counterSpoken, { count: text.length, max: maxLength })}</span>
      </span>
    ) : null;
  const showHint = hintNode != null || counter !== null;

  const edge = error ? "shadow-[0_0_0_1px_var(--kiln-critical)]" : "shadow-control";
  const focusRing = `has-[textarea:focus-visible]:ring-2 has-[textarea:focus-visible]:ring-offset-2 has-[textarea:focus-visible]:ring-offset-page ${
    error ? "has-[textarea:focus-visible]:ring-critical" : "has-[textarea:focus-visible]:ring-signal"
  }`;
  const pop = reduce ? { opacity: 0 } : { opacity: 0, scale: 0.85 };
  const swapIn = reduce ? { opacity: 0 } : { opacity: 0, y: 3, scale: 0.8, filter: "blur(2px)" };
  const swapOut = reduce ? { opacity: 0 } : { opacity: 0, y: -3, scale: 0.8, filter: "blur(2px)" };

  return (
    <div ref={root} data-status={status} className={`flex w-full flex-col ${className}`}>
      <form
        {...fieldSkin?.host}
        onSubmit={submit}
        className={`relative flex flex-col gap-1 rounded-panel-lg bg-panel p-2 transition-[box-shadow] duration-150 ${edge} ${focusRing} ${
          disabled ? "cursor-not-allowed opacity-50" : "cursor-text"
        }`}
        onMouseDown={(event) => {
          // A press on the padding or the footer's empty space puts the caret in the text.
          if (event.target === event.currentTarget && !disabled) {
            event.preventDefault();
            inner.current?.focus();
          }
        }}
        onDragOver={(event) => {
          if (!hasFiles(event)) return;
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
        }}
        onDrop={(event) => {
          if (!attach) return;
          event.preventDefault();
          setDragging(false);
          add(event.dataTransfer.files);
        }}
      >
        {fieldSkin?.layer}
        <AnimatePresence initial={false}>
          {files.length > 0 && (
            <motion.ul
              key="tray"
              aria-label={words.attachments}
              className="flex flex-wrap gap-1.5 px-0.5 pt-0.5"
              initial={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, height: 0 }}
              transition={reduce ? { duration: 0 } : springs.glide}
            >
              <AnimatePresence initial={false} mode="popLayout">
                {files.map((f) => (
                  <motion.li
                    key={f.id}
                    layout={!reduce}
                    initial={pop}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ ...pop, transition: reduce ? { duration: 0 } : { duration: durations.fast, ease: easings.out } }}
                    transition={reduce ? { duration: 0 } : springs.snap}
                    className="flex h-9 max-w-full min-w-0 items-center gap-2 rounded-control-sm bg-inset ps-1.5 pe-0.5 shadow-hairline"
                  >
                    {isImageType(f.type) && f.url ? (
                      <img src={f.url} alt="" draggable={false} className="size-6 shrink-0 rounded-mini object-cover" />
                    ) : (
                      <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-mini bg-tint text-ink-muted">
                        <FileText size={14} strokeWidth={1.5} />
                      </span>
                    )}
                    <span className="min-w-0 max-w-40 truncate text-label leading-5 text-ink">{f.name}</span>
                    {f.size !== undefined && <span className="shrink-0 text-caption leading-4 tabular-nums text-ink-muted">{formatBytes(f.size)}</span>}
                    <button
                      type="button"
                      data-remove={f.id}
                      aria-label={fillLabel(words.remove, { name: f.name })}
                      disabled={disabled}
                      onClick={() => remove(f)}
                      className={`grid size-7 shrink-0 place-items-center rounded-full text-ink-muted transition-colors hover:bg-tint hover:text-ink ${ring}`}
                    >
                      <X size={14} strokeWidth={2} aria-hidden />
                    </button>
                  </motion.li>
                ))}
              </AnimatePresence>
            </motion.ul>
          )}
        </AnimatePresence>

        <textarea
          ref={inner}
          id={fieldId}
          rows={minRows}
          value={text}
          disabled={disabled}
          maxLength={maxLength}
          placeholder={placeholder}
          aria-label={ariaLabel ?? words.field}
          aria-invalid={error ? true : undefined}
          aria-describedby={[describedBy, error ? errorId : undefined, showHint ? hintId : undefined].filter(Boolean).join(" ") || undefined}
          {...rest}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          className="block w-full resize-none bg-transparent px-2 py-1.5 text-body leading-6 text-ink outline-none placeholder:text-ink-faint disabled:cursor-not-allowed"
        />

        <div className="flex min-h-8 items-center gap-1">
          {allowAttachments && (
            <>
              <IconButton aria-label={words.attach} variant="ghost" size="sm" disabled={disabled} onClick={() => picker.current?.click()}>
                <Paperclip strokeWidth={1.5} />
              </IconButton>
              <input
                ref={picker}
                type="file"
                multiple
                accept={accept}
                hidden
                onChange={(event) => {
                  add(event.target.files);
                  event.target.value = "";
                }}
              />
            </>
          )}
          {toolbar && <div className="flex min-w-0 items-center gap-1">{toolbar}</div>}
          {showHint && (
            <span id={hintId} className="ms-auto truncate ps-2 text-caption leading-4 tabular-nums text-ink-muted">
              {hintNode ?? counter}
            </span>
          )}
          <span className={`relative grid size-8 shrink-0 place-items-center ${showHint ? "ms-1" : "ms-auto"}`}>
            <button
              type={busy ? "button" : "submit"}
              aria-label={busy ? words.stop : words.send}
              // Kept in the tab order while there is nothing to send, so it can be found; pressing it then does nothing.
              aria-disabled={(busy ? !onStop : !canSend) || undefined}
              disabled={disabled}
              onClick={busy ? () => onStop?.() : undefined}
              className={`relative isolate grid size-8 place-items-center rounded-full transition-[background-color,color,box-shadow] duration-150 before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-full before:opacity-0 before:transition-opacity disabled:pointer-events-none ${ring} ${
                busy || canSend
                  ? "bg-[image:var(--kiln-button-primary-fill)] text-on-contrast shadow-button-primary before:bg-on-contrast hover:before:opacity-[0.08] active:before:opacity-[0.14]"
                  : "cursor-default bg-tint text-ink-muted"
              }`}
            >
              {/* A little blur melts the arrow into the square, so the swap reads as one icon changing. */}
              <AnimatePresence initial={false} mode="popLayout">
                <motion.span
                  key={busy ? "stop" : "send"}
                  aria-hidden
                  className="grid place-items-center"
                  initial={swapIn}
                  animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                  exit={swapOut}
                  transition={reduce ? { duration: 0 } : swap}
                >
                  {busy ? <Square size={12} className="fill-current" /> : <ArrowUp size={16} strokeWidth={2} />}
                </motion.span>
              </AnimatePresence>
            </button>
            {/* While the reply is on its way, a thin arc circles the Stop button. */}
            <AnimatePresence>
              {busy && !reduce && (
                <motion.svg
                  key="working"
                  aria-hidden
                  viewBox="0 0 40 40"
                  className="pointer-events-none absolute -inset-1 size-10 text-ai"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1, rotate: 360 }}
                  exit={{ opacity: 0, transition: { duration: durations.fast } }}
                  transition={{
                    opacity: { duration: durations.base, ease: easings.out },
                    scale: { duration: durations.base, ease: easings.out },
                    rotate: { duration: 1, ease: "linear", repeat: Infinity },
                  }}
                >
                  <circle cx="20" cy="20" r="19" fill="none" stroke="currentColor" strokeOpacity={0.18} strokeWidth="1.5" />
                  <circle cx="20" cy="20" r="19" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeDasharray="30 90" />
                </motion.svg>
              )}
            </AnimatePresence>
          </span>
        </div>

        {dragging && (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 z-10 grid place-items-center rounded-[inherit] border-2 border-dashed border-signal bg-signal-wash text-label font-medium text-signal-ink"
          >
            {words.drop}
          </div>
        )}
      </form>

      <div aria-live="polite">
        {error && (
          <p id={errorId} className="mt-1.5 flex items-start gap-1.5 px-1 text-label leading-5 text-critical-ink">
            <CircleAlert size={16} strokeWidth={1.5} aria-hidden className="mt-0.5 shrink-0" />
            {error}
          </p>
        )}
      </div>
      <span className="sr-only" role="status" aria-live="polite">
        {said}
      </span>
    </div>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* Model picker                                                                                   */
/* ---------------------------------------------------------------------------------------------- */

export interface PromptInputModel {
  /** Unique key, passed to `onValueChange`, e.g. "swift". */
  value: string;
  /** The name on the button and in the list, e.g. "Swift". */
  label: string;
  /** A muted line under the name in the list, e.g. "Fast answers for everyday questions". */
  description?: string;
  /** A 16 px glyph before the name. */
  icon?: ReactNode;
  /** Shown but can't be picked, e.g. a model the plan doesn't include. */
  disabled?: boolean;
}

type NativeButton = Omit<ComponentProps<"button">, "value" | "defaultValue" | "children" | "onChange" | "type">;

export interface PromptInputModelPickerProps extends NativeButton {
  /** The models to pick from, in order. */
  models: PromptInputModel[];
  /** The picked model's value, when you control it. */
  value?: string;
  /** The starting model when uncontrolled. Default: the first model. */
  defaultValue?: string;
  /** Called with the model's value when one is picked. */
  onValueChange?: (value: string) => void;
  /** Whether the list is open, when you control it. */
  open?: boolean;
  /** Open at first when uncontrolled. */
  defaultOpen?: boolean;
  /** Called when the list opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** What is being picked; it names the list and prefixes the button's name. Default "Model". */
  "aria-label"?: string;
  /** The side the list opens on; it flips when there is no room. Default "top", for a picker under the text. */
  side?: "top" | "bottom";
}

/**
 * A compact model or mode picker for the Prompt input's `toolbar` (or a chat header): a button with the current
 * model that opens a listbox. Arrow keys, Home/End and typing a name move through it; Enter or Space picks; Escape closes.
 */
export function PromptInputModelPicker({
  models,
  value,
  defaultValue,
  onValueChange,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  "aria-label": label = "Model",
  side = "top",
  disabled,
  className = "",
  ref,
  ...rest
}: PromptInputModelPickerProps) {
  const menuSkin = useSkin("menu", "float");
  const reduce = useReduceMotion();
  const [own, setOwn] = useState(defaultValue ?? models[0]?.value);
  const current = value ?? own;
  const found = models.findIndex((m) => m.value === current);
  const selectedIndex = found === -1 ? null : found;
  const selected = selectedIndex === null ? undefined : models[selectedIndex];

  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const open = openProp ?? ownOpen;
  const setOpen = (next: boolean) => {
    if (openProp === undefined) setOwnOpen(next);
    onOpenChange?.(next);
  };
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  // A node in the tree of the layer around it (core/layer-tree.tsx), so a popover holding this one counts it as inside.
  const layerNode = useFloatingNodeId();

  const { refs, floatingStyles, context } = useFloating({
    nodeId: layerNode,
    open,
    onOpenChange: (next, event, reason) => {
      claimEscape(event, reason);
      setOpen(next);
    },
    placement: side === "top" ? "top-start" : "bottom-start",
    whileElementsMounted: autoUpdate,
    middleware: [offset(8), flip({ padding: 8 }), shift({ padding: 8 })],
  });
  const host = useLayerHost(refs.domReference, open);
  const mayFocus = useLayerFocus(open);
  const listRef = useRef<Array<HTMLElement | null>>([]);
  const labelsRef = useRef<Array<string | null>>([]);
  labelsRef.current = models.map((m) => m.label);
  const disabledIndices = models.flatMap((m, i) => (m.disabled ? [i] : []));

  const pick = (index: number) => {
    const model = models[index];
    if (!model || model.disabled) return;
    if (value === undefined) setOwn(model.value);
    onValueChange?.(model.value);
    setOpen(false);
  };

  const { getReferenceProps, getFloatingProps, getItemProps } = useInteractions([
    useClick(context, { enabled: !disabled }),
    useLayerDismiss(context),
    useRole(context, { role: "listbox" }),
    useListNavigation(context, { listRef, activeIndex, selectedIndex, onNavigate: setActiveIndex, loop: true, disabledIndices }),
    // Typing a name while closed picks it straight away, as a native select does.
    useTypeahead(context, { listRef: labelsRef, activeIndex, selectedIndex, onMatch: (i) => (open ? setActiveIndex(i) : pick(i)) }),
  ]);
  const triggerRef = useMergeRefs([refs.setReference, ref]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-label={`${label}, ${selected?.label ?? "none"}`}
        {...getReferenceProps(rest)}
        className={`inline-flex h-8 min-w-0 max-w-52 shrink items-center gap-1.5 rounded-full px-2.5 text-label font-medium leading-5 text-ink-muted transition-colors hover:bg-tint hover:text-ink aria-expanded:bg-tint aria-expanded:text-ink disabled:pointer-events-none disabled:opacity-45 [&_svg]:shrink-0 ${ring} ${className}`}
      >
        {selected?.icon && (
          <span aria-hidden className="grid size-4 place-items-center [&>svg]:size-4">
            {selected.icon}
          </span>
        )}
        <span className="truncate">{selected?.label ?? label}</span>
        <motion.span aria-hidden className="grid" animate={{ rotate: open ? 180 : 0 }} transition={reduce ? { duration: 0 } : springs.snap}>
          <ChevronDown size={14} strokeWidth={1.75} />
        </motion.span>
      </button>
      {open && (
        <FloatingPortal root={host.root}>
          <FloatingFocusManager context={context} modal={false} disabled={!mayFocus}>
            <div
              ref={refs.setFloating}
              style={floatingStyles}
              aria-label={label}
              {...getFloatingProps()}
              className={`z-50 w-64 max-w-[calc(100vw-16px)] outline-none ${host.dark ? "dark" : ""}`}
            >
              <SkinFrame skin={menuSkin} className="w-full max-h-72 rounded-menu bg-float shadow-floating">
                <motion.div
                  className={`max-h-72 overflow-y-auto rounded-menu p-1 text-ink ${menuSkin ? "" : "bg-float shadow-floating"}`}
                  initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: side === "top" ? 4 : -4 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={reduce ? { duration: 0 } : { duration: durations.fast, ease: easings.out }}
                >
                  {models.map((m, i) => (
                    <div
                      key={m.value}
                      ref={(node) => {
                        listRef.current[i] = node;
                      }}
                      role="option"
                      aria-selected={i === selectedIndex}
                      aria-disabled={m.disabled || undefined}
                      tabIndex={i === activeIndex ? 0 : -1}
                      {...getItemProps({
                        onClick: () => pick(i),
                        onKeyDown: (event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            pick(i);
                          }
                        },
                      })}
                      className="flex cursor-default items-start gap-2.5 rounded-control-sm px-2.5 py-2 outline-none focus:bg-ink/[0.06] aria-disabled:opacity-45 [&_svg]:shrink-0"
                    >
                      {m.icon && (
                        <span aria-hidden className="mt-0.5 grid size-4 place-items-center text-ink-muted [&>svg]:size-4">
                          {m.icon}
                        </span>
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-label font-medium leading-5 text-ink">{m.label}</span>
                        {m.description && <span className="block text-caption leading-4 text-ink-muted">{m.description}</span>}
                      </span>
                      <Check size={16} strokeWidth={2} aria-hidden className={`mt-0.5 text-signal-ink ${i === selectedIndex ? "" : "invisible"}`} />
                    </div>
                  ))}
                </motion.div>
              </SkinFrame>
            </div>
          </FloatingFocusManager>
        </FloatingPortal>
      )}
    </>
  );
}
