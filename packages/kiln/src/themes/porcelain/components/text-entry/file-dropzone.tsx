/*!
 * Kiln · Porcelain · File dropzone
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/file-dropzone/file-dropzone.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from Arc (https://github.com/kuratlielia/uiarc), registry/components/file-upload/file-upload.tsx @ 8302b52. Copyright (c) 2026 Elia Kuratli.
 * Changed for Kiln: tokens and utilities instead of the CSS modules; the upload moved out to the caller, who passes
 * each file's status and progress back in (controlled or uncontrolled list, add, remove, retry and reject callbacks);
 * files over `maxSize` are refused with a message instead of listed as failed; Kiln's Progress bar in the rows;
 * status changes are announced; the shared reduced-motion hook, motion tokens and helpers.
 * Also from beUI (https://github.com/starc007/ui-components), components/motion/attachment-upload.tsx @ 76c1804
 * (Attachment upload, folded in here): an image row's thumbnail opens a larger preview, and the zone says when the
 * list is full. Copyright (c) 2026 Saurabh Chauhan. MIT License.
 * Also: the picked files post under `name` as a file input's would, `required`, and a form reset puts the list back;
 * every word is in `labels`.
 */
"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type DragEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { AnimatePresence, animate, motion, useIsPresent, useMotionTemplate, useMotionValue, useSpring, type HTMLMotionProps } from "motion/react";
import { ArrowUp, CircleAlert, File as FileIcon, FileArchive, FileImage, FilePlay, FileSpreadsheet, FileText, RotateCw, X } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { clamp, fillLabel } from "../../../../core/controls.js";
import { acceptsFile, formatBytes } from "../../../../core/files.js";
import { Progress } from "../feedback/progress.js";
import { Dialog } from "../overlays/dialog.js";
import { FormValue, useFieldsetDisabled, useFormReset } from "../../../../core/form-fields.js";

export type FileDropzoneStatus = "queued" | "uploading" | "uploaded" | "failed";

export interface FileDropzoneFile {
  /** A stable key for the row, e.g. "contract.pdf-48210-1733840000000-0". The dropzone makes one for files it adds. */
  id: string;
  /** Shown on the row; its extension picks the type icon, e.g. "Q3 report.pdf". */
  name: string;
  /** In bytes, shown as 48 KB or 3.4 MB. */
  size: number;
  /** The MIME type, e.g. "image/png". */
  type?: string;
  /** The picked File, for your upload code. Files from an earlier session can leave it out. */
  file?: File;
  /** Leave it out for a plain selection; set it while you upload: queued, uploading, uploaded or failed. */
  status?: FileDropzoneStatus;
  /** Upload progress from 0 to 100 while `status` is uploading, e.g. 42. */
  progress?: number;
  /** Why it failed, shown on the row, e.g. "Network connection lost". */
  error?: string;
  /** A thumbnail URL. Images the visitor adds get one automatically. */
  preview?: string;
}

export type FileDropzoneRejectReason = "type" | "size" | "count";

export interface FileDropzoneRejection {
  file: File;
  /** type: not in `accept`; size: over `maxSize`; count: over `maxFiles`. */
  reason: FileDropzoneRejectReason;
  /** The sentence shown under the dropzone, e.g. "setup.exe isn't an accepted file type." */
  message: string;
}

/** Every word the dropzone shows or says. `{name}`, `{count}`, `{max}`, `{size}` and `{progress}` are filled in. */
export const fileDropzoneLabels = {
  title: "Add files",
  description: "Drop files here or browse your device",
  dropMany: "Drop to add files",
  dropOne: "Drop to add the file",
  /** The zone's title once `maxFiles` are listed. */
  full: "File limit reached",
  fullDescription: "{count} of {max} files added",
  noteSize: "up to {size} each",
  noteCount: (max: number) => `${max} ${max === 1 ? "file" : "files"} at most`,
  /** How an accepted type reads in the note: "image/*" reads "image files". */
  noteKind: "{kind} files",
  files: "Files",
  waiting: "Waiting",
  uploading: "Uploading {progress}%",
  uploadingName: "Uploading {name}",
  uploaded: "Uploaded",
  uploadFailed: "Upload failed",
  failedPrefix: "Failed: ",
  retry: "Retry",
  retryName: "Retry {name}",
  remove: "Remove",
  removeName: "Remove {name}",
  preview: "Preview {name}",
  rejectType: "{name} isn't an accepted file type.",
  rejectSize: "{name} is larger than {size}.",
  rejectCount: (max: number) => `You can add up to ${max} ${max === 1 ? "file" : "files"}.`,
  rejectOne: "Only one file can be added.",
  rejectMore: (count: number) => `${count} more ${count === 1 ? "file wasn't" : "files weren't"} added.`,
  added: (count: number) => `${count} ${count === 1 ? "file" : "files"} added.`,
  removed: "{name} removed.",
  retrying: "Retrying {name}.",
  completed: "{name} uploaded.",
  failed: "{name} failed.",
};

export type FileDropzoneLabels = typeof fileDropzoneLabels;

