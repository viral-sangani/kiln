# Textarea

Liquid Glass theme · Text entry · component · ported from UI Stacks (MIT)

A multi-line field that grows with its text, with a character counter and room for a formatting toolbar.

```tsx
import { Textarea, textareaLabels } from "@kiln/ui/glass";
```

Search words: textarea, multiline, comment box, message, auto-resize, character count.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Button, IconButton, Textarea } from "@kiln/ui/glass";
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
```

## API

### Textarea

`Textarea(props: TextareaProps)`. Defaults: `validation = "none"`, `variant = "outline"`, `size = "md"`, `autoGrow = true`, `maxRows = 8`, `counter = true`, `className = ""`.

```ts
export interface TextareaProps extends Omit<ComponentProps<"textarea">, "size"> {
  label?: ReactNode;
  /** Helper text under the field. An error message takes its place. */
  hint?: ReactNode;
  /** Error message under the field. Setting it turns the field red. */
  error?: ReactNode;
  /** Mark the field without a message. `error` wins over this. */
  validation?: TextareaValidation;
  /** Outline: surface with a 1 px border. Filled: a grey well that turns white on focus. */
  variant?: TextareaVariant;
  /** Text and padding: sm with label text, md with body text, lg with larger text and four rows. */
  size?: TextareaSize;
  /** Grow with the text from `minRows` up to `maxRows`, then scroll. Default true. */
  autoGrow?: boolean;
  /** Visible lines when empty. Default 3 (sm, md) or 4 (lg). */
  minRows?: number;
  maxRows?: number;
  /** Show "used/limit" in the corner when `maxLength` is set. Default true. */
  counter?: boolean;
  /** Buttons on the left of the footer, e.g. bold, italic, list, link. */
  toolbar?: ReactNode;
  /** Called with the text on every change. */
  onValueChange?: (value: string) => void;
  /** The words it says; see `textareaLabels`. */
  labels?: Partial<TextareaLabels>;
  /** Class for the wrapper that holds the label, the field and the message. */
  className?: string;
}
```

### Also exported

```ts
/** The words Textarea says, in English by default. */
const textareaLabels = {
  /** Read after the counter, e.g. "120/280 characters used". */
  used: "characters used",
  /** Announced once the text reaches `maxLength`. */
  limit: "Character limit reached",
}
```

### Types

```ts
export type TextareaSize = "sm" | "md" | "lg";

export type TextareaVariant = "outline" | "filled";

export type TextareaValidation = "none" | "error" | "success";

export type TextareaLabels = typeof textareaLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/text-entry/textarea. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/text-entry/textarea.tsx`.
