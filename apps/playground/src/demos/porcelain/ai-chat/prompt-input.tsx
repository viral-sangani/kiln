"use client";

import { PromptInput, PromptInputModelPicker, type PromptInputModel, type PromptInputStatus } from "@kilnui/react/porcelain";
import { useEffect, useRef, useState } from "react";

/* A research assistant's prompt: ask about bees (Enter), attach a file (paperclip, paste or drop), pick a model.
   Sending starts a pretend reply for three seconds, so Send turns into Stop. */
const MODELS: PromptInputModel[] = [
  { value: "swift", label: "Swift", description: "Fast answers for everyday questions" },
  { value: "deep", label: "Deep", description: "Slower; reasons through hard problems" },
  { value: "vision", label: "Vision", description: "Reads photos of frames and specimens", disabled: true },
];

export default function PromptInputDemo() {
  const [status, setStatus] = useState<PromptInputStatus>("ready");
  const [model, setModel] = useState("swift");
  const [sent, setSent] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return (
    <div className="flex w-full max-w-xl flex-col gap-3">
      <PromptInput
        placeholder="Ask about bees, your hive log or a paper…"
        status={status}
        accept="image/*,.pdf,.csv,.txt"
        defaultAttachments={[{ id: "counts", name: "transect-counts-2026.csv", size: 61_400, type: "text/csv" }]}
        hint={(text) => (text ? `≈ ${Math.ceil(text.length / 4)} tokens` : null)}
        toolbar={<PromptInputModelPicker models={MODELS} value={model} onValueChange={setModel} />}
        onSubmit={(text, files) => {
          setSent(`${text || "Files only"}${files.length ? ` · ${files.length} ${files.length === 1 ? "file" : "files"}` : ""}`);
          setStatus("streaming");
          timer.current = window.setTimeout(() => setStatus("ready"), 3000);
        }}
        onStop={() => {
          window.clearTimeout(timer.current);
          setStatus("ready");
        }}
      />
      <p className="min-h-4 truncate px-1 text-caption leading-4 text-ink-muted">{sent ? `Sent to ${MODELS.find((m) => m.value === model)?.label}: ${sent}` : "Enter sends · Shift+Enter adds a line"}</p>
    </div>
  );
}