export interface FileDropzoneProps extends Omit<ComponentProps<"div">, "defaultValue" | "onChange" | "children" | "onDrop"> {
  /** The listed files, when you control them; pass status, progress and error here while you upload. */
  value?: FileDropzoneFile[];
  /** The files listed at first when uncontrolled, such as ones uploaded earlier. */
  defaultValue?: FileDropzoneFile[];
  /** Called with the whole list whenever files are added or removed. */
  onValueChange?: (files: FileDropzoneFile[]) => void;
  /** Called with just the newly accepted files: start their uploads here. */
  onFilesAdd?: (files: FileDropzoneFile[]) => void;
  /** Called when a row is removed (or replaced in single mode): abort its upload here. */
  onFileRemove?: (file: FileDropzoneFile) => void;
  /** Shows Retry on failed rows; called with the row when it is pressed. */
  onFileRetry?: (file: FileDropzoneFile) => void;
  /** Called with the files that were refused and why. */
  onReject?: (rejections: FileDropzoneRejection[]) => void;
  /** File types to take, as in the file input: ".pdf,.docx", "image/*" or "image/png,application/pdf". */
  accept?: string;
  /** The largest file to take, in bytes, e.g. `10 * 1024 * 1024` for 10 MB. */
  maxSize?: number;
  /** The most files the list may hold, e.g. 5. No limit by default. */
  maxFiles?: number;
  /** Takes several files at once (default). False keeps one file, replaced by the next. */
  multiple?: boolean;
  /** Turns off dropping and browsing. */
  disabled?: boolean;
  /** The prompt's title, e.g. "Upload receipts". Default "Add files". */
  label?: string;
  /** The line under the title. Default "Drop files here or browse your device". */
  description?: ReactNode;
  /** The small print under that, e.g. "PDF or PNG, up to 10 MB". Built from accept, maxSize and maxFiles by default. */
  note?: ReactNode;
  /** The title while files hover over the zone. Default "Drop to add files". */
  dropLabel?: string;
  /** The name the picked files post under, as a file input's would, e.g. "photos". The form needs
   *  `encType="multipart/form-data"`. Rows from an earlier session have no File, so they don't post. */
  name?: string;
  /** The id of the form it posts with, when it sits outside it. */
  form?: string;
  /** Stops the form from sending while no file is listed. */
  required?: boolean;
  /** Replace any word, e.g. for another language. */
  labels?: Partial<FileDropzoneLabels>;
}

const out = [...easings.out] as [number, number, number, number];
const fade = { duration: durations.instant };
/** A short, decaying side-to-side shake: a refusal reads as "no" without moving anything else. */
const SHAKE = { x: [0, -7, 6, -4, 3, -1.5, 0] };
const PERIOD = 7;
const ring = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";

const SHEETS = {
  rest: { back: { rotate: -10, x: -9, y: 2 }, side: { rotate: 10, x: 9, y: 2 }, front: { rotate: 0, x: 0, y: 0 } },
  hover: { back: { rotate: -15, x: -13, y: 2 }, side: { rotate: 15, x: 13, y: 2 }, front: { rotate: 0, x: 0, y: -2 } },
  drag: { back: { rotate: -22, x: -20, y: -2 }, side: { rotate: 22, x: 20, y: -2 }, front: { rotate: 0, x: 0, y: -8 } },
} as const;

function TypeIcon({ name, type }: { name: string; type?: string }) {
  const ext = name.toLowerCase().split(".").pop() ?? "";
  if (type?.startsWith("image/") || ["png", "jpg", "jpeg", "gif", "webp", "svg", "avif", "heic"].includes(ext)) return <FileImage />;
  if (type?.startsWith("video/") || ["mov", "mp4", "webm", "m4v", "avi"].includes(ext)) return <FilePlay />;
  if (["zip", "gz", "tar", "rar", "7z"].includes(ext)) return <FileArchive />;
  if (["csv", "xls", "xlsx", "numbers"].includes(ext)) return <FileSpreadsheet />;
  if (type?.startsWith("text/") || ["pdf", "md", "txt", "doc", "docx", "rtf", "pages"].includes(ext)) return <FileText />;
  return <FileIcon />;
}

/** Outgoing copies are hidden from assistive tech while they leave, so only the current text is read. */
function Swap(props: HTMLMotionProps<"span">) {
  const present = useIsPresent();
  return <motion.span {...props} aria-hidden={present ? props["aria-hidden"] : true} />;
}

/** The new text rises into place while the old one lifts away, in the same slot. */
function TextSwap({ text, reduce, className = "" }: { text: string; reduce: boolean; className?: string }) {
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <Swap
        key={text}
        className={className}
        initial={reduce ? { opacity: 0 } : { opacity: 0, y: "0.3em" }}
        animate={{ opacity: 1, y: "0em" }}
        exit={reduce ? { opacity: 0, transition: fade } : { opacity: 0, y: "-0.3em", transition: { duration: durations.fast, ease: out } }}
        transition={reduce ? fade : { duration: durations.base, ease: out }}
      >
        {text}
      </Swap>
    </AnimatePresence>
  );
}

