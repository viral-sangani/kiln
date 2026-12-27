# Morphing tabs

Liquid Glass theme · Navigation · component · ported from beUI (MIT)

Tabs that join their panel in one liquid shape, and can be dragged to reorder or closed like browser tabs.

```tsx
import { MorphingTabs } from "@kilnui/react/glass";
```

Search words: browser tabs, closable tabs, reorderable tabs, draggable tabs, liquid tabs, document tabs.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { useState } from "react";
import { Button, MorphingTabs, type MorphingTabsItem } from "@kilnui/react/glass";
import { BookImage, FileText, Image, Mail } from "lucide-react";

/* Morphing tabs: the records a cataloguer has open, as document tabs joined to their panel. Drag or Alt+arrow to
   reorder, Delete or the × to close one. */
const RECORDS: MorphingTabsItem[] = [
  {
    id: "1912-041",
    label: "Plate 1912-041",
    icon: <Image />,
    content: <Record kind="Glass negative" title="Harbour at dawn, the herring fleet in" line="Edith Marsh, 1912 · whole plate · on view in Room 3" />,
  },
  {
    id: "album-7",
    label: "Album 7",
    icon: <BookImage />,
    content: <Record kind="Album" title="The Lindqvist family, Stockholm and the coast" line="64 leaves, 212 prints · 1921–1934 · 18 captions missing" />,
  },
  {
    id: "letter",
    label: "Letter, 1974",
    icon: <Mail />,
    content: <Record kind="Correspondence" title="The Marsh family offers the negatives" line="Two pages, handwritten · links to 1,140 plates in the gift" />,
  },
  {
    id: "loan",
    label: "Loan agreement",
    icon: <FileText />,
    content: <Record kind="Loan" title="Harbour Lives, Maritime Museum" line="22 prints out until 14 March · insured value £48,000" />,
  },
];

function Record({ kind, title, line }: { kind: string; title: string; line: string }) {
  return (
    <div className="p-5">
      <p className="text-caption font-medium text-ink-muted">{kind}</p>
      <p className="mt-0.5 text-title-sm font-semibold text-ink">{title}</p>
      <p className="mt-1 text-body text-ink-muted">{line}</p>
    </div>
  );
}

export default function MorphingTabsDemo() {
  const [tabs, setTabs] = useState(RECORDS);
  return (
    <div className="flex w-full max-w-2xl flex-col gap-3">
      <MorphingTabs aria-label="Open records" items={tabs} onClose={(id) => setTabs((list) => list.filter((tab) => tab.id !== id))} />
      {tabs.length < RECORDS.length && (
        <Button size="sm" variant="ghost" className="self-start" onClick={() => setTabs(RECORDS)}>
          Reopen closed records
        </Button>
      )}
    </div>
  );
}
```

## API

### MorphingTabs

Tabs whose open tab rises out of the panel as one liquid shape that flows to the next tab, like a browser's tab
strip. Tabs can be dragged (or moved with Alt+arrows) into a new order and closed.

`MorphingTabs(props: MorphingTabsProps)`. Defaults: `reorderable = true`, `"aria-label" = "Tabs"`, `className = ""`.

```ts
export interface MorphingTabsProps extends NativeDiv {
  /** The tabs, each with an id, a label and a panel. */
  items: MorphingTabsItem[];
  /** The open tab's id, when you control it. */
  value?: string | null;
  /** The tab open at first when uncontrolled. Defaults to the first enabled tab. */
  defaultValue?: string | null;
  /** Called with a tab's id when it opens. */
  onValueChange?: (value: string | null) => void;
  /** The tabs' order by id, when you control it, e.g. ["overview", "activity", "files"]. */
  order?: string[];
  /** The order at first when uncontrolled. Defaults to the order of `items`. */
  defaultOrder?: string[];
  /** Called with the new order once a drag, or Alt+← / Alt+→, moves a tab. */
  onOrderChange?: (order: string[]) => void;
  /** Shows a close button on every tab and lets Delete close the focused one. Remove the item here. */
  onClose?: (id: string) => void;
  /** Lets tabs be dragged into a new order. On by default. */
  reorderable?: boolean;
  /** Names the tab list, e.g. "Project views". */
  "aria-label"?: string;
  /** The words it writes itself, e.g. { close: (label) => `Fermer ${label}` }. */
  labels?: Partial<MorphingTabsLabels>;
}
```

### Also exported

```ts
/** The surface's outline: the panel's top edge rising into the active tab with soft fillets either side. */
function morphingTabsPath(tabLeft: number, { width, tab, tabRadius, panelRadius }: Geometry): string
```

### Types

```ts
export interface MorphingTabsItem {
  /** Unique key, used in `value` and `order`, e.g. "overview". */
  id: string;
  /** The tab's text, also used to name its close button, e.g. "Overview". */
  label: string;
  /** A 16 px glyph before the label, e.g. `<LayoutGrid />`. */
  icon?: ReactNode;
  /** The panel shown under the tabs while this tab is open. */
  content: ReactNode;
  /** Greys the tab out: it cannot be opened or moved. */
  disabled?: boolean;
}

/** The words Morphing tabs writes itself. */
export interface MorphingTabsLabels {
  /** The hint on a tab's close button, e.g. (label) => `Close ${label}`. */
  close: (label: string) => string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/navigation/morphing-tabs. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/navigation/morphing-tabs.tsx`.
