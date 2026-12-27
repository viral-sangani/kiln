"use client";

import { AttachmentUpload, type AttachmentUploadItem } from "@kiln/ui/porcelain";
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
