# Floating button group

Liquid Glass theme · Actions · component · ported from Arc (MIT)

Soft buttons in a tray with one shared highlight that morphs between them, for a canvas or selection toolbar.

```tsx
import { FloatingButtonGroup } from "@kiln/ui/glass";
```

Search words: toolbar, floating toolbar, selection toolbar, action bar, canvas controls, dock.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { FloatingButtonGroup, type FloatingButtonGroupItem } from "@kiln/ui/glass";
import { Check, Link, Play, Redo2, Undo2 } from "lucide-react";
import { useEffect, useState } from "react";

export default function FloatingButtonGroupDemo() {
  const [presenting, setPresenting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [last, setLast] = useState("Nothing yet");
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(timer);
  }, [copied]);

  const items: FloatingButtonGroupItem[] = [
    { id: "undo", label: "Undo", icon: <Undo2 />, iconOnly: true, shortcut: ["⌘", "Z"] },
    { id: "redo", label: "Redo", icon: <Redo2 />, iconOnly: true, shortcut: ["⇧", "⌘", "Z"] },
    { type: "separator" },
    { id: "present", label: "Present", icon: <Play />, pressed: presenting, onSelect: () => setPresenting((p) => !p) },
    { id: "share", label: copied ? "Copied" : "Share", icon: copied ? <Check /> : <Link />, reserveLabels: ["Copied"], onSelect: () => setCopied(true) },
  ];

  return (
    <div className="flex flex-col items-center gap-3">
      <FloatingButtonGroup aria-label="Board actions" variant="floating" items={items} onAction={(id) => setLast(id)} />
      <p className="text-caption text-ink-muted">Last action: {last}</p>
    </div>
  );
}
```

## API

### FloatingButtonGroup

Separate soft buttons in a quiet tray. One shared highlight morphs, in place and size, to whichever button the
pointer or keyboard is on, fades when the pointer leaves, and settles darker while a button is pressed. Icon-only
buttons and shortcuts get a tooltip. It is a toolbar: Tab enters once, arrow keys move, Home and End jump to the ends.

`FloatingButtonGroup(props: FloatingButtonGroupProps)`. Defaults: `variant = "muted"`, `size = "md"`, `orientation = "horizontal"`, `iconOnly = false`, `className = ""`.

```ts
export interface FloatingButtonGroupProps extends Omit<ComponentProps<"div">, "children"> {
  /** Actions and separators, in order. */
  items: readonly FloatingButtonGroupItem[];
  /** Names the toolbar, e.g. "Board actions". */
  "aria-label": string;
  /** Muted sits quietly on a page; Floating raises the tray with a shadow, for overlays such as a selection toolbar. */
  variant?: FloatingButtonGroupVariant;
  /** 30 or 36 px buttons. */
  size?: FloatingButtonGroupSize;
  /** Vertical stacks the buttons, for a side rail. */
  orientation?: FloatingButtonGroupOrientation;
  /** Shows every action as an icon with its label in a tooltip. An action's own `iconOnly` wins. */
  iconOnly?: boolean;
  /** Side of the tooltips. Top for a row and right for a column by default. */
  tooltipPlacement?: TooltipPlacement;
  /** Called with the action's id after its own onSelect, e.g. (id) => track(id). */
  onAction?: (id: string) => void;
}
```

### Types

```ts
export type FloatingButtonGroupVariant = "muted" | "floating";

export type FloatingButtonGroupSize = "sm" | "md";

export type FloatingButtonGroupOrientation = "horizontal" | "vertical";

export interface FloatingButtonGroupAction {
  type?: "action";
  /** Stable key, also passed to onAction, e.g. "undo". */
  id: string;
  /** The visible label, or the name and tooltip when only the icon shows, e.g. "Undo". */
  label: string;
  /** Before the label, e.g. <Undo2 />. */
  icon?: ReactNode;
  /** Shows only the icon, with the label in a tooltip. Wins over the group's `iconOnly`. */
  iconOnly?: boolean;
  /** Runs on press, e.g. () => undo(). */
  onSelect?: () => void;
  /** Dims it and ignores presses; arrow keys skip it. */
  disabled?: boolean;
  /** Makes it a toggle that switches a mode on, e.g. Present: sets aria-pressed and keeps a quiet tint while on. */
  pressed?: boolean;
  /** Keys shown in its tooltip, e.g. ["⌘", "Z"]. The group doesn't bind them. */
  shortcut?: string[];
  /** Other labels it can switch to, e.g. ["Copied"]. It keeps the widest one's width, so nothing moves. */
  reserveLabels?: readonly string[];
}

export interface FloatingButtonGroupSeparator {
  type: "separator";
  /** Stable key, when there are several. */
  id?: string;
}

export type FloatingButtonGroupItem = FloatingButtonGroupAction | FloatingButtonGroupSeparator;
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/actions/floating-button-group.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/actions/floating-button-group` in the playground.
