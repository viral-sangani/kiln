# Morphing tabs

Liquid Glass theme · Navigation · component · ported from beUI (MIT)

Tabs that join their panel in one liquid shape, and can be dragged to reorder or closed like browser tabs.

```tsx
import { MorphingTabs, morphingTabsPath } from "@kiln/ui/glass";
```

Search words: browser tabs, closable tabs, reorderable tabs, draggable tabs, liquid tabs, document tabs.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { useState } from "react";
import { Button } from "@kiln/ui/glass";
import { MorphingTabs, type MorphingTabsItem } from "@kiln/ui/glass";
import { BarChart3, CreditCard, LayoutDashboard, Users } from "lucide-react";

/* Morphing tabs: tabs that join their panel in one liquid shape. Drag or Alt+Arrow to reorder, Delete to close. */
const WORKSPACE_TABS: MorphingTabsItem[] = [
  { id: "overview", label: "Overview", icon: <LayoutDashboard />, content: <TabBody title="Overview" text="Revenue is up 12% on last month, led by annual plans." /> },
  { id: "reports", label: "Reports", icon: <BarChart3 />, content: <TabBody title="Reports" text="Four scheduled reports go out every Monday at 8:00." /> },
  { id: "team", label: "Team", icon: <Users />, content: <TabBody title="Team" text="Nine members, two invitations waiting for an answer." /> },
  { id: "billing", label: "Billing", icon: <CreditCard />, content: <TabBody title="Billing" text="The next invoice, for $480, is due on January 3." /> },
];

function TabBody({ title, text }: { title: string; text: string }) {
  return (
    <div className="p-5">
      <p className="text-title-sm font-semibold text-ink">{title}</p>
      <p className="mt-1 text-body text-ink-muted">{text}</p>
    </div>
  );
}

export default function MorphingTabsDemo() {
  const [tabs, setTabs] = useState(WORKSPACE_TABS);
  return (
    <div className="flex w-full max-w-2xl flex-col gap-3">
      <MorphingTabs aria-label="Workspace" items={tabs} onClose={(id) => setTabs((list) => list.filter((tab) => tab.id !== id))} />
      {tabs.length < WORKSPACE_TABS.length && (
        <Button size="sm" variant="ghost" className="self-start" onClick={() => setTabs(WORKSPACE_TABS)}>
          Reopen closed tabs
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
}
```

### Also exported

```ts
/** The surface: the panel's top edge rising into the active tab with soft fillets either side. */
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
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/navigation/morphing-tabs.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/navigation/morphing-tabs` in the playground.