/** The circle closes, then the tick draws through it. */
function DrawnCheck({ reduce }: { reduce: boolean }) {
  return (
    <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.25} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="shrink-0 text-positive">
      <motion.path d="M12 2.5a9.5 9.5 0 1 1 0 19a9.5 9.5 0 1 1 0-19" initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.34, ease: out }} />
      <motion.path d="m8.2 12.4 2.6 2.6 5-5.2" initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: durations.base, ease: out, delay: 0.16 }} />
    </svg>
  );
}

/** A type icon, or the image itself; an image opens a larger preview. */
function Thumb({ file, label, onPreview }: { file: FileDropzoneFile; label: string; onPreview: () => void }) {
  const [broken, setBroken] = useState(false);
  if (!file.preview || broken)
    return (
      <span className="grid size-10 place-items-center rounded-control-sm bg-inset text-ink-muted [&_svg]:size-5 [&_svg]:stroke-[1.75]">
        <TypeIcon name={file.name} type={file.type} />
      </span>
    );
  return (
    <button type="button" aria-label={label} onClick={onPreview} className={`block size-10 overflow-hidden rounded-control-sm bg-inset shadow-hairline transition-[scale] active:scale-[0.94] ${ring}`}>
      <img src={file.preview} alt="" width={40} height={40} decoding="async" onError={() => setBroken(true)} className="block size-full object-cover" />
    </button>
  );
}

interface RowProps {
  file: FileDropzoneFile;
  text: FileDropzoneLabels;
  onPreview: () => void;
  reduce: boolean;
  delay: number;
  canRetry: boolean;
  onRemove: () => void;
  onRetry: () => void;
  removeRef: (node: HTMLButtonElement | null) => void;
}

