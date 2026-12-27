"use client";

import { useState } from "react";
import { RichTextEditor } from "@kiln/ui/porcelain";

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const RELEASE_NOTES = `## What's new

Shared views now **sync in real time**, and comments can _mention_ teammates.

- Search is twice as fast
- Every tool has a keyboard shortcut`;

export default function RichTextEditorDemo() {
  const [saved, setSaved] = useState<{ words: number; markdown: number } | null>(null);
  return (
    <div className="flex w-full flex-col gap-2">
      <RichTextEditor
        label="Release notes"
        defaultMarkdown={RELEASE_NOTES}
        placeholder="Write the update"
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
