# Button group

Liquid Glass theme · Actions · component · ported from Arc (MIT)

Related actions joined into one surface with a gliding highlight, labels that swap to confirm, and a chevron for more actions.

```tsx
import { ButtonGroup } from "@kiln/ui/glass";
```

Search words: segmented buttons, joined buttons, toolbar, attached buttons, button bar, split actions, zoom controls.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { ButtonGroup, type ButtonGroupItem } from "@kiln/ui/glass";
import { Archive, Check, Copy, Download, Link, Minus, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";

export default function ButtonGroupDemo() {
  const [copied, setCopied] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [note, setNote] = useState("Quarterly plan.pdf");
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(timer);
  }, [copied]);

  const items: ButtonGroupItem[] = [
    { id: "share", label: copied ? "Copied" : "Share", reserve: ["Copied"], icon: copied ? <Check /> : <Link />, onSelect: () => setCopied(true) },
    { id: "duplicate", label: "Duplicate", icon: <Copy />, onSelect: () => setNote("Quarterly plan (copy).pdf") },
    { id: "download", label: "Download", icon: <Download />, onSelect: () => setNote("Downloading Quarterly plan.pdf") },
  ];
  const zoomItems: ButtonGroupItem[] = [
    { id: "out", label: "Zoom out", icon: <Minus />, iconOnly: true, disabled: zoom <= 50, onSelect: () => setZoom((z) => Math.max(50, z - 25)) },
    { id: "level", label: `Zoom ${zoom}%`, content: `${zoom}%`, onSelect: () => setZoom(100) },
    { id: "in", label: "Zoom in", icon: <Plus />, iconOnly: true, disabled: zoom >= 200, onSelect: () => setZoom((z) => Math.min(200, z + 25)) },
  ];

  return (
    <div className="flex w-full min-w-0 flex-col items-center gap-4">
      <ButtonGroup
        aria-label="Document actions"
        items={items}
        menu={{
          label: "More actions",
          items: [
            { id: "rename", label: "Rename", onSelect: () => setNote("Renaming Quarterly plan.pdf") },
            { id: "archive", label: "Archive", icon: <Archive />, onSelect: () => setNote("Archived Quarterly plan.pdf") },
            { id: "delete", label: "Delete", icon: <Trash2 />, tone: "danger", onSelect: () => setNote("Deleted Quarterly plan.pdf") },
          ],
        }}
      />
      <ButtonGroup aria-label="Zoom" variant="solid" size="sm" items={zoomItems} />
      <p className="text-caption text-ink-muted">{note}</p>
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

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/actions/button-group.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/actions/button-group` in the playground.
