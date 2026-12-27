"use client";

import { VoiceNote } from "@kilnui/react/porcelain";
import { Sparkles } from "lucide-react";
import { useState } from "react";

export default function VoiceNoteDemo() {
  const [sent, setSent] = useState<number[]>([]);
  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <ul aria-label="Sent voice notes" className="flex min-h-10 flex-col items-end gap-1.5">
        {sent.map((ms, i) => (
          <li key={i} className="flex items-center gap-2 rounded-full bg-tint px-3 py-1.5 text-label text-ink">
            <Sparkles aria-hidden size={14} className="text-ink-muted" />
            Voice note · {Math.floor(ms / 60000)}:{String(Math.floor(ms / 1000) % 60).padStart(2, "0")}
          </li>
        ))}
      </ul>
      <VoiceNote maxDuration={60} onSend={(ms) => setSent((list) => [...list.slice(-2), ms])} />
    </div>
  );
}
