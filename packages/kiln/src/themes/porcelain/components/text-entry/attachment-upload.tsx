/*!
 * Kiln · Porcelain · Attachment upload
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/attachment-upload.tsx and
 * components/motion/attachment-upload/ @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: Porcelain tokens and motion tokens; upload state comes from the caller (status and progress on
 * each item) instead of a timed stand-in, and a removed row goes at once instead of after a spinner; audio rows play
 * through Kiln's Audio player, one at a time (playingId pair); the image preview is Kiln's Dialog, so it no longer
 * morphs out of the thumbnail; files of the wrong type are turned away too (accept), with a reason; size and type
 * helpers from core/files.ts; additions, removals and status changes are read out.
 */
"use client";

import { useEffect, useId, useRef, useState, type ComponentProps, type DragEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { AlertCircle, Check, ExternalLink, FileImage, Link as LinkIcon, Paperclip, RotateCcw, Upload, X } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { useControllableState } from "../../../../core/state.js";
import { acceptsFile, formatBytes } from "../../../../core/files.js";
import { IconButton } from "../actions/icon-button.js";
import { Tooltip } from "../overlays/tooltip.js";
import { Dialog } from "../overlays/dialog.js";
import { AudioPlayer } from "../data-display/audio-player.js";

export type AttachmentUploadKind = "file" | "link" | "image" | "audio";
export type AttachmentUploadStatus = "uploading" | "complete" | "failed";

export interface AttachmentUploadItem {
  /** Unique key for the row, e.g. "att-1". */
  id: string;
  /** The file or link name, e.g. "brief.pdf". It also names the row's buttons. */
  name: string;
  /** file, link, image (a thumbnail that opens a preview) or audio (a small player). */
  kind: AttachmentUploadKind;
  /** The size in bytes, shown beside the name, e.g. 482_000. */
  size?: number;
  /** A link's address (opened by its button), or the audio file to play. */
  href?: string;
  /** An image row's picture, e.g. an object URL or a CDN thumbnail. */
  preview?: string;
  /** An audio row's length in seconds, shown before it loads, e.g. 48. */
  duration?: number;
  /** uploading shows progress, complete a brief check, failed the error and a retry button when `onRetry` is set. */
  status?: AttachmentUploadStatus;
  /** Upload progress from 0 to 1 while uploading, e.g. 0.4. Without it the bar runs indeterminately. */
  progress?: number;
  /** Why a failed upload failed, e.g. "The server is busy". */
  error?: string;
  /** The picked File, kept for your upload code; the component does not read it. */
  file?: File;
}

export type AttachmentUploadRejectReason = "type" | "size" | "count";

export interface AttachmentUploadRejection {
  /** The file that was turned away. */
  file: File;
  /** type: not in `accept`; size: over `maxSize`; count: past `maxFiles`. */
  reason: AttachmentUploadRejectReason;
  /** A sentence to show, e.g. "notes.exe isn't an accepted file type." */
  message: string;
}

/** Every string the component shows or announces. `{name}`, `{count}`, `{max}` and `{size}` are filled in. */
export const attachmentUploadLabels = {
  title: "Drag and drop or browse files",
  description: "Files, images, audio and links",
  descriptionMax: "Up to {size} each",
  attachments: "Attachments",
  input: "Upload attachments",
  limitTitle: "Attachment limit reached",
  limitDescription: "{count} of {max} attachments added",
  uploading: "Uploading {name}",
  uploadComplete: "Uploaded",
  uploadFailed: "Upload failed",
  retry: "Retry {name}",
  retryHint: "Retry upload",
  remove: "Remove {name}",
  removeHint: "Remove",
  preview: "Preview {name}",
  previewHint: "Preview",
  open: "Open {name}",
  openHint: "Open link",
  web: "Web",
  added: "{count} added.",
  removed: "{name} removed.",
  completed: "{name} uploaded.",
  failed: "{name} failed.",
  rejectType: "{name} isn't an accepted file type.",
  rejectSize: "{name} is larger than {size}.",
  rejectCount: "{name} is over the limit of {max} attachments.",
};

export type AttachmentUploadLabels = typeof attachmentUploadLabels;

export interface AttachmentUploadProps extends Omit<ComponentProps<"div">, "defaultValue" | "onChange" | "children" | "onDrop" | "title"> {
  /** The attachments, when you control them, e.g. with upload status from your store. */
  value?: AttachmentUploadItem[];
  /** The starting attachments, uncontrolled. */
  defaultValue?: AttachmentUploadItem[];
  /** Called with the whole list when attachments are added or removed. */
  onValueChange?: (items: AttachmentUploadItem[]) => void;
  /** Called with the new rows (each with its `file`) after files are accepted: start their uploads here. */
  onFilesAdd?: (items: AttachmentUploadItem[]) => void;
  /** Called with a row when its remove button is pressed, e.g. to cancel its upload. */
  onRemove?: (item: AttachmentUploadItem) => void;
  /** Called with a failed row when its retry button is pressed. Without it, a failed row only shows the error. */
  onRetry?: (item: AttachmentUploadItem) => void;
  /** Called with the files turned away and why. */
  onReject?: (rejections: AttachmentUploadRejection[]) => void;
  /** The audio row that is playing, when you control it; starting one pauses the others. */
  playingId?: string | null;
  /** The audio row playing at first, uncontrolled (default none). */
  defaultPlayingId?: string | null;
  /** Called with the playing row's id, or null when playback stops. */
  onPlayingChange?: (id: string | null) => void;
  /** File types the picker offers and drops must match, e.g. "image/*,audio/*,.pdf". */
  accept?: string;
  /** Allows more than one file per pick or drop (default true). */
  multiple?: boolean;
  /** The most attachments allowed; the dropzone locks once reached (default 12). */
  maxFiles?: number;
  /** The largest file allowed, in bytes, e.g. 25 * 1024 * 1024. */
  maxSize?: number;
  /** Turns off the dropzone and the picker. */
  disabled?: boolean;
  /** The dropzone's heading (default "Drag and drop or browse files"). */
  title?: string;
  /** The line under it (default the size limit, or the kinds it takes). */
  description?: ReactNode;
  /** The heading above the list (default "Attachments"). */
  listLabel?: string;
  /** The list heading's level, to fit the page's outline (default "h3"). */
  headingAs?: "h2" | "h3" | "h4";
  /** Replace any built-in string, e.g. for another language. */
  labels?: Partial<AttachmentUploadLabels>;
}

const fill = (template: string, values: Record<string, string | number>) => template.replace(/\{(\w+)\}/g, (match, key: string) => String(values[key] ?? match));
const kindOf = (file: File): AttachmentUploadKind => (file.type.startsWith("image/") ? "image" : file.type.startsWith("audio/") ? "audio" : "file");
const COMPLETE_HOLD_MS = 1200;

/**
 * A dropzone with a list of mixed attachments under it: files, images with a preview, links that open, and voice
 * clips that play. Upload state comes from you on each item. Unlike File dropzone, which is a compact field for
 * files only, it suits a composer or a message's attachments.
 */
export function AttachmentUpload({
  value,
  defaultValue,
  onValueChange,
  onFilesAdd,
  onRemove,
  onRetry,
  onReject,
  playingId,
  defaultPlayingId = null,
  onPlayingChange,
  accept,
  multiple = true,
  maxFiles = 12,
  maxSize,
  disabled = false,
  title,
  description,
  listLabel,
  headingAs: Heading = "h3",
  labels,
  className = "",
  ...rest
}: AttachmentUploadProps) {
  const text = { ...attachmentUploadLabels, ...labels };
  const reduce = useReduceMotion();
  const id = useId();
  const [items, setItems] = useControllableState(value, defaultValue ?? [], onValueChange);
  const [playing, setPlaying] = useControllableState(playingId, defaultPlayingId, onPlayingChange);
  const [dragging, setDragging] = useState(false);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [justDone, setJustDone] = useState<ReadonlySet<string>>(() => new Set());
  const [announcement, setAnnouncement] = useState("");
  // Rows added by the latest pick stagger in; rows already there do not.
  const [batch, setBatch] = useState<string[]>([]);
  const input = useRef<HTMLInputElement>(null);
  const depth = useRef(0);
  const nextId = useRef(0);
  const owned = useRef(new Set<string>());
  const latest = useRef(items);
  latest.current = items;
  const full = items.length >= maxFiles;
  const off = disabled || full;

  useEffect(() => {
    const urls = owned.current;
    return () => urls.forEach((url) => URL.revokeObjectURL?.(url));
  }, []);

  // A row that turns complete shows a check for a moment; status changes are read out.
  const statuses = useRef(new Map(items.map((item) => [item.id, item.status])));
  const words = useRef(text);
  words.current = text;
  useEffect(() => {
    const text = words.current;
    const seen = statuses.current;
    const done: string[] = [];
    const lines: string[] = [];
    for (const item of items) {
      if (!seen.has(item.id) || seen.get(item.id) === item.status) continue;
      if (item.status === "complete") {
        done.push(item.id);
        lines.push(fill(text.completed, { name: item.name }));
      }
      if (item.status === "failed") lines.push(`${fill(text.failed, { name: item.name })} ${item.error ?? ""}`.trim());
    }
    statuses.current = new Map(items.map((item) => [item.id, item.status]));
    if (lines.length) setAnnouncement(lines.join(" "));
    if (!done.length) return;
    setJustDone((now) => new Set([...now, ...done]));
    const timer = window.setTimeout(() => setJustDone((now) => new Set([...now].filter((each) => !done.includes(each)))), COMPLETE_HOLD_MS);
    return () => window.clearTimeout(timer);
  }, [items]);

  const add = (incoming: File[]) => {
    if (off || !incoming.length) return;
    const current = latest.current;
    const rejections: AttachmentUploadRejection[] = [];
    const fresh: File[] = [];
    for (const file of multiple ? incoming : incoming.slice(0, 1)) {
      if (!acceptsFile(file, accept)) rejections.push({ file, reason: "type", message: fill(text.rejectType, { name: file.name }) });
      else if (maxSize !== undefined && file.size > maxSize) rejections.push({ file, reason: "size", message: fill(text.rejectSize, { name: file.name, size: formatBytes(maxSize) }) });
      else fresh.push(file);
    }
    const room = Math.max(0, maxFiles - current.length);
    for (const file of fresh.slice(room)) rejections.push({ file, reason: "count", message: fill(text.rejectCount, { name: file.name, max: maxFiles }) });
    if (rejections.length) {
      onReject?.(rejections);
      setAnnouncement(rejections.map((each) => each.message).join(" "));
    }
    const added = fresh.slice(0, room).map((file): AttachmentUploadItem => {
      const kind = kindOf(file);
      const url = kind === "file" || typeof URL.createObjectURL !== "function" ? undefined : URL.createObjectURL(file);
      if (url) owned.current.add(url);
      return { id: `${id}-${nextId.current++}`, name: file.name, kind, size: file.size, preview: kind === "image" ? url : undefined, href: kind === "audio" ? url : undefined, file };
    });
    if (!added.length) return;
    const next = [...current, ...added];
    latest.current = next;
    setItems(next);
    setBatch(added.map((item) => item.id));
    onFilesAdd?.(added);
    setAnnouncement((was) => `${fill(text.added, { count: added.length === 1 ? added[0]!.name : `${added.length} files` })}${rejections.length ? ` ${was}` : ""}`);
  };

  const remove = (item: AttachmentUploadItem) => {
    for (const url of [item.preview, item.href]) {
      if (url && owned.current.has(url)) {
        URL.revokeObjectURL?.(url);
        owned.current.delete(url);
      }
    }
    if (playing === item.id) setPlaying(null);
    const index = latest.current.findIndex((each) => each.id === item.id);
    const next = latest.current.filter((each) => each.id !== item.id);
    latest.current = next;
    setItems(next);
    onRemove?.(item);
    setAnnouncement(fill(text.removed, { name: item.name }));
    // Focus moves to the next row's remove button, or the previous one's, or the dropzone.
    const neighbour = next[index] ?? next[index - 1];
    requestAnimationFrame(() => {
      const target = neighbour ? document.getElementById(`${neighbour.id}-action`) : document.getElementById(`${id}-zone`);
      target?.focus({ preventScroll: true });
    });
  };

  const drag = (event: DragEvent<HTMLButtonElement>, kind: "enter" | "over" | "leave" | "drop") => {
    if (off) return;
    event.preventDefault();
    if (kind === "enter") {
      depth.current += 1;
      setDragging(true);
    } else if (kind === "over") {
      event.dataTransfer.dropEffect = "copy";
      if (!dragging) setDragging(true);
    } else if (kind === "leave") {
      depth.current = Math.max(0, depth.current - 1);
      if (depth.current === 0) setDragging(false);
    } else {
      depth.current = 0;
      setDragging(false);
      add(Array.from(event.dataTransfer.files));
    }
  };

  const preview = items.find((item) => item.id === previewId && item.kind === "image");
  const previewSrc = preview?.preview ?? preview?.href;

  return (
    <div {...rest} className={`w-full ${className}`}>
      <input
        ref={input}
        type="file"
        aria-label={text.input}
        accept={accept}
        multiple={multiple}
        disabled={off}
        tabIndex={-1}
        hidden
        onChange={(event) => {
          add(Array.from(event.currentTarget.files ?? []));
          event.currentTarget.value = "";
        }}
      />
      <motion.button
        id={`${id}-zone`}
        type="button"
        disabled={off}
        data-dragging={dragging || undefined}
        animate={reduce ? undefined : { scale: dragging ? 1.006 : 1 }}
        whileTap={reduce || off ? undefined : { scale: 0.995 }}
        transition={springs.snap}
        onClick={() => input.current?.click()}
        onDragEnter={(event) => drag(event, "enter")}
        onDragOver={(event) => drag(event, "over")}
        onDragLeave={(event) => drag(event, "leave")}
        onDrop={(event) => drag(event, "drop")}
        className="group relative isolate flex min-h-52 w-full flex-col items-center justify-center overflow-hidden rounded-panel-lg bg-tint p-2 text-center outline-none transition-colors duration-200 hover:bg-rail focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page disabled:pointer-events-none disabled:opacity-[0.55] data-[dragging]:bg-rail"
      >
        <span
          aria-hidden
          className="absolute inset-2 -z-10 rounded-panel border border-dashed border-line bg-panel transition-[border-color,background-color] duration-200 group-hover:border-ink-faint group-data-[dragging]:border-signal group-data-[dragging]:bg-signal-wash dark:bg-float"
        />
        <motion.span
          aria-hidden
          animate={reduce ? undefined : { y: dragging ? -4 : 0, scale: dragging ? 1.08 : 1 }}
          transition={{ duration: durations.base, ease: easings.out }}
          className="mb-3 grid size-11 place-items-center rounded-full bg-tint text-ink transition-colors duration-200 group-data-[dragging]:bg-contrast group-data-[dragging]:text-on-contrast"
        >
          <Upload size={18} strokeWidth={1.75} />
        </motion.span>
        <span className="text-body font-medium tracking-[-0.01em] text-ink">{full ? text.limitTitle : (title ?? text.title)}</span>
        <span className="mt-1 text-caption leading-5 text-ink-muted">
          {full ? fill(text.limitDescription, { count: items.length, max: maxFiles }) : (description ?? (maxSize !== undefined ? fill(text.descriptionMax, { size: formatBytes(maxSize) }) : text.description))}
        </span>
      </motion.button>

      {items.length > 0 && (
        <section className="mt-6" aria-labelledby={`${id}-list`}>
          <Heading id={`${id}-list`} className="text-body font-medium text-ink">
            {listLabel ?? text.attachments}
          </Heading>
          <ul className="mt-3 flex flex-col gap-2">
            <AnimatePresence initial={false}>
              {items.map((item) => (
                <AttachmentUploadRow
                  key={item.id}
                  item={item}
                  text={text}
                  reduce={reduce}
                  arrival={batch.indexOf(item.id)}
                  done={justDone.has(item.id)}
                  playing={playing === item.id}
                  onPlayingChange={(on) => setPlaying(on ? item.id : playing === item.id ? null : playing)}
                  onPreview={() => setPreviewId(item.id)}
                  onRemove={() => remove(item)}
                  onRetry={onRetry ? () => onRetry(item) : undefined}
                />
              ))}
            </AnimatePresence>
          </ul>
        </section>
      )}

      <span role="status" aria-live="polite" className="sr-only">
        {announcement}
      </span>

      <Dialog open={Boolean(preview && previewSrc)} onOpenChange={(open) => !open && setPreviewId(null)} title={preview?.name ?? ""} size="lg">
        {previewSrc && <img src={previewSrc} alt={fill(text.preview, { name: preview?.name ?? "" })} className="max-h-[70vh] w-full rounded-nested bg-inset object-contain" />}
      </Dialog>
    </div>
  );
}

interface RowProps {
  item: AttachmentUploadItem;
  text: AttachmentUploadLabels;
  reduce: boolean;
  arrival: number;
  done: boolean;
  playing: boolean;
  onPlayingChange: (playing: boolean) => void;
  onPreview: () => void;
  onRemove: () => void;
  onRetry?: () => void;
}

function AttachmentUploadRow({ item, text, reduce, arrival, done, playing, onPlayingChange, onPreview, onRemove, onRetry }: RowProps) {
  const failed = item.status === "failed";
  const uploading = item.status === "uploading";
  const delay = Math.min(Math.max(arrival, 0), 5) * 0.055;
  const size = item.size !== undefined && item.size > 0 ? formatBytes(item.size) : null;
  const icon = item.kind === "link" ? <LinkIcon /> : item.kind === "image" ? <FileImage /> : <Paperclip />;
  const progress = item.progress === undefined ? undefined : Math.max(0, Math.min(1, item.progress));
  const imageSrc = item.kind === "image" ? (item.preview ?? item.href) : undefined;

  const action = uploading ? (
    <Tooltip content={text.removeHint}>
      <IconButton id={`${item.id}-action`} aria-label={fill(text.remove, { name: item.name })} size="sm" variant="ghost" shape="circle" onClick={onRemove}>
        <X />
      </IconButton>
    </Tooltip>
  ) : done ? (
    <motion.span
      role="img"
      aria-label={text.uploadComplete}
      initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.75 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={reduce ? { duration: 0 } : springs.snap}
      className="grid size-8 shrink-0 place-items-center text-positive-ink"
    >
      <Check size={16} strokeWidth={2} />
    </motion.span>
  ) : failed && onRetry ? (
    <Tooltip content={text.retryHint}>
      <IconButton id={`${item.id}-action`} aria-label={fill(text.retry, { name: item.name })} size="sm" variant="ghost" shape="circle" onClick={onRetry} className="text-critical-ink">
        <RotateCcw />
      </IconButton>
    </Tooltip>
  ) : (
    <Tooltip content={text.removeHint}>
      <IconButton id={`${item.id}-action`} aria-label={fill(text.remove, { name: item.name })} size="sm" variant="ghost" shape="circle" onClick={onRemove}>
        <X />
      </IconButton>
    </Tooltip>
  );

  return (
    <motion.li
      layout={reduce ? false : "position"}
      initial={reduce ? false : arrival >= 0 ? { opacity: 0, y: -16, scale: 0.985 } : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -4, transition: { duration: durations.fast, ease: easings.out } }}
      transition={reduce ? { duration: 0 } : { ...springs.glide, delay, opacity: { duration: 0.16, ease: easings.out, delay } }}
      className="flex min-h-14 items-center gap-1 rounded-panel bg-tint p-1"
    >
      <div className={`relative isolate flex min-w-0 flex-1 items-center gap-3 self-stretch overflow-hidden ${item.kind === "audio" ? "rounded-full" : "rounded-nested bg-panel px-2 py-1 dark:bg-float"}`}>
        {item.kind === "audio" ? (
          <AudioPlayer layout="compact" src={item.href} duration={item.duration} playing={playing} onPlayingChange={onPlayingChange} aria-label={item.name} />
        ) : (
          <>
            {imageSrc ? (
              <Tooltip content={text.previewHint}>
                <motion.button
                  type="button"
                  aria-label={fill(text.preview, { name: item.name })}
                  onClick={onPreview}
                  whileTap={reduce ? undefined : { scale: 0.94 }}
                  transition={springs.snap}
                  className="relative size-9 shrink-0 overflow-hidden rounded-control-sm bg-inset outline-none ring-1 ring-line-soft focus-visible:ring-2 focus-visible:ring-signal"
                >
                  <img src={imageSrc} alt="" className="size-full object-cover" />
                </motion.button>
              </Tooltip>
            ) : (
              <span aria-hidden className={`grid size-7 shrink-0 place-items-center [&_svg]:size-4 ${failed ? "text-critical-ink" : "text-ink-muted"}`}>
                {failed ? <AlertCircle /> : icon}
              </span>
            )}
            <span className="min-w-0 flex-1">
              <span className="block truncate text-body font-medium leading-5 text-ink">{item.name}</span>
              {failed && <span className="block truncate text-caption leading-4 text-critical-ink">{item.error ?? text.uploadFailed}</span>}
            </span>
            <span className="shrink-0 text-caption tabular-nums text-ink-muted">{item.kind === "link" ? text.web : size}</span>
            {item.kind === "link" && item.href && (
              <Tooltip content={text.openHint}>
                <a
                  href={item.href}
                  target="_blank"
                  rel="noreferrer noopener"
                  aria-label={fill(text.open, { name: item.name })}
                  className="grid size-8 shrink-0 place-items-center rounded-full text-ink-muted outline-none transition-colors hover:bg-tint hover:text-ink focus-visible:ring-2 focus-visible:ring-signal"
                >
                  <ExternalLink size={16} strokeWidth={1.75} />
                </a>
              </Tooltip>
            )}
          </>
        )}
        <AnimatePresence>
          {uploading && (
            <motion.span
              key="progress"
              role="progressbar"
              aria-label={fill(text.uploading, { name: item.name })}
              aria-valuemin={progress === undefined ? undefined : 0}
              aria-valuemax={progress === undefined ? undefined : 100}
              aria-valuenow={progress === undefined ? undefined : Math.round(progress * 100)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: reduce ? 0 : durations.base } }}
              className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 overflow-hidden bg-rail"
            >
              <motion.span
                className="absolute inset-y-0 left-0 w-full origin-left bg-signal"
                initial={false}
                animate={progress !== undefined ? { scaleX: progress, x: "0%" } : reduce ? { scaleX: 0.35, x: "0%" } : { scaleX: 0.35, x: ["-35%", "100%"] }}
                transition={progress !== undefined || reduce ? { duration: reduce ? 0 : durations.base, ease: easings.out } : { duration: 1.2, ease: "easeInOut", repeat: Infinity }}
              />
            </motion.span>
          )}
        </AnimatePresence>
      </div>
      {action}
    </motion.li>
  );
}
