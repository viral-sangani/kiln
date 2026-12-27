# Preview rail

Liquid Glass theme · Navigation · component · ported from beUI (MIT)

A rail of thin ticks for jumping between sections, which previews each section in a card as you point at it.

```tsx
import { PreviewRail } from "@kilnui/react/glass";
```

Search words: table of contents, scroll spy, section nav, minimap, page outline, tick navigation.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { useState } from "react";
import { PreviewRail, type PreviewRailItem } from "@kilnui/react/glass";

/* Preview rail: ticks beside a long exhibition catalogue. Point at or tab to a tick to preview its section; pick it
   to go there. */
const CATALOGUE: PreviewRailItem[] = [
  { id: "foreword", label: "Foreword", description: "Why a fishing town kept 38,000 photographs of itself." },
  { id: "marsh", label: "Edith Marsh", description: "The harbourmaster's daughter who bought a camera in 1904." },
  { id: "fleet", label: "The herring fleet", description: "Forty years of boats, nets and the women who gutted the catch." },
  { id: "plates", label: "Glass and silver", description: "How the negatives were made, stored and nearly lost." },
  { id: "town", label: "The town changes", description: "Mill Street before and after the 1953 flood." },
  { id: "list", label: "List of works", description: "All 86 photographs in the exhibition, with plate numbers." },
];

export default function PreviewRailDemo() {
  const [section, setSection] = useState("fleet");
  const current = CATALOGUE.find((item) => item.id === section) ?? CATALOGUE[0]!;
  const at = CATALOGUE.indexOf(current) + 1;
  return (
    <PreviewRail aria-label="Catalogue sections" items={CATALOGUE} value={section} onValueChange={setSection} className="max-w-xl">
      <article className="flex h-full flex-col justify-center gap-2 rounded-panel bg-panel p-6 shadow-resting">
        <p className="text-caption font-medium tabular-nums text-ink-muted">
          Harbour Lives · {at} of {CATALOGUE.length}
        </p>
        <h3 className="text-title font-semibold text-ink">{current.label}</h3>
        <p className="text-body text-ink-muted">{current.description}</p>
      </article>
    </PreviewRail>
  );
}
```

## API

### PreviewRail

A rail of thin ticks for jumping between sections. The ticks near the pointer stretch out, and a card previews the
section under the pointer or focus.

`PreviewRail(props: PreviewRailProps)`. Defaults: `showPreview = true`, `previewSide = "after"`, `highlightActive = true`, `orientation = "vertical"`, `itemSize = 28`, `"aria-label" = "Section navigation"`, `className = ""`.

```ts
export interface PreviewRailProps extends Omit<ComponentProps<"div">, "children" | "defaultValue"> {
  /** The ticks, in order. */
  items: PreviewRailItem[];
  /** The selected item's id, when you control it, e.g. the section in view. */
  value?: string;
  /** The selected item at first when uncontrolled. Default: the first item. */
  defaultValue?: string;
  /** Called with the id when a tick is picked. */
  onValueChange?: (id: string) => void;
  /** Called with the item when its tick is clicked or tapped, e.g. to scroll to it. */
  onItemSelect?: (item: PreviewRailItem) => void;
  /** Content for the card. Default: the label and description. */
  renderPreview?: (item: PreviewRailItem) => ReactNode;
  /** Shows a card beside the tick under the pointer or focus. Default true. */
  showPreview?: boolean;
  /** Which side of a vertical rail the card sits on. Default "after". */
  previewSide?: "before" | "after";
  /** Keeps the selected tick long while nothing is hovered or focused. Default true. */
  highlightActive?: boolean;
  /** Lays the ticks out in a column or a row. Default "vertical". */
  orientation?: "vertical" | "horizontal";
  /** Length of each tick's slot along the rail, in px. Default 28; keep it at 28 or more so each stays easy to hit. */
  itemSize?: number;
  /** Names the navigation. Default "Section navigation". */
  "aria-label"?: string;
  /** Content beside the rail, e.g. the page the ticks point into. */
  children?: ReactNode;
}
```

### Types

```ts
export interface PreviewRailItem {
  /** Unique key, used as the value, e.g. "pricing". */
  id: string;
  /** The tick's name and the card's title, e.g. "Pricing". */
  label: string;
  /** Muted text under the title in the card, e.g. "Plans for teams of every size". */
  description?: ReactNode;
  /** Makes the tick a link, e.g. "#pricing". On touch, the first tap shows the card and the second follows it. */
  href?: string;
  /** Link target, e.g. "_blank". */
  target?: "_blank" | "_self" | "_parent" | "_top";
  /** Link rel. Default "noreferrer noopener" with a "_blank" target. */
  rel?: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/navigation/preview-rail. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/navigation/preview-rail.tsx`.
