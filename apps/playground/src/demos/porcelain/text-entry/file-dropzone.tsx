"use client";

import { useEffect, useRef, useState } from "react";
import { FileDropzone, type FileDropzoneFile } from "@kiln/ui/porcelain";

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
