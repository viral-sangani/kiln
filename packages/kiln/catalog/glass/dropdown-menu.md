# Dropdown menu

Liquid Glass theme · Overlays · primitive · ported from Arc (MIT)

A menu of actions behind a button, with icons, shortcuts, checkbox and radio rows, submenus and a danger row.

```tsx
import { DropdownMenu } from "@kilnui/react/glass";
```

Search words: dropdown, menu button, actions menu, kebab menu, overflow menu, more menu, submenu, radix dropdown menu.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Button, DropdownMenu, IconButton, type DropdownMenuEntry } from "@kilnui/react/glass";
import { useState } from "react";
import { ArrowDownUp, Copy, FileText, Folder, Link2, Mail, MoreHorizontal, Pencil, Share2, Trash2 } from "lucide-react";

/* Dropdown menu: a file's actions behind a "⋯" button, and a View menu with checkbox and radio rows. */
const FOLDERS = ["Roadmaps", "Board updates", "Archive 2025"];

const FILE_ACTIONS: DropdownMenuEntry[] = [
  { id: "rename", label: "Rename", icon: <Pencil />, shortcut: ["⌘", "R"] },
  { id: "duplicate", label: "Duplicate", icon: <Copy />, shortcut: ["⌘", "D"] },
  {
    type: "sub",
    id: "move",
    label: "Move to",
    icon: <Folder />,
    items: FOLDERS.map((name) => ({ id: `move:${name}`, label: name })),
  },
  {
    type: "sub",
    id: "share",
    label: "Share",
    icon: <Share2 />,
    items: [
      { id: "copy-link", label: "Copy link", icon: <Link2 />, description: "Anyone in the workspace can view" },
      { id: "email", label: "Send by email", icon: <Mail /> },
    ],
  },
  { type: "separator" },
  { id: "delete", label: "Delete", icon: <Trash2 />, tone: "danger", description: "Moves it to the trash for 30 days" },
];

const SORTS = [
  { value: "name", label: "Name" },
  { value: "edited", label: "Last edited" },
  { value: "size", label: "Size" },
];

const FILES = [
  { name: "Q3 planning", edited: "2 hours ago", size: "48 KB" },
  { name: "Hiring plan", edited: "Yesterday", size: "112 KB" },
  { name: "Launch checklist", edited: "Mon", size: "16 KB" },
];

export default function DropdownMenuDemo() {
  const [sort, setSort] = useState("edited");
  const [showSizes, setShowSizes] = useState(true);
  const [pinned, setPinned] = useState(false);
  const [last, setLast] = useState("");
  const view: DropdownMenuEntry[] = [
    { type: "radio", id: "sort", label: "Sort by", value: sort, onValueChange: setSort, options: SORTS },
    { type: "separator" },
    { type: "checkbox", id: "sizes", label: "Show file sizes", checked: showSizes, onCheckedChange: setShowSizes },
    { type: "checkbox", id: "pinned", label: "Pinned first", checked: pinned, onCheckedChange: setPinned },
  ];
  return (
    <div className="flex w-full max-w-md flex-col gap-2">
      <div className="flex items-center justify-between">
        <p className="text-body font-medium text-ink">Documents</p>
        <DropdownMenu
          align="end"
          trigger={
            <Button size="sm" variant="secondary" leadingIcon={<ArrowDownUp />}>
              View
            </Button>
          }
          items={view}
        />
      </div>
      <ul className="flex flex-col rounded-panel bg-panel p-1 shadow-hairline">
        {FILES.map((file) => (
          <li key={file.name} className="flex items-center gap-3 rounded-control px-2.5 py-2">
            <FileText aria-hidden size={18} className="shrink-0 text-ink-muted" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-body text-ink">{file.name}</span>
              <span className="block text-label text-ink-muted">
                {file.edited}
                {showSizes && ` · ${file.size}`}
              </span>
            </span>
            <DropdownMenu
              align="end"
              trigger={
                <IconButton aria-label={`Actions for ${file.name}`} size="sm">
                  <MoreHorizontal />
                </IconButton>
              }
              items={FILE_ACTIONS}
              onAction={(id) => setLast(`${id.replace(/^move:/, "Move to ")} · ${file.name}`)}
            />
          </li>
        ))}
      </ul>
      <p className="text-label text-ink-muted" aria-live="polite">
        {last ? `Picked: ${last}` : `Sorted by ${SORTS.find((s) => s.value === sort)?.label.toLowerCase()}`}
      </p>
    </div>
  );
}
```

## API

### DropdownMenu

A menu of actions behind a button, following the WAI-ARIA menu button pattern: ↑ ↓ Home End and typeahead move
through the rows, Enter or Space picks, → and ← open and close submenus, Escape closes and returns focus, Tab
leaves. Rows can carry an icon, a description, a shortcut and a danger tone; checkbox rows, radio groups, labelled
groups, separators and submenus come from the same `items` list.

`DropdownMenu(props: DropdownMenuProps)`. Defaults: `side = "bottom"`, `align = "start"`, `defaultOpen = false`, `loop = true`, `disabled = false`, `className = ""`.

```ts
/** Other props, such as `style`, `id`, `data-*` and handlers, go on the menu panel while it is open. */
export interface DropdownMenuProps extends NativeDiv {
  /** The button that opens the menu, e.g. <Button variant="secondary">Options</Button>. It gets aria-haspopup,
   *  aria-expanded and data-state, opens on press, Enter, Space, ↓ (first row) or ↑ (last row), and gets focus back. */
  trigger?: ReactElement<HTMLAttributes<HTMLElement> & { ref?: Ref<HTMLElement> }>;
  /** Opens the menu at a point instead of under `trigger`, e.g. where a right-click landed. Pair it with `open`.
   *  Context menu is built on it. Name the menu with `aria-label`. */
  anchor?: DropdownMenuAnchor | null;
  /** The rows: actions, checkbox rows, radio groups, groups, separators and submenus. */
  items: DropdownMenuEntry[];
  /** Called with the id of the action row that was picked, after its own onSelect, e.g. (id) => run(id). */
  onAction?: (id: string) => void;
  /** Which side of the trigger it opens on. It flips when there is no room. */
  side?: DropdownMenuSide;
  /** Which edge of the trigger it lines up with. */
  align?: DropdownMenuAlign;
  /** Controlled open state. */
  open?: boolean;
  /** Starting open state when uncontrolled. */
  defaultOpen?: boolean;
  /** Called when it opens or closes, e.g. setOpen. */
  onOpenChange?: (open: boolean) => void;
  /** Arrow keys wrap from the last row to the first and back. */
  loop?: boolean;
  /** Menu width in px, e.g. 260. By default it fits its rows, from 208 px. */
  width?: number;
  /** The trigger stops opening the menu. Disable the trigger itself too. */
  disabled?: boolean;
  /** Names the menu, e.g. "File actions". By default the trigger names it. */
  "aria-label"?: string;
  /** The menu panel, while it is open. */
  ref?: Ref<HTMLDivElement>;
  /** Classes for the menu panel. */
  className?: string;
  /** The words it writes itself, to translate them, e.g. `{ menu: "Menü" }`. */
  labels?: Partial<DropdownMenuLabels>;
}
```

### Types

```ts
export type DropdownMenuSide = "top" | "right" | "bottom" | "left";

