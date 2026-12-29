# Popover

Liquid Glass theme · Overlays · primitive · ported from UI Stacks (MIT)

A small panel anchored to a button, for a quick choice or a short form, that pops in from its arrow or is revealed from the corner nearest the button, and hands focus back when it closes.

```tsx
import { Popover } from "@kilnui/react/glass";
```

Search words: popover, dropdown panel, floating panel, quick form, flyout, share menu, popup, morph popover.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Button, Input, Popover, Switch } from "@kilnui/react/glass";
import { Check, ChevronDown, Link2 } from "lucide-react";
import { useState } from "react";

/* Popover: sharing one photograph from the archive's record page. The panel is revealed from the corner nearest the button. */
const PHOTO = {
  title: "Harbour at dawn",
  plate: "Plate 1912-041",
  link: "https://archive.example/plates/1912-041",
};

export default function PopoverDemo() {
  const [fullSize, setFullSize] = useState(false);
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex w-full max-w-sm items-center gap-3 rounded-control bg-inset p-3">
      <div className="min-w-0 flex-1">
        <p className="truncate text-body font-medium text-ink">{PHOTO.title}</p>
        <p className="truncate text-label text-ink-muted">{PHOTO.plate} · Glass negative</p>
      </div>
      <Popover
        trigger={
          <Button size="sm" variant="secondary" trailingIcon={<ChevronDown />}>
            Share
          </Button>
        }
        title="Share this photograph"
        description="People with the link see the record and a preview."
        entrance="reveal"
        align="end"
        width={320}
        portal
        onOpenChange={(open) => open && setCopied(false)}
      >
        <div className="grid gap-3">
          <Input aria-label="Link to the record" readOnly value={PHOTO.link} leadingIcon={<Link2 />} size="sm" />
          <Switch label="Include the full-size scan" checked={fullSize} onCheckedChange={setFullSize} />
          <Button size="sm" variant={copied ? "secondary" : "primary"} leadingIcon={copied ? <Check /> : undefined} onClick={() => setCopied(true)}>
            {copied ? "Link copied" : "Copy link"}
          </Button>
        </div>
      </Popover>
    </div>
  );
}
```

## API

### Popover

`Popover(props: PopoverProps)`.

```ts
/** Other props, such as `style`, `id`, `data-*` and handlers, go on the panel. */
export interface PopoverProps extends NativeDiv {
  /** One button that opens and closes it. It gets aria-expanded, aria-haspopup and aria-controls. */
  trigger: ReactElement<HTMLAttributes<HTMLElement>>;
  /** The panel body. Pass a function to get `close`, e.g. for a button that finishes the task. */
  children: ReactNode | ((api: PopoverApi) => ReactNode);
  /** Heading at the top of the panel; it also names the dialog. */
  title?: ReactNode;
  description?: ReactNode;
  /** A round close button in the top corner. */
  showClose?: boolean;
  /** The words it writes itself, e.g. { close: "Fermer" }. */
  labels?: Partial<PopoverLabels>;
  /** Preferred side of the trigger; it flips to the other side when there is no room there. */
  side?: PopoverSide;
  /** How the panel lines up with the trigger along that side (start follows the writing direction); it also shifts
   *  to stay 8 px inside the viewport. */
  align?: PopoverAlign;
  /** How it opens. "pop" scales in from the arrow; "reveal" uncovers the full-size panel from its corner nearest the
   *  trigger and retraces it on close, so text and edges never scale, and has no arrow. Reduced motion fades either way. */
  entrance?: PopoverEntrance;
  /** Flip and shift to stay inside the viewport. Turn it off for a panel that is always open in a fixed frame. */
  avoidCollisions?: boolean;
  /** Render the panel in `document.body` with fixed positioning, so a parent with `overflow: hidden` or its own
   *  stacking context can't clip or cover it. Tab still walks trigger → panel → the control after the trigger, and a
   *  trigger inside `.dark` keeps the panel dark. In an open modal dialog it mounts in that dialog, so it stays clickable.
   *  The trigger's wrapper takes no box then, so a trigger in a grid cell or positioned absolutely keeps its layout. */
  portal?: boolean;
  /** Panel width in px, never wider than the viewport minus 16. */
  width?: number;
  /** Space around the body: "md" (16 px) for text and forms, "sm" (6 px, the inset of Liquid Glass's menus) for a list of
   *  rows such as snooze times, or "none" for content that brings its own, e.g. a full-bleed image. */
  padding?: PopoverPadding;
  /** Place the panel against this element instead of the trigger, e.g. the table row whose menu button opens it. The
   *  trigger still opens and closes it and gets focus back; placement, flip, shift and the arrow follow the anchor. */
  anchor?: RefObject<Element | null>;
  arrow?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Where focus lands when someone opens it. Defaults to the first field or button inside. */
  initialFocus?: RefObject<HTMLElement | null>;
  /** Move focus in when it opens from the trigger. A controlled `open` never moves focus. */
  autoFocus?: boolean;
  /** Names the dialog when there is no title. */
  "aria-label"?: string;
  disabled?: boolean;
  /** The panel. */
  ref?: Ref<HTMLDivElement>;
  /** Classes for the panel. */
  className?: string;
}
```

### Types

```ts
export type PopoverSide = "top" | "right" | "bottom" | "left";

export type PopoverAlign = "start" | "center" | "end";

/** How it opens: "pop" scales in from the arrow; "reveal" uncovers the full-size panel from its corner nearest the trigger. */
export type PopoverEntrance = "pop" | "reveal";

/** Space around the body: "md" is 16 px; "sm" is 6 px, the inset of Liquid Glass's menus; "none" leaves it to the content. */
export type PopoverPadding = "md" | "sm" | "none";

/** The words Popover writes itself. */
export interface PopoverLabels {
  /** Names the close button. */
  close: string;
}

export interface PopoverApi {
  /** Closes the popover and hands focus back to the trigger. */
  close: () => void;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/overlays/popover. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/overlays/popover.tsx`.