function FileRow({ file, text, onPreview, reduce, delay, canRetry, onRemove, onRetry, removeRef }: RowProps) {
  const { status } = file;
  const present = useIsPresent();
  const rowRef = useRef<HTMLDivElement>(null);
  // A failure shakes the row once, at the moment it fails.
  const shookFor = useRef(status);
  useEffect(() => {
    const was = shookFor.current;
    shookFor.current = status;
    if (status !== "failed" || was === "failed" || reduce || !rowRef.current) return;
    animate(rowRef.current, SHAKE, { duration: 0.42, ease: "easeOut" });
  }, [status, reduce]);
  const failed = status === "failed";
  const progress = clamp(file.progress ?? 0, 0, 100);
  const statusText =
    status === "queued"
      ? text.waiting
      : status === "uploading"
        ? fillLabel(text.uploading, { progress: Math.round(progress) })
        : status === "uploaded"
          ? text.uploaded
          : status === "failed"
            ? file.error || text.uploadFailed
            : "";

  return (
    <motion.li
      // A leaving row is out of reach at once, so focus and screen readers never land on it while it folds away.
      inert={!present || undefined}
      // The clip reaches 4 px past the card, so its edge and shadow show while the height folds.
      className="-mx-1 -mb-1 min-w-0 overflow-hidden"
      initial={reduce ? { opacity: 0 } : { height: 0 }}
      animate={{ height: "auto", opacity: 1 }}
      exit={reduce ? { opacity: 0, transition: fade } : { height: 0, opacity: 0, transition: { height: springs.glide, opacity: { duration: durations.fast, delay: 0.04 } } }}
      transition={reduce ? fade : { height: { ...springs.glide, delay }, opacity: fade }}
    >
      {/* New rows drop in from the zone and settle while their height opens, so the rows below make room. */}
      <motion.div
        ref={rowRef}
        initial={reduce ? false : { opacity: 0, y: -18, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={reduce ? { duration: 0 } : { y: { ...springs.glide, delay }, scale: { ...springs.glide, delay }, opacity: { duration: durations.base, ease: out, delay } }}
        data-file-row=""
        className={`relative mx-1 mb-1 mt-2 grid min-h-14 grid-cols-[40px_minmax(0,1fr)_auto] items-center gap-x-3 rounded-control bg-panel py-2 ps-2 pe-1.5 transition-shadow duration-200 @max-[300px]/files:grid-cols-[minmax(0,1fr)_auto] @max-[300px]/files:pl-3.5 ${
          failed ? "shadow-[0_0_0_1px_color-mix(in_srgb,var(--kiln-critical)_45%,var(--kiln-line))]" : "shadow-control"
        }`}
      >
        <span className="@max-[300px]/files:hidden">
          <Thumb file={file} label={fillLabel(text.preview, { name: file.name })} onPreview={onPreview} />
        </span>
        <span className="grid min-w-0">
          <span className="line-clamp-2 wrap-anywhere text-body font-medium leading-5 text-ink" title={file.name}>
            {file.name}
          </span>
          <span className="flex min-w-0 items-center whitespace-nowrap text-caption leading-5 tabular-nums text-ink-muted">
            <span className="shrink-0">{formatBytes(file.size)}</span>
            {status && (
              <>
                <span aria-hidden className="px-1.5 text-ink-faint">
                  ·
                </span>
                <span className="relative flex min-w-0 flex-1">
                  <AnimatePresence mode="popLayout" initial={false}>
                    <Swap
                      key={status}
                      initial={reduce ? { opacity: 0 } : { opacity: 0, y: "0.3em" }}
                      animate={{ opacity: 1, y: "0em" }}
                      exit={reduce ? { opacity: 0, transition: fade } : { opacity: 0, y: "-0.3em", transition: { duration: durations.fast, ease: out } }}
                      transition={reduce ? fade : { duration: durations.base, ease: out }}
                      className={`inline-flex min-w-0 items-center gap-1 ${failed ? "text-critical-ink" : ""}`}
                    >
                      {status === "uploaded" && <DrawnCheck reduce={reduce} />}
                      {failed && <CircleAlert size={14} strokeWidth={2.25} aria-hidden className="shrink-0" />}
                      <span className={failed ? "min-w-0 whitespace-normal wrap-anywhere" : "min-w-0 truncate"} title={failed ? statusText : undefined}>
                        {failed && <span className="sr-only">{text.failedPrefix}</span>}
                        {statusText}
                      </span>
                    </Swap>
                  </AnimatePresence>
                </span>
              </>
            )}
          </span>
          {/* The bar opens with the upload and folds away once it lands. */}
          <AnimatePresence initial={false}>
            {(status === "uploading" || status === "queued") && (
              <motion.span
                key="bar"
                className="block overflow-hidden"
                initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={reduce ? { opacity: 0, transition: fade } : { height: 0, opacity: 0, transition: { height: { ...springs.glide, delay: 0.2 }, opacity: { duration: durations.fast, delay: 0.14 } } }}
                transition={reduce ? fade : { height: springs.glide, opacity: { duration: durations.base } }}
              >
                <Progress
                  value={status === "queued" ? 0 : progress}
                  size="sm"
                  tone="accent"
                  showValue={false}
                  aria-label={fillLabel(text.uploadingName, { name: file.name })}
                  className="pb-0.5 pt-1.5"
                />
              </motion.span>
            )}
          </AnimatePresence>
        </span>
        <span className="flex items-center">
          {/* Retry opens its own width, so the name column narrows on a spring instead of in one frame. */}
          <AnimatePresence initial={false}>
            {failed && canRetry && (
              <motion.span
                key="retry"
                className="flex overflow-hidden"
                initial={reduce ? { opacity: 0 } : { width: 0, opacity: 0 }}
                animate={{ width: "auto", opacity: 1 }}
                exit={reduce ? { opacity: 0, transition: fade } : { width: 0, opacity: 0, transition: { width: springs.glide, opacity: fade } }}
                transition={reduce ? fade : { width: springs.glide, opacity: { duration: durations.base } }}
              >
                <span className="flex py-1 ps-1 pe-1.5">
                  <button
                    type="button"
                    onClick={onRetry}
                    aria-label={fillLabel(text.retryName, { name: file.name })}
                    title={text.retry}
                    className={`inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-full bg-panel px-2.5 text-caption font-medium text-ink shadow-button transition-[scale] active:scale-[0.97] dark:bg-float @max-[440px]/files:w-7 @max-[440px]/files:justify-center @max-[440px]/files:px-0 ${ring}`}
                  >
                    <RotateCw size={14} strokeWidth={2} aria-hidden />
                    <span className="@max-[440px]/files:hidden">{text.retry}</span>
                  </button>
                </span>
              </motion.span>
            )}
          </AnimatePresence>
          <button
            ref={removeRef}
            type="button"
            data-remove=""
            onClick={onRemove}
            aria-label={fillLabel(text.removeName, { name: file.name })}
            title={text.remove}
            className={`grid size-8 shrink-0 place-items-center rounded-full text-ink-muted transition-[background-color,color,scale] hover:bg-tint hover:text-ink active:scale-[0.94] ${ring}`}
          >
            <X size={16} strokeWidth={1.75} aria-hidden />
          </button>
        </span>
      </motion.div>
    </motion.li>
  );
}

const same = (a: File, b: File) => a.name === b.name && a.size === b.size && a.lastModified === b.lastModified;

/**
 * Drag files onto a dashed target, or press it to browse. Accepted files list underneath with a type icon or
 * thumbnail, their size, upload progress and any error, plus Retry and Remove. The dropzone never uploads: it hands
 * you new files through `onFilesAdd`, and you pass each file's `status` and `progress` back in through `value`.
 * Refused files (wrong type, too large, too many) shake the target and say why underneath.
 */
export function FileDropzone({
  value,
  defaultValue,
  onValueChange,
  onFilesAdd,
  onFileRemove,
  onFileRetry,
  onReject,
  accept,
  maxSize,
  maxFiles,
  multiple = true,
  disabled: disabledProp = false,
  label,
  description,
  note,
  dropLabel,
  name,
  form,
  required,
  labels,
  className = "",
  onPointerEnter,
  onPointerLeave,
  onFocus,
  onBlur,
  ...rest
}: FileDropzoneProps) {
  const zoneRef = useRef<HTMLDivElement>(null);
  const disabled = useFieldsetDisabled(zoneRef) || disabledProp;
  const text = { ...fileDropzoneLabels, ...labels };
  const reduce = useReduceMotion();
  const id = useId();
  const [own, setOwn] = useState<FileDropzoneFile[]>(() => defaultValue ?? []);
  const files = value ?? own;
  const full = multiple && maxFiles !== undefined && files.length >= maxFiles;
  const off = disabled || full;
  const [previewId, setPreviewId] = useState<string | null>(null);
  const postRef = useRef<HTMLInputElement>(null);
  const previewing = files.find((f) => f.id === previewId && f.preview);
  const [dragging, setDragging] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focusWithin, setFocusWithin] = useState(false);
  const [error, setError] = useState<{ text: string; key: number } | null>(null);
  const [announcement, setAnnouncement] = useState("");
  // Only the latest batch staggers in.
  const [batchStart, setBatchStart] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const edgeRef = useRef<SVGRectElement>(null);
  const dragDepth = useRef(0);
  const nextId = useRef(0);
  const removeRefs = useRef(new Map<string, HTMLButtonElement>());
  // Thumbnails made here are object URLs, released when their row goes or the dropzone unmounts.
  const ownedPreviews = useRef(new Map<string, string>());
  const latest = useRef(files);
  latest.current = files;

  useEffect(() => {
    const previews = ownedPreviews.current;
    return () => previews.forEach((url) => URL.revokeObjectURL?.(url));
  }, []);

  const words = useRef(text);
  words.current = text;
  // Status changes that arrive through `value` are read out: "invoice.pdf uploaded", "scan.png failed. Too blurry".
  const statuses = useRef(new Map(files.map((f) => [f.id, f.status])));
  useEffect(() => {
    const seen = statuses.current;
    const lines: string[] = [];
    for (const f of files) {
      const was = seen.get(f.id);
      if (seen.has(f.id) && was !== f.status) {
        if (f.status === "uploaded") lines.push(fillLabel(words.current.completed, { name: f.name }));
        if (f.status === "failed") lines.push(`${fillLabel(words.current.failed, { name: f.name })} ${f.error ?? ""}`.trim());
      }
    }
    statuses.current = new Map(files.map((f) => [f.id, f.status]));
    if (lines.length) setAnnouncement(lines.join(" "));
  }, [files]);

  /* The drag glow: a wash and a brighter stretch of the edge follow the pointer on a spring, leaning toward the file. */
  const pointerX = useMotionValue(50);
  const pointerY = useMotionValue(50);
  const glowX = useSpring(pointerX, { stiffness: 260, damping: 32, mass: 0.8 });
  const glowY = useSpring(pointerY, { stiffness: 260, damping: 32, mass: 0.8 });
  const edgeLight = useMotionTemplate`radial-gradient(180px circle at ${glowX}% ${glowY}%, var(--kiln-signal), transparent 70%)`;
  const washLight = useMotionTemplate`radial-gradient(260px circle at ${glowX}% ${glowY}%, color-mix(in srgb, var(--kiln-signal) 9%, transparent), transparent 70%)`;
  const track = (event: DragEvent) => {
    const box = zoneRef.current?.getBoundingClientRect();
    if (!box) return;
    const x = ((event.clientX - box.left) / Math.max(1, box.width)) * 100;
    const y = ((event.clientY - box.top) / Math.max(1, box.height)) * 100;
    if (reduce || !dragging) {
      pointerX.jump(x);
      pointerY.jump(y);
      glowX.jump(x);
      glowY.jump(y);
    } else {
      pointerX.set(x);
      pointerY.set(y);
    }
  };

  // The dashed edge is drawn, not bordered, so its dashes can close into a solid line. Its length is fitted to the
  // measured perimeter, so every dash is the same size and the seam never shows.
  useLayoutEffect(() => {
    const zone = zoneRef.current;
    const edge = edgeRef.current;
    if (!zone || !edge) return;
    const fit = () => {
      const width = zone.offsetWidth - 1;
      const height = zone.offsetHeight - 1;
      if (width <= 0 || height <= 0) return;
      const radius = Math.max(0, Math.min(parseFloat(getComputedStyle(zone).borderTopLeftRadius) - 0.5 || 0, width / 2, height / 2));
      const perimeter = 2 * (width + height) - 8 * radius + 2 * Math.PI * radius;
      edge.setAttribute("rx", String(radius));
      edge.setAttribute("pathLength", String(Math.max(8, Math.round(perimeter / PERIOD)) * PERIOD));
    };
    fit();
    const observer = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(fit);
    observer?.observe(zone);
    return () => observer?.disconnect();
  }, []);

  // The file input that posts with `name` holds the listed files that have a File.
  useLayoutEffect(() => {
    const input = postRef.current;
    if (!input || typeof DataTransfer === "undefined") return;
    const transfer = new DataTransfer();
    for (const f of files) if (f.file) transfer.items.add(f.file);
    input.files = transfer.files;
  }, [files, name]);

  // A form reset puts the starting list back and clears a refusal.
  useFormReset(zoneRef, () => {
    setError(null);
    if (value !== undefined) return;
    const start = defaultValue ?? [];
    latest.current.filter((f) => !start.some((s) => s.id === f.id)).forEach((f) => release(f, true));
    latest.current = start;
    setOwn(start);
  }, form);

  const commit = (next: FileDropzoneFile[]) => {
    latest.current = next;
    if (value === undefined) setOwn(next);
    onValueChange?.(next);
  };

  const shake = () => {
    if (!reduce && zoneRef.current) animate(zoneRef.current, SHAKE, { duration: 0.42, ease: "easeOut" });
  };

  function addFiles(incoming: FileList | File[]) {
    if (off) return;
    const list = Array.from(incoming);
    if (!list.length) return;
    const current = latest.current;
    const kept = multiple ? current : [];
    const rejections: FileDropzoneRejection[] = [];
    const fresh: File[] = [];
    for (const file of list) {
      if (!acceptsFile(file, accept)) rejections.push({ file, reason: "type", message: fillLabel(text.rejectType, { name: file.name }) });
      else if (maxSize !== undefined && file.size > maxSize) rejections.push({ file, reason: "size", message: fillLabel(text.rejectSize, { name: file.name, size: formatBytes(maxSize) }) });
      // A file already in the list (or twice in one drop) is skipped quietly.
      else if (!fresh.some((f) => same(f, file)) && !kept.some((item) => item.file && same(item.file, file))) fresh.push(file);
    }
    const room = multiple ? Math.max(0, (maxFiles ?? Infinity) - kept.length) : 1;
    const taken = fresh.slice(0, room);
    for (const file of fresh.slice(room))
      rejections.push({
        file,
        reason: "count",
        message: multiple ? text.rejectCount(maxFiles ?? 0) : text.rejectOne,
      });

    if (rejections.length) {
      const counted = rejections.filter((r) => r.reason === "count");
      const others = rejections.filter((r) => r.reason !== "count").map((r) => r.message);
      // Every type or size refusal gets its sentence; a count refusal says the limit once.
      const lines = [...others.slice(0, 3), ...(others.length > 3 ? [text.rejectMore(others.length - 3)] : []), ...(counted.length ? [counted[0]!.message] : [])];
      setError((was) => ({ text: lines.join(" "), key: (was?.key ?? 0) + 1 }));
      shake();
      onReject?.(rejections);
    } else setError(null);
    if (!taken.length) return;

    const added = taken.map((file): FileDropzoneFile => {
      const fileId = `${file.name}-${file.size}-${file.lastModified}-${nextId.current++}`;
      const preview = file.type.startsWith("image/") && typeof URL.createObjectURL === "function" ? URL.createObjectURL(file) : undefined;
      if (preview) ownedPreviews.current.set(fileId, preview);
      return { id: fileId, name: file.name, size: file.size, type: file.type || undefined, file, preview };
    });
    // Single mode replaces the file it held.
    if (!multiple) current.forEach((f) => release(f, true));
    setBatchStart(kept.length);
    commit([...kept, ...added]);
    onFilesAdd?.(added);
    setAnnouncement(text.added(added.length));
  }

  /** Lets go of a row's thumbnail once it has closed, and tells the caller to abort its upload. */
  function release(file: FileDropzoneFile, replaced = false) {
    const preview = ownedPreviews.current.get(file.id);
    if (preview) {
      ownedPreviews.current.delete(file.id);
      window.setTimeout(() => URL.revokeObjectURL?.(preview), 600);
    }
    onFileRemove?.(file);
    if (replaced) statuses.current.delete(file.id);
  }

  // Focus stays in the list: the next row's Remove, else the previous one, else the dropzone itself.
  function remove(target: FileDropzoneFile) {
    const current = latest.current;
    const at = current.findIndex((f) => f.id === target.id);
    const neighbour = current[at + 1] ?? current[at - 1];
    release(target);
    commit(current.filter((f) => f.id !== target.id));
    setError(null);
    setAnnouncement(fillLabel(text.removed, { name: target.name }));
    requestAnimationFrame(() => (neighbour ? removeRefs.current.get(neighbour.id) : triggerRef.current)?.focus());
  }

  // Retry leaves with the failure, so focus moves to the row's Remove.
  function retry(target: FileDropzoneFile) {
    setAnnouncement(fillLabel(text.retrying, { name: target.name }));
    onFileRetry?.(target);
    requestAnimationFrame(() => removeRefs.current.get(target.id)?.focus());
  }

  // Up and Down move between rows, keeping the same action; Delete or Backspace removes the focused row.
  function onListKeyDown(event: KeyboardEvent<HTMLUListElement>) {
    const button = (event.target as HTMLElement).closest("button");
    const row = button?.closest<HTMLElement>("[data-file-row]");
    if (!button || !row) return;
    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      row.querySelector<HTMLButtonElement>("[data-remove]")?.click();
      return;
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    const rows = Array.from(event.currentTarget.querySelectorAll<HTMLElement>("[data-file-row]"));
    const next = rows[rows.indexOf(row) + (event.key === "ArrowDown" ? 1 : -1)];
    if (!next) return;
    event.preventDefault();
    const kind = button.hasAttribute("data-remove") ? "[data-remove]" : "button:not([data-remove])";
    (next.querySelector<HTMLButtonElement>(kind) ?? next.querySelector<HTMLButtonElement>("[data-remove]"))?.focus();
  }

  // Paste works while the pointer is over the dropzone or focus is in it, so a screenshot is one keystroke away.
  const pasteArmed = (hovered || focusWithin) && !off;
  const addRef = useRef(addFiles);
  useLayoutEffect(() => {
    addRef.current = addFiles;
  });
  useEffect(() => {
    if (!pasteArmed) return;
    const onPaste = (event: ClipboardEvent) => {
      const pasted = event.clipboardData?.files;
      if (!pasted?.length) return;
      if ((event.target as HTMLElement | null)?.closest?.("input:not([type=file]), textarea, [contenteditable='true']")) return;
      event.preventDefault();
      addRef.current(pasted);
    };
    document.addEventListener("paste", onPaste);
    return () => document.removeEventListener("paste", onPaste);
  }, [pasteArmed]);

  const carriesFiles = (event: DragEvent) => Array.from(event.dataTransfer?.types ?? []).includes("Files");
  const dropCopy = dropLabel ?? (multiple ? text.dropMany : text.dropOne);
  const title = full ? text.full : (label ?? text.title);
  const subtitle = full ? fillLabel(text.fullDescription, { count: files.length, max: maxFiles ?? 0 }) : (description ?? text.description);
  const types = accept
    ?.split(",")
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t) => (t.startsWith(".") ? t.slice(1).toUpperCase() : t.endsWith("/*") ? fillLabel(text.noteKind, { kind: t.slice(0, -2) }) : t))
    .join(", ");
  const noteCopy =
    note ??
    ([types, maxSize !== undefined ? fillLabel(text.noteSize, { size: formatBytes(maxSize) }) : "", maxFiles !== undefined && multiple ? text.noteCount(maxFiles) : ""]
      .filter(Boolean)
      .join(" · ")
      .replace(/^./, (c) => c.toUpperCase()) ||
      undefined);
  const labelId = `${id}-label`;
  const descriptionId = `${id}-description`;
  const noteId = `${id}-note`;
  const errorId = `${id}-error`;
  const sheets = dragging ? SHEETS.drag : hovered && !off ? SHEETS.hover : SHEETS.rest;
  const sheetMove = reduce ? { duration: 0 } : springs.snap;

  return (
    <div
      {...rest}
      onPointerEnter={(e) => {
        setHovered(true);
        onPointerEnter?.(e);
      }}
      onPointerLeave={(e) => {
        setHovered(false);
        onPointerLeave?.(e);
      }}
      onFocus={(e) => {
        setFocusWithin(true);
        onFocus?.(e);
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocusWithin(false);
        onBlur?.(e);
      }}
      className={`@container/files relative grid min-w-0 ${className}`}
    >
      <div
        ref={zoneRef}
        onDragEnter={(e) => {
          if (off || !carriesFiles(e)) return;
          e.preventDefault();
          if (!dragDepth.current) track(e);
          dragDepth.current += 1;
          setDragging(true);
        }}
        onDragOver={(e) => {
          if (off || !carriesFiles(e)) return;
          e.preventDefault();
          e.dataTransfer.dropEffect = "copy";
          track(e);
        }}
        onDragLeave={(e) => {
          if (off || !carriesFiles(e)) return;
          dragDepth.current = Math.max(0, dragDepth.current - 1);
          if (!dragDepth.current) setDragging(false);
        }}
        onDrop={(e) => {
          if (off) return;
          e.preventDefault();
          dragDepth.current = 0;
          setDragging(false);
          if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
        }}
        className={`group/zone relative grid min-w-0 rounded-panel transition-colors duration-200 ${
          dragging ? "bg-signal-wash/60" : off ? "bg-panel" : "bg-panel hover:bg-inset"
        } ${off ? "opacity-50" : ""}`}
      >
        <motion.span aria-hidden className={`pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-200 ${dragging ? "opacity-100" : "opacity-0"}`} style={{ backgroundImage: washLight }} />
        <svg aria-hidden className="pointer-events-none absolute left-px top-px h-[calc(100%-1px)] w-[calc(100%-1px)] overflow-visible">
          <rect
            ref={edgeRef}
            width="100%"
            height="100%"
            rx={17.5}
            pathLength={1358}
            className={`fill-none ${reduce ? "" : "transition-[stroke,stroke-dasharray] duration-200"} ${
              dragging ? "stroke-signal [stroke-dasharray:7_0]" : `[stroke-dasharray:3.5_3.5] ${off ? "stroke-rail-strong" : "stroke-rail-strong group-hover/zone:stroke-ink-faint"}`
            }`}
          />
        </svg>
        <motion.span
          aria-hidden
          className={`pointer-events-none absolute inset-0 rounded-[inherit] p-[1.5px] transition-opacity duration-200 ${dragging ? "opacity-100" : "opacity-0"}`}
          style={{
            backgroundImage: edgeLight,
            mask: "linear-gradient(var(--kiln-ink) 0 0) content-box exclude, linear-gradient(var(--kiln-ink) 0 0)",
            WebkitMaskComposite: "xor",
          }}
        />
        {/* Children ignore the pointer, so the whole target is one hit area for clicks and drops. */}
        <button
          ref={triggerRef}
          type="button"
          disabled={off}
          onClick={() => inputRef.current?.click()}
          // Named by its label alone; the description, the limits and any refusal are read after it.
          aria-labelledby={labelId}
          aria-describedby={[descriptionId, noteCopy ? noteId : "", error ? errorId : ""].filter(Boolean).join(" ")}
          className={`relative flex w-full flex-col items-stretch justify-center rounded-[inherit] px-5 pb-8 pt-6 text-center disabled:cursor-not-allowed [&>*]:pointer-events-none ${ring}`}
        >
          <span aria-hidden className="relative mx-auto mb-3.5 mt-2 block h-11 w-9">
            {(["back", "side", "front"] as const).map((sheet) => (
              <motion.span
                key={sheet}
                initial={false}
                animate={sheets[sheet]}
                transition={sheetMove}
                className={`absolute inset-0 grid origin-bottom place-items-end justify-center rounded-key bg-float pb-1.5 shadow-button transition-colors duration-200 before:absolute before:left-[7px] before:top-2 before:h-0.5 before:w-4 before:rounded-full before:bg-current before:opacity-30 after:absolute after:left-[7px] after:top-[13px] after:h-0.5 after:w-[11px] after:rounded-full after:bg-current after:opacity-30 ${
                  dragging ? "text-ink-muted" : "text-ink-faint"
                }`}
              >
                {sheet === "front" && <ArrowUp size={14} strokeWidth={2} />}
              </motion.span>
            ))}
          </span>
          <span id={labelId} className="relative block text-body font-medium leading-5 text-ink">
            <TextSwap text={dragging ? dropCopy : title} reduce={reduce} className="inline-block max-w-full truncate align-top" />
          </span>
          <span id={descriptionId} className="mt-1 text-label leading-5 text-ink-muted">
            {subtitle}
          </span>
          {noteCopy && (
            <span id={noteId} className="mt-1.5 text-balance text-caption leading-4 text-ink-faint">
              {noteCopy}
            </span>
          )}
        </button>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        disabled={off}
        tabIndex={-1}
        aria-hidden
        className="sr-only"
        onChange={(e) => {
          if (e.target.files) addFiles(e.target.files);
          e.target.value = "";
        }}
      />
      {/* The refusal opens on a spring under the target. */}
      <AnimatePresence initial={false}>
        {error && (
          <motion.div
            key="error"
            className="overflow-hidden"
            initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { height: 0, opacity: 0, transition: { height: springs.glide, opacity: fade } }}
            transition={reduce ? { duration: 0 } : { height: springs.glide, opacity: { duration: durations.fast } }}
          >
            <p key={error.key} id={errorId} role="alert" className="flex items-start gap-1.5 pt-3 text-label leading-5 text-critical-ink">
              <CircleAlert size={14} strokeWidth={2.25} aria-hidden className="mt-[3px] shrink-0" />
              <span className="min-w-0">{error.text}</span>
            </p>
          </motion.div>
        )}
      </AnimatePresence>
      {/* The list stays mounted, so the last row can fold away too. */}
      <ul aria-label={text.files} aria-hidden={files.length ? undefined : true} onKeyDown={onListKeyDown} className={`m-0 grid min-w-0 list-none p-0 ${files.length ? "pt-1" : ""}`}>
        <AnimatePresence initial={false}>
          {files.map((file, index) => (
            <FileRow
              key={file.id}
              file={file}
              text={text}
              onPreview={() => setPreviewId(file.id)}
              reduce={reduce}
              delay={reduce ? 0 : Math.min(Math.max(0, index - batchStart), 7) * 0.056}
              canRetry={Boolean(onFileRetry)}
              onRemove={() => remove(file)}
              onRetry={() => retry(file)}
              removeRef={(node) => {
                if (node) removeRefs.current.set(file.id, node);
                else removeRefs.current.delete(file.id);
              }}
            />
          ))}
        </AnimatePresence>
      </ul>
      <span role="status" aria-live="polite" className="sr-only">
        {announcement}
      </span>
      {/* The picked files post as a file input's would; the input is filled from the list. */}
      {name && <input ref={postRef} type="file" name={name} form={form} multiple={multiple} disabled={disabled} tabIndex={-1} aria-hidden hidden />}
      <FormValue form={form} value={files.length ? "listed" : null} disabled={disabled} required={required} onMissing={() => triggerRef.current?.focus()} />
      <Dialog open={Boolean(previewing)} onOpenChange={(open) => !open && setPreviewId(null)} title={previewing?.name ?? ""} size="lg">
        {previewing?.preview && <img src={previewing.preview} alt={fillLabel(text.preview, { name: previewing.name })} className="max-h-[70vh] w-full rounded-nested bg-inset object-contain" />}
      </Dialog>
    </div>
  );
}
