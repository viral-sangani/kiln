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

// ─── JSON viewer ────────────────────────────────────────────────────────────────────────────────
const ORDER_EVENTS = ["created", "paid", "packed", "shipped"];

const ORDER_RESPONSE = {
  id: "ord_7Hq2LmX9",
  status: "fulfilled",
  livemode: false,
  total: 18450,
  currency: "usd",
  discount: null,
  customer: { id: "cus_41Ka", name: "Nadia Haddad", email: "nadia@ferncrest.example", tags: ["wholesale", "net-30"] },
  items: [
    { sku: "MUG-12-OAT", name: "Stoneware mug, oat", quantity: 24, unit_price: 450 },
    { sku: "BWL-08-SLT", name: "Serving bowl, slate", quantity: 6, unit_price: 1280 },
    { sku: "PLT-10-CHK", name: "Dinner plate, chalk", quantity: 12, unit_price: 0, gift: true },
  ],
  shipping: {
    carrier: "Parcelwise",
    tracking: "PW 4410 2286 19",
    address: { line1: "18 Harbour Row", city: "Portsmouth", postal_code: "PO1 3AX", country: "GB" },
  },
  metadata: { source: "storefront", "campaign id": "winter-26" },
  // 64 events: more than one page, so the array ends in a "Show more" row.
  events: Array.from({ length: 64 }, (_, i) => ({
    seq: i + 1,
    type: ORDER_EVENTS[i % ORDER_EVENTS.length],
    at: `2026-12-09T${String(8 + Math.floor(i / 6)).padStart(2, "0")}:${String((i * 7) % 60).padStart(2, "0")}:00Z`,
  })),
};

export default function JsonViewerDemo() {
  const [copied, setCopied] = useState<JsonViewerCopyDetail | null>(null);

  return (
    <div className="flex w-full flex-col gap-3">
      <JsonViewer
        data={ORDER_RESPONSE}
        rootName="order"
        label="Order response"
        defaultExpanded={["order", "order.customer", "order.items"]}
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

`JsonViewer(props: JsonViewerProps)`. Defaults: `rootName = "root"`, `defaultExpandDepth = 1`, `searchable = true`, `defaultQuery = ""`, `pageSize = 50`, `copyable = true`, `showPath = true`, `maxHeight = 420`, `label = "JSON"`, `className = ""`.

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
  className?: string;
}
```

### Also exported

```ts
/** The path to a child: `parent.key`, `parent[3]`, or `parent["odd key"]`. */
function jsonViewerPath(parent: string, key: string | number): string

/** The object and array paths down to `depth` levels: 1 is the root alone. */
function jsonViewerBranches(data: unknown, rootName: string, depth: number): string[]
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

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/data-display/json-viewer.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/data-display/json-viewer` in the playground.
