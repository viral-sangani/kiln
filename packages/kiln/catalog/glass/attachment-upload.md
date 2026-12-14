# Attachment upload

Liquid Glass theme · Text entry · component · ported from beUI (MIT)

A dropzone over a list of mixed attachments, with files, image previews, links and voice clips that play, and upload progress, retry and remove on each row.

```tsx
import { AttachmentUpload, attachmentUploadLabels } from "@kiln/ui/glass";
```

Search words: file upload, attachments, dropzone, drag and drop upload, image upload, upload list, media attachments, uploader.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { AttachmentUpload, type AttachmentUploadItem } from "@kiln/ui/glass";
import { useEffect, useRef, useState } from "react";

const PREVIEW = `data:image/svg+xml,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 160 100'><rect width='160' height='100' fill='oklch(0.86 0.06 230)'/><circle cx='118' cy='30' r='14' fill='oklch(0.95 0.05 90)'/><path d='M0 100 L52 46 L92 82 L118 62 L160 100 Z' fill='oklch(0.62 0.09 160)'/></svg>",
)}`;

const ATTACHMENTS: AttachmentUploadItem[] = [
  { id: "a-brief", name: "launch-brief.pdf", kind: "file", size: 482_000, status: "complete" },
  { id: "a-shot", name: "hero-sketch.svg", kind: "image", size: 24_600, preview: PREVIEW },
  { id: "a-link", name: "Research board", kind: "link", href: "https://example.com/research" },
  { id: "a-memo", name: "Standup memo", kind: "audio", duration: 48 },
  { id: "a-sheet", name: "budget-q3.xlsx", kind: "file", size: 1_250_000, status: "failed", error: "The connection dropped" },
];

export default function AttachmentUploadDemo() {
  const [items, setItems] = useState(ATTACHMENTS);
  const timers = useRef(new Set<ReturnType<typeof setInterval>>());
  useEffect(() => {
    const running = timers.current;
    return () => running.forEach(clearInterval);
  }, []);
  // A stand-in upload: progress climbs, then the row turns complete.
  const upload = (ids: string[]) => {
    setItems((list) => list.map((item) => (ids.includes(item.id) ? { ...item, status: "uploading", progress: 0, error: undefined } : item)));
    const timer = setInterval(() => {
      setItems((list) => {
        const next = list.map((item): AttachmentUploadItem => {
          if (!ids.includes(item.id) || item.status !== "uploading") return item;
          const progress = Math.min(1, (item.progress ?? 0) + 0.2);
          return progress >= 1 ? { ...item, status: "complete", progress: undefined } : { ...item, progress };
        });
        if (!next.some((item) => ids.includes(item.id) && item.status === "uploading")) {
          clearInterval(timer);
          timers.current.delete(timer);
        }
        return next;
      });
    }, 300);
    timers.current.add(timer);
  };
  return (
    <AttachmentUpload
      className="max-w-xl"
      value={items}
      onValueChange={setItems}
      onFilesAdd={(added) => upload(added.map((item) => item.id))}
      onRetry={(item) => upload([item.id])}
      accept="image/*,audio/*,.pdf,.docx,.xlsx,.csv"
      maxSize={25 * 1024 * 1024}
      maxFiles={8}
    />
  );
}
```

## API

### AttachmentUpload

A dropzone with a list of mixed attachments under it: files, images with a preview, links that open, and voice
clips that play. Upload state comes from you on each item. Unlike File dropzone, which is a compact field for
files only, it suits a composer or a message's attachments.

`AttachmentUpload(props: AttachmentUploadProps)`. Defaults: `defaultPlayingId = null`, `multiple = true`, `maxFiles = 12`, `disabled = false`, `headingAs = "h3"`, `className = ""`.

```ts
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
```

### Also exported

```ts
/** Every string the component shows or announces. `{name}`, `{count}`, `{max}` and `{size}` are filled in. */
const attachmentUploadLabels // 26 keys
```

### Types

```ts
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

export type AttachmentUploadLabels = typeof attachmentUploadLabels;
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/text-entry/attachment-upload.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/text-entry/attachment-upload` in the playground.
