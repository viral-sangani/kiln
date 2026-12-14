# Popover

Liquid Glass theme · Overlays · component · ported from UI Stacks (MIT)

A small panel anchored to a button, for a quick choice or a short form, that hands focus back when it closes.

```tsx
import { Popover } from "@kiln/ui/glass";
```

Search words: popover, dropdown panel, floating panel, menu, quick form, flyout.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Button, Popover } from "@kiln/ui/glass";
import { AlarmClock } from "lucide-react";
import { useState } from "react";

/* Popover: snooze an inbox thread. Picking a time closes the panel through its `close` API. */
const SNOOZE_TIMES = [
  { id: "later", label: "Later today", when: "6:00 PM" },
  { id: "tomorrow", label: "Tomorrow", when: "9:00 AM" },
  { id: "weekend", label: "This weekend", when: "Sat 9:00 AM" },
  { id: "next-week", label: "Next week", when: "Mon 9:00 AM" },
];

export default function PopoverDemo() {
  const [snoozed, setSnoozed] = useState<(typeof SNOOZE_TIMES)[number] | null>(null);
  return (
    <div className="flex w-full max-w-sm flex-col gap-2">
      <div className="flex items-center gap-3 rounded-control bg-inset p-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-body font-medium text-ink">Contract renewal for Q1</p>
          <p className="truncate text-label text-ink-muted">Priya Raman · 3 messages</p>
        </div>
        {/* In the body, so a tile that clips its overflow can't cut the panel off. */}
        <Popover
          trigger={
            <Button size="sm" variant="secondary" leadingIcon={<AlarmClock />}>
              Snooze
            </Button>
          }
          title="Snooze this thread"
          description="It leaves your inbox and comes back at the time you pick."
          showClose
          align="end"
          width={300}
          padding="sm"
          portal
        >
          {({ close }) => (
            <ul className="flex flex-col gap-0.5">
              {SNOOZE_TIMES.map((t) => (
                <li key={t.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setSnoozed(t);
                      close();
                    }}
                    className="flex h-9 w-full items-center justify-between gap-3 rounded-control-sm px-2.5 text-left text-body text-ink outline-none transition-colors hover:bg-tint focus-visible:ring-2 focus-visible:ring-signal"
                  >
                    <span>{t.label}</span>
                    <span className="text-label tabular-nums text-ink-muted">{t.when}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Popover>
      </div>
      <div className="flex min-h-7 items-center justify-between gap-3 px-1">
        <p aria-live="polite" className="text-label text-ink-muted">
          {snoozed ? `Snoozed until ${snoozed.label.toLowerCase()}, ${snoozed.when}.` : "In your inbox"}
        </p>
        {snoozed && (
          <Button size="xs" variant="ghost" onClick={() => setSnoozed(null)}>
            Undo
          </Button>
        )}
      </div>
    </div>
  );
}
```

## API

### Popover

`Popover(props: PopoverProps)`. Defaults: `showClose = false`, `placement = "bottom"`, `align = "center"`, `avoidCollisions = true`, `portal = false`, `width = 320`, `padding = "md"`, `arrow = true`, `defaultOpen = false`, `autoFocus = true`, `disabled = false`, `className = ""`.

```ts
export interface PopoverProps {
  /** One button that opens and closes it. It gets aria-expanded, aria-haspopup and aria-controls. */
  trigger: ReactElement<HTMLAttributes<HTMLElement>>;
  /** The panel body. Pass a function to get `close`, e.g. for a button that finishes the task. */
  children: ReactNode | ((api: PopoverApi) => ReactNode);
  /** Heading at the top of the panel; it also names the dialog. */
  title?: ReactNode;
  description?: ReactNode;
  /** A round close button in the top corner. */
  showClose?: boolean;
  /** Preferred side; it flips when the viewport has no room there. */
  placement?: PopoverPlacement;
  /** How the panel lines up with the trigger; it also shifts to stay 8 px inside the viewport. */
  align?: PopoverAlign;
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
  /** Classes for the panel. */
  className?: string;
}
```

### Types

```ts
export type PopoverPlacement = "top" | "bottom";

export type PopoverAlign = "start" | "center" | "end";

/** Space around the body: "md" is 16 px; "sm" is 6 px, the inset of Liquid Glass's menus; "none" leaves it to the content. */
export type PopoverPadding = "md" | "sm" | "none";

export interface PopoverApi {
  /** Closes the popover and hands focus back to the trigger. */
  close: () => void;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/overlays/popover.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/overlays/popover` in the playground.