export type DropdownMenuAlign = "start" | "center" | "end";

export type DropdownMenuTone = "neutral" | "danger";

/** A row that does something, then closes the menu. */
export interface DropdownMenuAction extends DropdownMenuRowBase {
  type?: "item";
  /** "danger" turns the row red, for actions that delete or can't be undone. */
  tone?: DropdownMenuTone;
  /** Runs when the row is picked with a click, Enter or Space, e.g. () => duplicate(file). */
  onSelect?: () => void;
}

/** A row that turns something on or off. The menu stays open, so the check can be seen. */
export interface DropdownMenuCheckboxItem extends DropdownMenuRowBase {
  type: "checkbox";
  /** Controlled state, e.g. showGrid. */
  checked?: boolean;
  /** Starting state when uncontrolled. */
  defaultChecked?: boolean;
  /** Called with the new state, e.g. setShowGrid. */
  onCheckedChange?: (checked: boolean) => void;
}

/** One choice in a radio group. */
export interface DropdownMenuRadioOption {
  /** The value it sets, e.g. "newest". */
  value: string;
  /** The row's text, e.g. "Newest first". */
  label: string;
  /** A muted second line. */
  description?: string;
  /** A 16 px icon before the label. */
  icon?: ReactNode;
  /** Keys shown on the right, e.g. ["⌥", "1"]. */
  shortcut?: string[];
  /** Shown dimmed and skipped. */
  disabled?: boolean;
}

/** Rows of which exactly one is on, such as a sort order. The menu stays open after a pick. */
export interface DropdownMenuRadioGroup {
  type: "radio";
  /** Unique within the menu, e.g. "sort". */
  id: string;
  /** A heading above the rows that also names the group, e.g. "Sort by". */
  label?: string;
  /** The choices, in order. */
  options: DropdownMenuRadioOption[];
  /** Controlled value, e.g. sort. */
  value?: string;
  /** Starting value when uncontrolled, e.g. "newest". */
  defaultValue?: string;
  /** Called with the picked value, e.g. setSort. */
  onValueChange?: (value: string) => void;
}

/** A section of rows under an optional heading. */
export interface DropdownMenuGroup {
  type: "group";
  /** Unique within the menu, e.g. "share". */
  id: string;
  /** A small heading that also names the group, e.g. "Share". */
  label?: string;
  /** The rows in the section. */
  items: DropdownMenuEntry[];
}

/** A line between rows. */
export interface DropdownMenuSeparator {
  type: "separator";
  /** Only needed when two separators would otherwise share a key. */
  id?: string;
}

/** A row that opens a nested menu: hover it, click it, or press Enter, Space or →. ← or Escape goes back. */
export interface DropdownMenuSub extends Omit<DropdownMenuRowBase, "shortcut"> {
  type: "sub";
  /** The nested menu's rows. */
  items: DropdownMenuEntry[];
}

/** Anything a menu can hold. */
export type DropdownMenuEntry = DropdownMenuAction | DropdownMenuCheckboxItem | DropdownMenuRadioGroup | DropdownMenuGroup | DropdownMenuSeparator | DropdownMenuSub;

/** A point in the viewport to open at, instead of under a trigger. */
export interface DropdownMenuAnchor {
  /** Viewport x in px, e.g. event.clientX. */
  x: number;
  /** Viewport y in px, e.g. event.clientY. */
  y: number;
  /** A key opened it (Shift+F10, the Menu key): focus goes to the first row. A pointer leaves it on the menu. */
  keyboard?: boolean;
}

/** Every word Dropdown menu writes itself. */
export interface DropdownMenuLabels {
  /** Names a menu opened at an `anchor` with no `aria-label`: "Menu". */
  menu: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/overlays/dropdown-menu. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/overlays/dropdown-menu.tsx`.
