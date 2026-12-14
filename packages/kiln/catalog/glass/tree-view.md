# Tree view

Liquid Glass theme · Navigation · component · ported from UI Stacks (MIT)

Nested folders and files that open, close and select by pointer or keyboard, with status badges.

```tsx
import { TreeView } from "@kiln/ui/glass";
```

Search words: tree, file tree, folders, hierarchy, nested list, file explorer.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { TreeView, type TreeNode } from "@kiln/ui/glass";
import { useState } from "react";

/* Tree view: the changed files of a branch, with status badges; the row you pick shows below. */
const REPO: TreeNode[] = [
  {
    id: "src",
    label: "src",
    children: [
      {
        id: "src/components",
        label: "components",
        children: [
          { id: "src/components/invoice-table.tsx", label: "invoice-table.tsx", badge: "M", badgeLabel: "Modified", badgeTone: "warning" },
          { id: "src/components/payment-form.tsx", label: "payment-form.tsx", badge: "A", badgeLabel: "Added", badgeTone: "success" },
          { id: "src/components/receipt.tsx", label: "receipt.tsx" },
        ],
      },
      {
        id: "src/lib",
        label: "lib",
        children: [
          { id: "src/lib/currency.ts", label: "currency.ts" },
          { id: "src/lib/legacy-tax.ts", label: "legacy-tax.ts", badge: "D", badgeLabel: "Deleted", badgeTone: "danger" },
        ],
      },
      { id: "src/app.tsx", label: "app.tsx", badge: "M", badgeLabel: "Modified", badgeTone: "warning" },
    ],
  },
  { id: "public", label: "public", children: [{ id: "public/favicon.svg", label: "favicon.svg" }] },
  { id: "package.json", label: "package.json", badge: "M", badgeLabel: "Modified", badgeTone: "warning" },
  { id: "README.md", label: "README.md" },
];

const flatten = (nodes: TreeNode[]): TreeNode[] => nodes.flatMap((n) => [n, ...flatten(n.children ?? [])]);

const REPO_NODES = new Map(flatten(REPO).map((n) => [n.id, n]));

export default function TreeViewDemo() {
  const [selected, setSelected] = useState<string | null>("src/components/invoice-table.tsx");
  const node = selected ? REPO_NODES.get(selected) : undefined;
  const status = node?.children ? "Folder" : (node?.badgeLabel ?? "Unchanged");
  return (
    <div className="flex w-full max-w-xs flex-col gap-3">
      <TreeView items={REPO} value={selected} onValueChange={(id) => setSelected(id)} defaultExpanded={["src", "src/components"]} aria-label="Changed files" />
      <p aria-live="polite" className="flex min-w-0 items-center gap-1.5 border-t border-line pt-3 text-label text-ink-muted">
        <span className="min-w-0 truncate font-medium text-ink">{selected ?? "Nothing selected"}</span>
        {node && <span className="shrink-0">· {status}</span>}
      </p>
    </div>
  );
}
```

## API

### TreeView

`TreeView(props: TreeViewProps)`. Defaults: `defaultValue = null`, `defaultExpanded = []`, `icons = true`, `guides = true`, `indent = 20`, `className = ""`.

```ts
export interface TreeViewProps {
  items: TreeNode[];
  /** Id of the selected row; it sits on the selected pill. */
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (id: string, node: TreeNode) => void;
  /** Ids of the open folders. */
  expanded?: string[];
  defaultExpanded?: string[];
  onExpandedChange?: (ids: string[]) => void;
  /** Folder and file icons on rows without their own. */
  icons?: boolean;
  /** 1 px lines under each open folder. */
  guides?: boolean;
  /** Px each level steps in. */
  indent?: number;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  className?: string;
}
```

### Types

```ts
export type TreeBadgeTone = "neutral" | "select" | "success" | "warning" | "danger";

export interface TreeNode {
  id: string;
  label: string;
  /** Replaces the folder or file icon (20 px). */
  icon?: ReactNode;
  /** A small pill on the right, e.g. "M" or "+2". */
  badge?: string;
  /** What the badge means, read by screen readers instead of the bare text, e.g. "Modified" for "M". */
  badgeLabel?: string;
  badgeTone?: TreeBadgeTone;
  /** Any array, even an empty one, makes the row a folder that opens and closes. */
  children?: TreeNode[];
  /** Can be reached with the keyboard, but not selected. */
  disabled?: boolean;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/navigation/tree-view.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/navigation/tree-view` in the playground.
