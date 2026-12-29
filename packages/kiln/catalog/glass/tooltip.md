# Tooltip

Liquid Glass theme · Overlays · primitive · based on UI Stacks (MIT)

A short hint with an optional shortcut that appears on hover or keyboard focus.

```tsx
import { Tooltip } from "@kilnui/react/glass";
```

Search words: tooltip, hint, hover text, help text, shortcut hint.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { IconButton, Tooltip } from "@kilnui/react/glass";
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
        <Tooltip size="md" side="bottom" title="Undo" content="Puts back your last formatting change." shortcut={["⌘", "Z"]}>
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

A short hint for a control, with an optional shortcut, shown after a short hover or on keyboard focus. It renders in
a layer above the page, so a clipping parent never cuts it off, and it describes its trigger while it shows. It is
never the only name of a control: an icon button still needs its own aria-label.

`Tooltip(props: TooltipProps)`. Defaults: `side = "top"`, `align = "center"`, `size = "sm"`, `arrow = true`, `delay = 300`, `defaultOpen = false`, `disabled = false`, `className = ""`.

```ts
/** Other props, such as `style`, `id`, `data-*` and handlers, go on the inline wrapper around the trigger. */
export interface TooltipProps extends Omit<ComponentProps<"span">, "content" | "title" | "children"> {
  /** The hint. With size "md" it is the line under the title. */
  content: ReactNode;
  /** Bold first line of the "md" card. */
  title?: string;
  /** Keys shown as chips, e.g. ["⌘", "D"]. */
  shortcut?: string[];
  /** Preferred side; it flips to the opposite side when the viewport has no room, and above or below when neither
   *  side has, e.g. a 240 px card to the right of a trigger on a phone. */
  side?: TooltipSide;
  /** How the bubble lines up with the trigger along that side; start follows the writing direction above or below. */
  align?: TooltipAlign;
  /** "sm" is a one-line label; "md" is a 240 px card with a title. */
  size?: "sm" | "md";
  /** The rounded tip that points at the trigger. */
  arrow?: boolean;
  /** Milliseconds of hover or keyboard focus before it opens. */
  delay?: number;
  /** Controlled open state, e.g. to show it during an onboarding step. */
  open?: boolean;
  /** Starting open state when uncontrolled. */
  defaultOpen?: boolean;
  /** Called when it shows or hides, e.g. setOpen. */
  onOpenChange?: (open: boolean) => void;
  /** Stops it showing, e.g. while a menu from the same button is open. */
  disabled?: boolean;
  /** One focusable element, such as a button or a link. It gets aria-describedby while the tooltip shows: the shortcut
   *  alone when its aria-label already says the tip's words. */
  children: ReactElement<HTMLAttributes<HTMLElement>>;
  /** Classes for the inline wrapper around the trigger. */
  className?: string;
}
```

### Types

```ts
export type TooltipSide = "top" | "right" | "bottom" | "left";

export type TooltipAlign = "start" | "center" | "end";
```

Live demo: https://kiln.sidemaxx.ing/glass/overlays/tooltip. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/overlays/tooltip.tsx`.
