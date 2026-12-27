"use client";

import { useState } from "react";
import { RichTextEditor } from "@kilnui/react/porcelain";

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const SERVICE_NOTES = `## Repair R-4821, Surly Long Haul Trucker

Drivetrain was **badly worn**: chain at 0.75 % stretch, cassette _skipping_ on the 15.

- Replaced chain and cassette
- Bled the rear brake, new pads front and rear`;

export default function RichTextEditorDemo() {
  const [saved, setSaved] = useState<{ words: number; markdown: number } | null>(null);
  return (
    <div className="flex w-full flex-col gap-2">
      <RichTextEditor
        label="Service notes"
        defaultMarkdown={SERVICE_NOTES}
        placeholder="What was done to the bike"
        minRows={7}
        hint="Markdown works as you type: **bold**, - list, # heading."
        onValueChange={(_, details) => setSaved({ words: details.text.split(/\s+/).filter(Boolean).length, markdown: details.markdown.length })}
      />
      <p role="status" className="text-label text-ink-muted">
        {saved ? `${count(saved.words, "word", "words")}, saved as ${saved.markdown} characters of Markdown` : "Up to date"}
      </p>
    </div>
  );
}
