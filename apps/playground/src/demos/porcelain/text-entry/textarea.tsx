"use client";

import { Button, IconButton, Textarea } from "@kilnui/react/porcelain";
import { Bold, Italic, List } from "lucide-react";
import { useRef, useState } from "react";

const REPLY =
  "Hi Oskar, the rear wheel was out of true and two spokes had snapped. We replaced both and trued it, so it’s ready to collect after 2 pm.";

const LIMIT = 280;

export default function TextareaDemo() {
  const field = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState(REPLY);
  const [sent, setSent] = useState(false);

  const edit = (next: string, caret: [number, number]) => {
    const el = field.current;
    if (!el || next.length > LIMIT) return;
    setText(next);
    setSent(false);
    // Once React has written the new text, put the selection back around the same words.
    requestAnimationFrame(() => el.setSelectionRange(caret[0], caret[1]));
  };
  // Wraps the selection in a Markdown mark.
  const wrap = (mark: string) => {
    const el = field.current;
    if (!el) return;
    const [a, b] = [el.selectionStart, el.selectionEnd];
    edit(text.slice(0, a) + mark + text.slice(a, b) + mark + text.slice(b), [a + mark.length, b + mark.length]);
  };
  // Starts the current line with "- ".
  const bullet = () => {
    const el = field.current;
    if (!el) return;
    const at = el.selectionStart;
    const line = text.lastIndexOf("\n", at - 1) + 1;
    edit(`${text.slice(0, line)}- ${text.slice(line)}`, [at + 2, at + 2]);
  };

  return (
    <div className="flex w-full max-w-[380px] flex-col gap-3">
      <Textarea
        ref={field}
        label="Reply to Oskar Lind"
        value={text}
        onValueChange={(v) => {
          setText(v);
          setSent(false);
        }}
        maxLength={LIMIT}
        maxRows={6}
        placeholder="Write a reply…"
        hint="Markdown works here."
        toolbar={
          <>
            {/* Pressing a tool keeps focus (and the selection) in the text. */}
            <IconButton size="xs" shape="square" aria-label="Bold" onMouseDown={(e) => e.preventDefault()} onClick={() => wrap("**")}>
              <Bold />
            </IconButton>
            <IconButton size="xs" shape="square" aria-label="Italic" onMouseDown={(e) => e.preventDefault()} onClick={() => wrap("_")}>
              <Italic />
            </IconButton>
            <IconButton size="xs" shape="square" aria-label="Bulleted list" onMouseDown={(e) => e.preventDefault()} onClick={bullet}>
              <List />
            </IconButton>
          </>
        }
      />
      <div className="flex items-center justify-between gap-3">
        <p role="status" className="text-label text-ink-muted">
          {sent ? "Reply sent to Oskar Lind." : "Oskar gets this by email."}
        </p>
        <Button
          size="sm"
          disabled={!text.trim()}
          onClick={() => {
            setSent(true);
            setText("");
          }}
        >
          Send reply
        </Button>
      </div>
    </div>
  );
}
