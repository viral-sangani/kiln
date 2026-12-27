# Button group

Liquid Glass theme · Actions · component · ported from Arc (MIT)

Two to four labelled actions joined into one pill, like Copy and Share, with a chevron for more.

```tsx
import { ButtonGroup } from "@kilnui/react/glass";
```

Search words: segmented buttons, joined buttons, toolbar, attached buttons, button bar, split actions, zoom controls.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { ButtonGroup, type ButtonGroupItem } from "@kilnui/react/glass";
import { Archive, Check, Copy, Link, Minus, Plus, Printer, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";

const SCALES = [0.5, 1, 1.5, 2, 3];

export default function ButtonGroupDemo() {
  const [copied, setCopied] = useState(false);
  const [scale, setScale] = useState(1);
  const [note, setNote] = useState("Miso aubergine · serves 2");
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(timer);
  }, [copied]);

  const at = SCALES.indexOf(scale);
  const items: ButtonGroupItem[] = [
    { id: "share", label: copied ? "Copied" : "Share", reserve: ["Copied"], icon: copied ? <Check /> : <Link />, onSelect: () => setCopied(true) },
    { id: "duplicate", label: "Duplicate", icon: <Copy />, onSelect: () => setNote("Miso aubergine (copy) added to your recipes") },
    { id: "print", label: "Print", icon: <Printer />, onSelect: () => setNote("Printing 1 page") },
  ];
  const scaleItems: ButtonGroupItem[] = [
    { id: "less", label: "Halve the recipe", icon: <Minus />, iconOnly: true, disabled: at <= 0, onSelect: () => setScale(SCALES[at - 1]) },
    { id: "level", label: `Scaled ${scale} times, press to reset`, content: `${scale}×`, onSelect: () => setScale(1) },
    { id: "more", label: "Scale up", icon: <Plus />, iconOnly: true, disabled: at >= SCALES.length - 1, onSelect: () => setScale(SCALES[at + 1]) },
  ];

  return (
    <div className="flex w-full min-w-0 flex-col items-center gap-4">
      <ButtonGroup
        aria-label="Recipe actions"
        items={items}
        menu={{
          label: "More actions",
          items: [
            { id: "rename", label: "Rename", onSelect: () => setNote("Renaming Miso aubergine") },
            { id: "archive", label: "Archive", icon: <Archive />, onSelect: () => setNote("Miso aubergine archived") },
            { id: "delete", label: "Delete", icon: <Trash2 />, tone: "danger", onSelect: () => setNote("Miso aubergine deleted") },
          ],
        }}
      />
      <ButtonGroup aria-label="Scale the recipe" variant="solid" size="sm" items={scaleItems} />
      <p role="status" className="text-caption text-ink-muted">
        {note} {scale !== 1 ? `· ingredients × ${scale}` : ""}
      </p>
    </div>
  );
}
```

## API

### ButtonGroup

Related actions joined into one surface: a shared edge and radius, hairline dividers and no gaps. One soft highlight
glides between segments under the pointer or keyboard focus, a pressed segment answers in place, a label can swap to
confirm ("Copied"), and an optional chevron opens more actions in a menu. Tab visits every segment; arrow keys,
Home and End move between them too.

`ButtonGroup(props: ButtonGroupProps)`. Defaults: `variant = "outline"`, `size = "md"`, `orientation = "horizontal"`, `collapseLabels = true`, `disabled = false`, `className = ""`.

```ts
export interface ButtonGroupProps extends Omit<ComponentProps<"div">, "children"> {
  /** The segments, in order. */
  items: ButtonGroupItem[];
  /** Adds a chevron segment at the end that opens more actions in a menu. */
  menu?: ButtonGroupMenu;
  /** Names the group, e.g. "Document actions". */
  "aria-label": string;
  /** Outline is a quiet panel; Solid is the dark fill of a primary action. */
  variant?: ButtonGroupVariant;
  /** 32 or 36 px tall. */
  size?: ButtonGroupSize;
  /** Vertical stacks the segments, for a side panel. */
  orientation?: ButtonGroupOrientation;
  /** When the row does not fit, segments with an icon drop their label and keep the icon. Horizontal only. */
  collapseLabels?: boolean;
  /** Disables every segment and the menu. */
  disabled?: boolean;
}
```

### Types

```ts
export type ButtonGroupVariant = "outline" | "solid";

export type ButtonGroupSize = "sm" | "md";

export type ButtonGroupOrientation = "horizontal" | "vertical";

export interface ButtonGroupItem {
  /** Stable key, e.g. "share". */
  id: string;
  /** The visible text and the name. A new label swaps in place, so "Share" can answer "Copied". */
  label: string;
  /** Every other label it can show, e.g. ["Copied"]. It keeps the widest one's width, so a swap never resizes the row. */
  reserve?: string[];
  /** Before the label, e.g. <Link />. A new icon crossfades in. */
  icon?: ReactNode;
  /** Shows only the icon; the label becomes the name and the tooltip. */
  iconOnly?: boolean;
  /** Shown instead of the label, e.g. a live count. The label stays the name. */
  content?: ReactNode;
  /** Runs on press, e.g. () => copyLink(). */
  onSelect?: () => void;
  /** Makes the segment a link, e.g. "/docs". */
  href?: string;
  /** Dims it and ignores presses; it stays focusable so the keyboard can find it. */
  disabled?: boolean;
}

export interface ButtonGroupMenu {
  /** Names the chevron segment, e.g. "More actions". */
  label: string;
  /** The menu's rows, as for Dropdown menu, e.g. [{ id: "archive", label: "Archive", onSelect: archive }]. */
  items: DropdownMenuEntry[];
}
```

Live demo: https://kiln.sidemaxx.ing/glass/actions/button-group. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/actions/button-group.tsx`.
