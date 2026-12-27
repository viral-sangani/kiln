# AI sidebar

Liquid Glass theme · AI agents · component · ported from beUI (MIT)

A tree of an agent's projects, folders, files and bookmarks that you can drag into place, move with the keyboard, rename in place and act on from a row menu.

```tsx
import { AiSidebar } from "@kilnui/react/glass";
```

Search words: file tree, resource tree, drag and drop tree, project explorer, chat history sidebar, folders, sortable tree, workspace files.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { AiSidebar, type AiSidebarItem } from "@kilnui/react/glass";
import { Trash2 } from "lucide-react";
import { useState } from "react";

const AI_TREE: AiSidebarItem[] = [
  {
    id: "proj-catalogue",
    label: "shelfmark/catalogue",
    kind: "project",
    children: [
      { id: "chat-holds", label: "Holds skipped across branches", kind: "file" },
      { id: "chat-marc", label: "Import MARC records from the state union catalogue", kind: "file" },
      { id: "bm-issue", label: "Issue #1184", kind: "bookmark" },
    ],
  },
  {
    id: "folder-notes",
    label: "Notes",
    kind: "folder",
    children: [
      { id: "doc-loan-rules", label: "Loan rules from January", kind: "file" },
      { id: "doc-branch-codes", label: "Branch codes", kind: "file" },
    ],
  },
  { id: "folder-archive", label: "Archive", kind: "folder", children: [], disabled: true },
  { id: "doc-scratch", label: "Scratchpad", kind: "file" },
];

function withoutItem(items: AiSidebarItem[], id: string): AiSidebarItem[] {
  return items.filter((item) => item.id !== id).map((item) => (item.children ? { ...item, children: withoutItem(item.children, id) } : item));
}

export default function AiSidebarDemo() {
  const [items, setItems] = useState(AI_TREE);
  const [active, setActive] = useState("chat-holds");
  return (
    <div className="flex w-full max-w-72 flex-col gap-2 rounded-panel bg-panel p-2 shadow-resting">
      <p className="px-2.5 pt-1 text-caption font-medium text-ink-muted">Workspace</p>
      <AiSidebar
        items={items}
        onItemsChange={setItems}
        activeId={active}
        onActiveChange={setActive}
        defaultExpandedIds={["proj-catalogue"]}
        onMove={() => new Promise((resolve) => setTimeout(resolve, 300))}
        menuItems={(item, entries) => [...entries, { type: "separator", id: "delete-sep" }, { id: "delete", label: "Delete", icon: <Trash2 />, tone: "danger", onSelect: () => setItems((now) => withoutItem(now, item.id)) }]}
      />
    </div>
  );
}
```

## API

### AiSidebar

A tree of an agent's folders, projects, files and bookmarks for a sidebar. Rows can be dragged into place or moved
with the keyboard and the row menu, renamed in place, and every move shows at once, rolling back if `onMove` fails.

`AiSidebar(props: AiSidebarProps)`. Defaults: `defaultItems = []`, `defaultActiveId = null`, `defaultExpandedIds = []`, `className = ""`.

```ts
export interface AiSidebarProps extends Omit<ComponentProps<"div">, "children" | "role" | "onDrop" | "onDragOver" | "defaultValue"> {
  /** The tree, when you control it, e.g. resources from your store. */
  items?: AiSidebarItem[];
  /** The starting tree, uncontrolled. */
  defaultItems?: AiSidebarItem[];
  /** Called with the new tree after a move, a rename or a rollback, e.g. to save it. */
  onItemsChange?: (items: AiSidebarItem[]) => void;
  /** Called after a move shows; reject the promise to roll it back, e.g. `(move) => api.move(move)`. */
  onMove?: (move: AiSidebarMove) => void | Promise<void>;
  /** Called with the error and the move when `onMove` rejects, e.g. to show a toast. */
  onMoveError?: (error: unknown, move: AiSidebarMove) => void;
  /** Called with the item and its trimmed new name; reject the promise to roll it back. */
  onRename?: (item: AiSidebarItem, label: string) => void | Promise<void>;
  /** The chosen row's id, when you control it, e.g. the open document. */
  activeId?: string | null;
  /** The chosen row's id at first, uncontrolled (default none). */
  defaultActiveId?: string | null;
  /** Called with a file or bookmark's id when it is chosen. */
  onActiveChange?: (id: string) => void;
  /** Ids of the open folders and projects, when you control them. */
  expandedIds?: string[];
  /** Ids of the folders and projects open at first, uncontrolled, e.g. ["proj-launch"]. */
  defaultExpandedIds?: string[];
  /** Called with the open ids when a folder opens or closes. */
  onExpandedChange?: (ids: string[]) => void;
  /** Your own 16 px icon for a row in place of the kind's, e.g. a coloured dot for projects. */
  renderIcon?: (item: AiSidebarItem, open: boolean) => ReactNode;
  /** The row menu's rows: gets the item and the built-in rows (rename and the moves), returns the menu, e.g. with a
   *  Delete row added. */
  menuItems?: (item: AiSidebarItem, entries: DropdownMenuEntry[]) => DropdownMenuEntry[];
  /** Names the tree (default "Resources"). */
  label?: string;
  /** Replace any built-in string, e.g. for another language. */
  labels?: Partial<AiSidebarLabels>;
}
```

### Also exported

```ts
/** Every string the sidebar shows or announces. `{item}` and `{target}` are filled in. */
const aiSidebarLabels // 18 keys
```

### Types

```ts
export type AiSidebarItemKind = "folder" | "project" | "file" | "bookmark";

export interface AiSidebarItem {
  /** Unique key for the row, used for selection, opening and moves, e.g. "doc-roadmap". */
  id: string;
  /** The name in the row, edited by rename, e.g. "Q3 roadmap". */
  label: string;
  /** Picks the icon. Folders and projects hold other rows; files and bookmarks are chosen. */
  kind: AiSidebarItemKind;
  /** Rows inside a folder or project. */
  children?: AiSidebarItem[];
  /** Dims the row; it cannot be chosen, renamed, dragged or dropped into. */
  disabled?: boolean;
}

export type AiSidebarDropPosition = TreeDropPosition;

/** A move: the row `itemId` lands before, inside or after `targetId` (null: the end of the top level). */
export type AiSidebarMove = TreeMove;

export type AiSidebarLabels = typeof aiSidebarLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/ai-agents/ai-sidebar. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/ai-agents/ai-sidebar.tsx`.
