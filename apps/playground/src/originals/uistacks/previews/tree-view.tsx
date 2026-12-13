/* The same scene as Kiln's tree-view demo, built from the UI Stacks original. */
import { TreeView, type TreeNode } from "../components/navigation/tree-view";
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
      <p aria-live="polite" className="flex min-w-0 items-center gap-1.5 border-t border-border pt-3 text-[13px] text-fg-muted">
        <span className="min-w-0 truncate font-medium text-fg">{selected ?? "Nothing selected"}</span>
        {node && <span className="shrink-0">· {status}</span>}
      </p>
    </div>
  );
}
