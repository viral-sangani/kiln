# Resizable panels

Liquid Glass theme · Navigation · primitive · ported from Arc (MIT)

Side-by-side panes with draggable, keyboard-operable dividers, minimum widths and panes that snap closed.

```tsx
import { ResizablePanel, ResizablePanels } from "@kilnui/react/glass";
```

Search words: split pane, resizable, splitter, panel group, divider, react-resizable-panels, sidebar resize.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { ResizablePanel, ResizablePanels } from "@kilnui/react/glass";
import { Archive, Inbox, Send } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/* Resizable panels: a mail layout with folders, a list and a reading pane that can collapse. */
const FOLDERS = [
  { name: "Inbox", icon: <Inbox />, count: 12 },
  { name: "Sent", icon: <Send /> },
  { name: "Archive", icon: <Archive /> },
];

const MESSAGES = [
  { from: "Maya Okafor", subject: "Venue shortlist for the offsite", time: "9:41" },
  { from: "Build bot", subject: "Nightly build passed on main", time: "8:02" },
  { from: "Jonas Pereira", subject: "Notes from the pricing review", time: "Yesterday" },
];

export default function ResizablePanelsDemo() {
  const frame = useRef<HTMLDivElement>(null);
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    if (!frame.current || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setCompact(entry.contentRect.width < 565);
    });
    observer.observe(frame.current);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={frame} className="h-72 w-full overflow-hidden rounded-panel bg-panel shadow-resting">
      <ResizablePanels key={compact ? "compact" : "full"} label="Mail layout">
        <ResizablePanel id="folders" label="Folders" defaultSize={22} minSize={compact ? 48 : 140} collapsible className="@container/folders bg-inset">
          <ul className="flex flex-col gap-0.5 p-2">
            {FOLDERS.map((f) => (
              <li key={f.name} className="flex items-center justify-center gap-2 rounded-control px-2 py-2 text-body text-ink [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-ink-muted">
                {f.icon}
                <span className="flex-1 @max-[128px]/folders:sr-only">{f.name}</span>
                {f.count ? <span className="text-label tabular-nums text-ink-muted @max-[128px]/folders:sr-only">{f.count}</span> : null}
              </li>
            ))}
          </ul>
        </ResizablePanel>
        <ResizablePanel id="list" label="Messages" defaultSize={compact ? 78 : 38} minSize={200}>
          <ul className="flex flex-col divide-y divide-line-soft overflow-y-auto">
            {MESSAGES.map((m) => (
              <li key={m.subject} className="flex flex-col gap-0.5 px-3 py-2.5">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-body font-medium text-ink">{m.from}</span>
                  <span className="shrink-0 text-caption text-ink-muted">{m.time}</span>
                </span>
                <span className="text-label leading-5 text-ink-muted">{m.subject}</span>
              </li>
            ))}
          </ul>
        </ResizablePanel>
        {!compact && (
          <ResizablePanel id="reader" label="Reading pane" defaultSize={40} minSize={220} collapsible>
            <article className="flex flex-col gap-2 overflow-y-auto p-4">
              <h3 className="text-title-sm font-medium text-ink">Venue shortlist for the offsite</h3>
              <p className="text-body leading-5 text-ink-muted">
                Three places can take all of us in March. The lake house has the best rooms; the city loft is easiest to reach.
              </p>
            </article>
          </ResizablePanel>
        )}
      </ResizablePanels>
    </div>
  );
}
```

## API

### ResizablePanel

Carries a pane's configuration into ResizablePanels. Rendered on its own it shows its children unchanged.

`ResizablePanel(props: ResizablePanelProps)`.

```ts
/** One pane of a ResizablePanels group. It only carries configuration; the group renders it. */
export interface ResizablePanelProps {
  /** A key for the pane, stable for the group's life, e.g. "folders". The group scopes it into a unique DOM id. */
  id: string;
  /** Names the pane for its divider, e.g. "Folders". */
  label: string;
  /** Starting share of the group, e.g. 25. Shares are relative, so they need not add up to 100. */
  defaultSize: number;
  /** Width in px where the pane starts to resist, e.g. 160. Its content never reflows below it; it clips and fades instead. Default 80. */
  minSize?: number;
  /** Width in px the pane never grows past, e.g. 420. */
  maxSize?: number;
  /** Dragging well past the minimum, or flicking toward the edge, snaps the pane closed. Its divider then shows a restore tab. */
  collapsible?: boolean;
  /** Starts closed (with `collapsible`), e.g. a details pane that opens on demand. */
  defaultCollapsed?: boolean;
  /** Classes for the pane, e.g. "bg-inset". */
  className?: string;
  /** The pane's content. It fills the pane's height; make it scroll with your own `overflow-auto`. */
  children?: ReactNode;
}
```

### ResizablePanels

A horizontal split view whose panes people resize by dragging the dividers between them, the way a mail client or a
code editor works. Dividers follow the pointer 1:1, resist past a pane's limits, and snap collapsible panes closed.
Each divider is a focusable separator: arrows resize (Shift for bigger steps), Home and End jump to the limits, Enter
hides or restores a collapsible pane, Escape during a drag puts it back, and a double-click resets the layout.

`ResizablePanels(props: ResizablePanelsProps)`. Defaults: `className = ""`, `locale = "en-US"`.

```ts
export interface ResizablePanelsProps {
  /** Names the group for assistive technology, e.g. "Mail layout". */
  label?: string;
  /** ResizablePanel elements, in order. The set of panes should stay the same for the life of the group. */
  children: ReactNode;
  /** Called with each pane's share in percent after a resize settles, e.g. to save the layout. */
  onLayoutChange?: (sizes: number[]) => void;
  /** Classes for the group, e.g. a height: the group needs a definite height. */
  className?: string;
  /** The locale the dividers' percents are read in, e.g. "de-DE". Default "en-US", so a page built on a server matches. */
  locale?: string;
  /** The words it writes itself, to translate them, e.g. `{ hidden: "{panel} ausgeblendet, Enter zeigt es" }`. */
  labels?: Partial<ResizablePanelsLabels>;
}
```

### Types

```ts
/** Every word Resizable panels writes itself. */
export interface ResizablePanelsLabels {
  /** A divider's value while a pane beside it is hidden; `{panel}` is that pane's label: "{panel} hidden, press Enter to show". */
  hidden: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/navigation/resizable-panels. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/navigation/resizable-panels.tsx`.
