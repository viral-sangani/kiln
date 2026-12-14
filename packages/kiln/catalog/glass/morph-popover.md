# Morph popover

Liquid Glass theme · Overlays · component · ported from beUI (MIT)

A popover whose full-size panel is revealed from the corner nearest its trigger and retraces the same clip when it closes.

```tsx
import { MorphPopover, morphPopoverClip } from "@kiln/ui/glass";
```

Search words: popover, share menu, flyout, dropdown panel, reveal, clip path, popup.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Button, Input, MorphPopover, Switch } from "@kiln/ui/glass";
import { Check, ChevronDown, Link2 } from "lucide-react";
import { useState } from "react";

/* Morph popover: sharing a board from a toolbar button. */
export default function MorphPopoverDemo() {
  const [anyone, setAnyone] = useState(true);
  const [copied, setCopied] = useState(false);
  return (
    <MorphPopover trigger={<Button variant="secondary" trailingIcon={<ChevronDown />}>Share</Button>} title="Share this board" width={320}>
      <div className="grid gap-3">
        <Input aria-label="Board link" readOnly value="https://boards.example/r/field-notes" leadingIcon={<Link2 />} size="sm" />
        <Switch label="Anyone with the link can view" checked={anyone} onCheckedChange={setAnyone} />
        <Button size="sm" variant={copied ? "secondary" : "primary"} leadingIcon={copied ? <Check /> : undefined} onClick={() => setCopied(true)}>
          {copied ? "Link copied" : "Copy link"}
        </Button>
      </div>
    </MorphPopover>
  );
}
```

## API

### MorphPopover

A popover whose full-size panel is revealed from the corner nearest its trigger, then retraces the same clip on
close. Content and edges keep their size throughout. It flips to stay on screen and closes on Escape or a press
outside.

`MorphPopover(props: MorphPopoverProps)`. Defaults: `side = "bottom"`, `align = "end"`, `padding = "md"`, `defaultOpen = false`, `className = ""`.

```ts
export interface MorphPopoverProps {
  /** One button that opens and closes it, e.g. `<Button>Share</Button>`. It gets aria-expanded, aria-haspopup and aria-controls. */
  trigger: ReactElement<HTMLAttributes<HTMLElement> & { ref?: Ref<HTMLElement> }>;
  /** The panel body. Pass a function to get `close`, e.g. for a button that finishes the task. */
  children: ReactNode | ((api: MorphPopoverApi) => ReactNode);
  /** A heading at the top of the panel, which also names it, e.g. "Share this page". Without it the trigger names it. */
  title?: ReactNode;
  /** Preferred side of the trigger; it flips when there is no room. */
  side?: MorphPopoverSide;
  /** Lines the panel up with the trigger's start or end edge; the reveal starts from that corner. */
  align?: MorphPopoverAlign;
  /** Panel width in px, never wider than the viewport minus 24, e.g. 320. Leave it out to fit the content. */
  width?: number;
  /** Space around the body. */
  padding?: MorphPopoverPadding;
  /** Whether it is open (controlled). */
  open?: boolean;
  /** Open on first render (uncontrolled). */
  defaultOpen?: boolean;
  /** Called when it opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** Where focus lands when it opens. Defaults to the first control inside, else the panel. */
  initialFocus?: RefObject<HTMLElement | null>;
  /** Names the panel when there is no title and the trigger's name would not do. */
  "aria-label"?: string;
  /** Classes for the panel. */
  className?: string;
}
```

### Also exported

```ts
/**
 * The clip-path that shows a panel at `placement` from its corner nearest the trigger. `inset` is how much of each
 * clipped side is hidden, as a CSS length (e.g. "46%" or a calc()); "0%" shows the whole panel.
 */
function morphPopoverClip(placement: string, inset: string, radius = "var(--radius-menu)"): string
```

### Types

```ts
export type MorphPopoverSide = "top" | "bottom";

export type MorphPopoverAlign = "start" | "end";

/** Space around the body: md 16 px for text and forms, sm 6 px for a list of rows, none for content with its own. */
export type MorphPopoverPadding = "md" | "sm" | "none";

export interface MorphPopoverApi {
  /** Closes the popover; focus goes back to the trigger. */
  close: () => void;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/overlays/morph-popover.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/overlays/morph-popover` in the playground.
