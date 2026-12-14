# Toggle group

Liquid Glass theme · Choice · component · ported from Arc (MIT)

A toolbar of toggle buttons, either several on at once (bold, italic) or one at a time (alignment), with arrow-key navigation.

```tsx
import { ToggleGroup, ToggleGroupItem } from "@kiln/ui/glass";
```

Search words: toggle group, toolbar, toggle buttons, formatting toolbar, button group, text alignment, pressed buttons.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { useState } from "react";
import { ToggleGroup, ToggleGroupItem } from "@kiln/ui/glass";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Italic,
  MessageSquare,
  PenLine,
  Strikethrough,
  Underline,
} from "lucide-react";

/* Toggle group: a comment editor's toolbar, with styles that combine, one alignment at a time, and a view filter
   whose items carry icons and labels. */
type TextStyle = "bold" | "italic" | "underline" | "strike";

export default function ToggleGroupDemo() {
  const [styles, setStyles] = useState<string[]>(["bold"]);
  const [align, setAlign] = useState("left");
  const [show, setShow] = useState<string[]>(["comments"]);
  const on = (s: TextStyle) => styles.includes(s);
  const decoration = [on("underline") && "underline", on("strike") && "line-through"].filter(Boolean).join(" ") || "none";
  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <ToggleGroup type="multiple" aria-label="Text style" size="sm" value={styles} onValueChange={setStyles}>
          <ToggleGroupItem value="bold" label="Bold">
            <Bold />
          </ToggleGroupItem>
          <ToggleGroupItem value="italic" label="Italic">
            <Italic />
          </ToggleGroupItem>
          <ToggleGroupItem value="underline" label="Underline">
            <Underline />
          </ToggleGroupItem>
          <ToggleGroupItem value="strike" label="Strikethrough">
            <Strikethrough />
          </ToggleGroupItem>
        </ToggleGroup>
        <ToggleGroup type="single" aria-label="Alignment" size="sm" deselectable={false} value={align} onValueChange={setAlign}>
          <ToggleGroupItem value="left" label="Align left">
            <AlignLeft />
          </ToggleGroupItem>
          <ToggleGroupItem value="center" label="Align center">
            <AlignCenter />
          </ToggleGroupItem>
          <ToggleGroupItem value="right" label="Align right">
            <AlignRight />
          </ToggleGroupItem>
        </ToggleGroup>
      </div>
      <p
        className="rounded-control bg-inset px-3 py-2.5 text-body text-ink"
        style={{ fontWeight: on("bold") ? 600 : 400, fontStyle: on("italic") ? "italic" : "normal", textDecorationLine: decoration, textAlign: align as "left" | "center" | "right" }}
      >
        Ship the onboarding checklist on Thursday.
      </p>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
        <span className="text-label text-ink-muted">Show in margin</span>
        <ToggleGroup type="multiple" aria-label="Show in margin" value={show} onValueChange={setShow}>
          <ToggleGroupItem value="comments">
            <MessageSquare /> Comments
          </ToggleGroupItem>
          <ToggleGroupItem value="suggestions">
            <PenLine /> Suggestions
          </ToggleGroupItem>
        </ToggleGroup>
      </div>
    </div>
  );
}
```

## API

### ToggleGroup

A row of toggle buttons, like a formatting toolbar. Single mode keeps at most one item on, with one fill gliding
between them; multiple mode lets each item toggle by itself, and neighbours that are both on join into one shape.
Tab enters the group once, the arrow keys, Home and End move between items, and Space or Enter toggles.

`ToggleGroup(props: ToggleGroupProps)`.

```ts
export type ToggleGroupProps = ToggleGroupSingleProps | ToggleGroupMultipleProps;
```

### ToggleGroupItem

One toggle button in a `ToggleGroup`.

`ToggleGroupItem(props: ToggleGroupItemProps)`. Defaults: `className = ""`.

```ts
export interface ToggleGroupItemProps extends NativeButton {
  /** The value this item reports, e.g. "italic". */
  value: string;
  /** The accessible name and tooltip; required when the item shows only an icon, e.g. "Italic". */
  label?: string;
  /** An icon, text or both: `<><AlignLeft /> Left</>`. Icons are sized for you. */
  children: ReactNode;
}
```

### Types

```ts
export type ToggleGroupSize = "sm" | "md";

export interface ToggleGroupSingleProps extends ToggleGroupBase {
  /** At most one item is on: pressing another moves the press across, e.g. text alignment. */
  type?: "single";
  /** The pressed item's value, or "" for none, when you control it. */
  value?: string;
  /** The item pressed at first when uncontrolled, e.g. "left". */
  defaultValue?: string;
  /** Called with the pressed value, or "" when the pressed item is pressed again to clear it. */
  onValueChange?: (value: string) => void;
  /** Single only: false keeps one item pressed, so pressing it again does nothing (alignment always has one). Default true. */
  deselectable?: boolean;
}

export interface ToggleGroupMultipleProps extends ToggleGroupBase {
  /** Each item turns on and off by itself, e.g. bold, italic and underline. */
  type: "multiple";
  /** The pressed values, when you control them, e.g. `["bold"]`. */
  value?: string[];
  /** The values pressed at first when uncontrolled. */
  defaultValue?: string[];
  /** Called with every pressed value, in item order. */
  onValueChange?: (value: string[]) => void;
  deselectable?: never;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/choice/toggle-group.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/choice/toggle-group` in the playground.
