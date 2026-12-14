# File dropzone

Liquid Glass theme · Text entry · component · ported from Arc (MIT)

Drag files in or browse for them, then watch each one's upload progress, errors and thumbnails in a list you can retry or remove from.

```tsx
import { FileDropzone } from "@kiln/ui/glass";
```

Search words: file upload, dropzone, drag and drop, attachments, file picker, upload progress, image upload.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { useEffect, useRef, useState } from "react";
import { FileDropzone, type FileDropzoneFile } from "@kiln/ui/glass";

const MB = 1024 * 1024;

// Receipts sent earlier: one uploaded, one that failed and can be retried.
const EARLIER_RECEIPTS: FileDropzoneFile[] = [
  { id: "hotel-lisbon", name: "Hotel invoice, Lisbon.pdf", size: 248_120, type: "application/pdf", status: "uploaded", progress: 100 },
  { id: "taxi-airport", name: "Taxi to the airport.jpg", size: 1_840_300, type: "image/jpeg", status: "failed", error: "Network connection lost" },
];

export default function FileDropzoneDemo() {
  const [files, setFiles] = useState<FileDropzoneFile[]>(EARLIER_RECEIPTS);
  const uploads = useRef(new Map<string, number>());
  const added = useRef(0);
  useEffect(() => {
    const running = uploads.current;
    return () => running.forEach((timer) => window.clearInterval(timer));
  }, []);

  const patch = (id: string, change: Partial<FileDropzoneFile>) => setFiles((list) => list.map((f) => (f.id === id ? { ...f, ...change } : f)));
  const stop = (id: string) => {
    window.clearInterval(uploads.current.get(id));
    uploads.current.delete(id);
  };

  // A pretend upload: progress in steps. Every third new file drops its connection halfway, so Retry has work to do.
  const upload = (file: FileDropzoneFile, flaky = false) => {
    stop(file.id);
    let progress = 0;
    patch(file.id, { status: "uploading", progress: 0, error: undefined });
    const timer = window.setInterval(() => {
      progress = Math.min(100, progress + 9 + (file.size % 7) * 2);
      if (flaky && progress > 50) {
        stop(file.id);
        patch(file.id, { status: "failed", error: "Network connection lost" });
      } else if (progress >= 100) {
        stop(file.id);
        patch(file.id, { status: "uploaded", progress: 100 });
      } else patch(file.id, { progress });
    }, 280);
    uploads.current.set(file.id, timer);
  };

  return (
    <div className="w-full max-w-md">
      <FileDropzone
        label="Upload receipts"
        description="Drop receipts here or browse your device"
        accept="image/*,.pdf"
        maxSize={10 * MB}
        maxFiles={6}
        value={files}
        onValueChange={setFiles}
        onFilesAdd={(fresh) => fresh.forEach((f) => upload(f, ++added.current % 3 === 0))}
        onFileRemove={(f) => stop(f.id)}
        onFileRetry={(f) => upload(f)}
      />
    </div>
  );
}
```

## API

### FileDropzone

Drag files onto a dashed target, or press it to browse. Accepted files list underneath with a type icon or
thumbnail, their size, upload progress and any error, plus Retry and Remove. The dropzone never uploads: it hands
you new files through `onFilesAdd`, and you pass each file's `status` and `progress` back in through `value`.
Refused files (wrong type, too large, too many) shake the target and say why underneath.

`FileDropzone(props: FileDropzoneProps)`. Defaults: `multiple = true`, `disabled = false`, `label = "Add files"`, `description = "Drop files here or browse your device"`, `className = ""`.

```ts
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
}
```

### Types

```ts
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
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/text-entry/file-dropzone.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/text-entry/file-dropzone` in the playground.
