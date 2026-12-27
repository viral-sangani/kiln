# JSON viewer

Liquid Glass theme · Data display · component · ported from Arc (MIT)

A collapsible tree of a JSON value with search, values coloured by type, long arrays folded into pages, and copy value or path.

```tsx
import { JsonViewer, jsonViewerPath, jsonViewerBranches } from "@kiln/ui/glass";
```

Search words: json tree, object inspector, api response viewer, react-json-view, json explorer, payload viewer.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { useState } from "react";
import { JsonViewer, type JsonViewerCopyDetail } from "@kiln/ui/glass";

// ─── JSON viewer: the seed library's record for one seed lot ───────────────────────────────────
const LOAN_EVENTS = ["reserved", "lent", "reminded", "returned"];

const LOT_RESPONSE = {
  id: "lot_SL0612",
  variety: "Cherokee Purple",
  crop: "tomato",
  open_pollinated: true,
  harvest_year: 2026,
  packets: 64,
  seeds_per_packet: 25,
  isolation_m: 40,
  quarantine: null,
  grower: { id: "mem_118", name: "Wren Adeyemi", email: "wren@seedlibrary.example", tags: ["seed saver", "tomato steward"] },
  germination_tests: [
    { date: "2026-12-10", sown: 50, sprouted: 46, days: 7, temperature_c: 24 },
    { date: "2025-12-02", sown: 50, sprouted: 44, days: 8, temperature_c: 23 },
    { date: "2024-11-28", sown: 25, sprouted: 23, days: 7, temperature_c: 24, note: "Small sample; low stock" },
  ],
  storage: {
    room: "Seed vault",
    drawer: "T-4",
    conditions: { temperature_c: 8, relative_humidity: 0.32 },
  },
  metadata: { source: "intake-form", "donated at": "Autumn seed swap" },
  // 72 loan events: more than one page, so the array ends in a "Show more" row.
  loans: Array.from({ length: 72 }, (_, i) => ({
    seq: i + 1,
    type: LOAN_EVENTS[i % LOAN_EVENTS.length],
    at: `2026-${String(2 + Math.floor(i / 9)).padStart(2, "0")}-${String(1 + ((i * 3) % 28)).padStart(2, "0")}T10:00:00Z`,
  })),
};

export default function JsonViewerDemo() {
  const [copied, setCopied] = useState<JsonViewerCopyDetail | null>(null);

  return (
    <div className="flex w-full flex-col gap-3">
      <JsonViewer
        data={LOT_RESPONSE}
        rootName="lot"
        label="Seed lot record"
        defaultExpanded={["lot", "lot.grower", "lot.germination_tests"]}
        maxHeight={360}
        onCopy={setCopied}
      />
      <p className="text-label leading-5 text-ink-muted">
        {copied ? `Copied the ${copied.kind} of ${copied.path}` : "Pick a row, then copy its value or path, or press ⌘C / Ctrl+C."}
      </p>
    </div>
  );
}
```

## API

### JsonViewer

`JsonViewer(props: JsonViewerProps)`. Defaults: `rootName = "root"`, `defaultExpandDepth = 1`, `searchable = true`, `defaultQuery = ""`, `pageSize = 50`, `copyable = true`, `showPath = true`, `maxHeight = 420`, `label = "JSON"`, `locale = "en-US"`, `className = ""`.

```ts
export interface JsonViewerProps extends Omit<ComponentProps<"div">, "children" | "onCopy" | "onSelect"> {
  /** Any parsed JSON value, e.g. the body of an API response. */
  data: unknown;
  /** The root's name in paths, as in `response.items[0].id`. */
  rootName?: string;
  /** Levels open at first when `defaultExpanded` is not set: 1 opens the root, 2 its children too. */
  defaultExpandDepth?: number;
  /** Paths of the open objects and arrays, e.g. `["root", "root.items"]`. */
  expanded?: string[];
  defaultExpanded?: string[];
  onExpandedChange?: (paths: string[]) => void;
  /** Shows the search field, which finds keys and values and opens the branches that hold them. */
  searchable?: boolean;
  query?: string;
  defaultQuery?: string;
  onQueryChange?: (query: string) => void;
  /** Children shown at a time in a long array or object; a "Show more" row reveals the next page. */
  pageSize?: number;
  /** Shows Copy value and Copy path for the current row, and turns on ⌘C / Ctrl+C (with Shift for the path). */
  copyable?: boolean;
  /** Called after a value or path is copied. */
  onCopy?: (detail: JsonViewerCopyDetail) => void;
  /** Called when another row becomes the current one. */
  onActiveChange?: (detail: JsonViewerActiveDetail) => void;
  /** Shows the current row's path, type and copy buttons under the tree. */
  showPath?: boolean;
  /** The tree's height before it scrolls (px or a CSS length). */
  maxHeight?: number | string;
  /** Names the tree for screen readers, e.g. "Order response". */
  label?: string;
  /** Formats counts, e.g. "de-DE". */
  locale?: string;
  /** Every word the viewer writes; `{count}`, `{path}`, `{name}` and the like are filled in. */
  labels?: Partial<typeof jsonViewerLabels>;
  className?: string;
}
```

### Also exported

```ts
/** The path to a child: `parent.key`, `parent[3]`, or `parent["odd key"]`. */
function jsonViewerPath(parent: string, key: string | number): string

/** The object and array paths down to `depth` levels: 1 is the root alone. */
function jsonViewerBranches(data: unknown, rootName: string, depth: number): string[]

/** The viewer's own words, in English. */
const jsonViewerLabels // 21 keys
```

### Types

```ts
export type JsonViewerValueType = "object" | "array" | "string" | "number" | "boolean" | "null" | "other";

/** What was copied, for `onCopy`. */
export interface JsonViewerCopyDetail {
  kind: "value" | "path";
  /** The row's path, e.g. `root.items[2].sku`. */
  path: string;
  /** The text that went to the clipboard. */
  text: string;
}

/** The current row, for `onActiveChange`. */
export interface JsonViewerActiveDetail {
  path: string;
  value: unknown;
  type: JsonViewerValueType;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/data-display/json-viewer. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/data-display/json-viewer.tsx`.
