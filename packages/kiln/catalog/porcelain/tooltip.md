# Tooltip

Porcelain theme · Overlays · component · ported from UI Stacks (MIT)

A short hint with an optional shortcut that appears on hover or keyboard focus.

```tsx
import { Tooltip } from "@kiln/ui/porcelain";
```

Search words: tooltip, hint, hover text, help text, shortcut hint.

## Example

```tsx
"use client";

import { IconButton, Tooltip } from "@kiln/ui/porcelain";
import { Bold, Italic, Strikethrough, Undo2 } from "lucide-react";
import { useState, type ReactNode } from "react";

/* Tooltip: a formatting toolbar. One-line tips name each button and its shortcut; Undo gets the larger card. */
type Mark = "bold" | "italic" | "strike";

const MARKS: { id: Mark; label: string; keys: string[]; icon: ReactNode }[] = [
  { id: "bold", label: "Bold", keys: ["⌘", "B"], icon: <Bold /> },
  { id: "italic", label: "Italic", keys: ["⌘", "I"], icon: <Italic /> },
  { id: "strike", label: "Strikethrough", keys: ["⌘", "⇧", "X"], icon: <Strikethrough /> },
];

export default function TooltipDemo() {
  const [marks, setMarks] = useState<Mark[]>(["italic"]);
  const [history, setHistory] = useState<Mark[][]>([]);
  const toggle = (m: Mark) => {
    setHistory([...history, marks]);
    setMarks(marks.includes(m) ? marks.filter((x) => x !== m) : [...marks, m]);
  };
  const undo = () => {
    const last = history[history.length - 1];
    if (!last) return;
    setMarks(last);
    setHistory(history.slice(0, -1));
  };
  const style = `${marks.includes("bold") ? "font-semibold" : ""} ${marks.includes("italic") ? "italic" : ""} ${marks.includes("strike") ? "line-through" : ""}`;
  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-5">
      <div role="group" aria-label="Text formatting" className="flex items-center gap-1 rounded-control bg-panel p-1 shadow-resting">
        {MARKS.map((m) => (
          <Tooltip key={m.id} content={m.label} shortcut={m.keys}>
            <IconButton
              aria-label={m.label}
              aria-pressed={marks.includes(m.id)}
              variant={marks.includes(m.id) ? "soft" : "ghost"}
              shape="square"
              size="sm"
              onClick={() => toggle(m.id)}
            >
              {m.icon}
            </IconButton>
          </Tooltip>
        ))}
        <span aria-hidden className="mx-1 h-5 w-px bg-line" />
        <Tooltip size="md" placement="bottom" title="Undo" content="Puts back your last formatting change." shortcut={["⌘", "Z"]}>
          <IconButton aria-label="Undo" shape="square" size="sm" disabled={history.length === 0} onClick={undo}>
            <Undo2 />
          </IconButton>
        </Tooltip>
      </div>
      <p className={`text-center text-lead text-ink ${style}`}>Ship the pricing page before the March review.</p>
    </div>
  );
}
```

## API

### Tooltip

`Tooltip(props: TooltipProps)`. Defaults: `placement = "top"`, `size = "sm"`, `arrow = true`, `delay = 300`, `defaultOpen = false`, `disabled = false`, `className = ""`.

```ts
export interface TooltipProps {
  /** The hint. With size "md" it is the line under the title. */
  content: ReactNode;
  /** Bold first line of the "md" card. */
  title?: string;
  /** Keys shown as chips, e.g. ["⌘", "D"]. */
  shortcut?: string[];
  /** Preferred side; it flips to the opposite side when the viewport has no room. */
  placement?: TooltipPlacement;
  /** "sm" is a one-line label; "md" is a 240 px card with a title. */
  size?: "sm" | "md";
  arrow?: boolean;
  /** Milliseconds of hover or keyboard focus before it opens. */
  delay?: number;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  /** One focusable element, such as a button or a link. It gets aria-describedby while the tooltip shows. */
  children: ReactElement<HTMLAttributes<HTMLElement>>;
  className?: string;
}
```

### Types

```ts
export type TooltipPlacement = "top" | "bottom" | "left" | "right";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/overlays/tooltip.tsx`. Live demo: the playground (`pnpm dev`), Overlays.
