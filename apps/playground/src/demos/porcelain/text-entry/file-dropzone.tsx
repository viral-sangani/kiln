"use client";

import { useEffect, useRef, useState } from "react";
import { FileDropzone, type FileDropzoneFile } from "@kilnui/react/porcelain";

const MB = 1024 * 1024;

// A sketch of the damage, so the uploaded photo has a thumbnail that opens larger.
const DROPOUT = `data:image/svg+xml,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 160 120'><rect width='160' height='120' fill='oklch(0.9 0.01 250)'/><path d='M20 96 L80 40 L140 96' fill='none' stroke='oklch(0.35 0.02 250)' stroke-width='10' stroke-linecap='round'/><circle cx='80' cy='40' r='12' fill='oklch(0.35 0.02 250)'/><path d='M96 58 l10 8 -6 4 10 9' fill='none' stroke='oklch(0.6 0.18 30)' stroke-width='3'/></svg>",
)}`;

// A warranty claim started at the counter: one photo uploaded, one that dropped and can be retried.
const CLAIM_FILES: FileDropzoneFile[] = [
  { id: "dropout", name: "Rear dropout, close up.jpg", size: 1_204_300, type: "image/jpeg", preview: DROPOUT, status: "uploaded", progress: 100 },
  { id: "receipt", name: "Purchase receipt, March.pdf", size: 96_480, type: "application/pdf", status: "failed", error: "Network connection lost" },
];

export default function FileDropzoneDemo() {
  const [files, setFiles] = useState<FileDropzoneFile[]>(CLAIM_FILES);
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
        label="Add photos of the damage"
        description="Drop photos or the receipt here, or browse"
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
