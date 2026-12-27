# Command palette

Liquid Glass theme · Overlays · component · ported from Arc (MIT)

A searchable list of commands that opens with ⌘K, with groups, shortcuts, recent picks and nested pages.

```tsx
import { CommandPalette } from "@kilnui/react/glass";
```

Search words: cmdk, command menu, spotlight, quick open, kbar, cmd k, omnibar.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Button, CommandPalette, type CommandPaletteItem } from "@kilnui/react/glass";
import { useState } from "react";
import {
  Archive,
  Copy,
  Keyboard,
  LayoutDashboard,
  LifeBuoy,
  Monitor,
  Moon,
  Palette,
  Plus,
  Search,
  Settings,
  Sun,
  UserPlus,
} from "lucide-react";

/* Command palette: ⌘K (or Ctrl K) anywhere on the page, or the button. "Change theme" opens a page of its own. */
const COMMANDS: CommandPaletteItem[] = [
  { id: "new-project", label: "New project", group: "Projects", icon: <Plus />, shortcut: ["⌘", "N"], keywords: ["create", "add"] },
  { id: "duplicate", label: "Duplicate project", description: "Copies settings and members", group: "Projects", icon: <Copy />, shortcut: ["⌘", "D"], keywords: ["copy", "clone"] },
  { id: "archive", label: "Archive project", description: "Owners only", group: "Projects", icon: <Archive />, disabled: true },
  { id: "dashboard", label: "Go to dashboard", group: "Navigation", icon: <LayoutDashboard />, shortcut: ["G", "D"], keywords: ["home"] },
  { id: "settings", label: "Open settings", group: "Navigation", icon: <Settings />, shortcut: ["⌘", ","], keywords: ["preferences"] },
  { id: "invite", label: "Invite people", group: "Navigation", icon: <UserPlus />, keywords: ["team", "members"] },
  {
    id: "theme",
    label: "Change theme",
    group: "Preferences",
    icon: <Palette />,
    keywords: ["dark mode", "appearance"],
    items: [
      { id: "theme-light", label: "Light", icon: <Sun /> },
      { id: "theme-dark", label: "Dark", icon: <Moon /> },
      { id: "theme-system", label: "Match system", icon: <Monitor /> },
    ],
  },
  { id: "shortcuts", label: "Keyboard shortcuts", group: "Help", icon: <Keyboard />, shortcut: ["?"] },
  { id: "support", label: "Contact support", group: "Help", icon: <LifeBuoy />, keywords: ["help", "chat"] },
];

export default function CommandPaletteDemo() {
  const [ran, setRan] = useState("");
  return (
    <div className="flex flex-col items-center gap-3">
      <CommandPalette
        items={COMMANDS}
        defaultRecent={["settings"]}
        onSelect={(item) => setRan(item.label)}
        trigger={
          <Button variant="secondary" leadingIcon={<Search />} shortcut={["⌘", "K"]}>
            Search commands
          </Button>
        }
      />
      <p aria-live="polite" className="text-label text-ink-muted">
        {ran ? `Ran “${ran}”` : "Nothing run yet"}
      </p>
    </div>
  );
}
```

## API

### CommandPalette

`CommandPalette(props: CommandPaletteProps)`. Defaults: `defaultOpen = false`, `shortcut = "k"`, `closeOnSelect = true`, `placeholder = "Search commands"`, `emptyMessage = "No results"`, `defaultRecent = []`, `recentLimit = 5`, `recentLabel = "Recent"`, `"aria-label" = "Command palette"`, `className = ""`.

```ts
export interface CommandPaletteProps {
  /** The commands, in the order they show while the search is empty. */
  items: CommandPaletteItem[];
  /** A button that opens it, e.g. `<Button shortcut={["⌘", "K"]}>Search</Button>`. */
  trigger?: ModalTrigger;
  /** Controlled open state. */
  open?: boolean;
  /** Open on first render, uncontrolled. */
  defaultOpen?: boolean;
  /** Called with true when the trigger or the shortcut opens it, and with false when it closes. */
  onOpenChange?: (open: boolean) => void;
  /** The letter that opens and closes it from anywhere with ⌘ or Ctrl, e.g. "k". False turns the shortcut off. */
  shortcut?: string | false;
  /** Runs after an item's own `onSelect`, with the item, e.g. to log usage. */
  onSelect?: (item: CommandPaletteItem) => void;
  /** Close once a command is chosen. Turn it off for a palette that runs several in a row. */
  closeOnSelect?: boolean;
  /** The search field's hint, which also names it, e.g. "Search commands". */
  placeholder?: string;
  /** Shown when nothing matches. */
  emptyMessage?: string;
  /** Recently chosen ids, newest first, listed under Recent while the search is empty. */
  recent?: string[];
  /** Recent ids to start with, uncontrolled. */
  defaultRecent?: string[];
  /** Called with the new list after a command is chosen. Store it to keep Recent across visits. */
  onRecentChange?: (recent: string[]) => void;
  /** How many commands Recent keeps. */
  recentLimit?: number;
  /** The Recent group's heading. */
  recentLabel?: string;
  /** Names the palette for screen readers. */
  "aria-label"?: string;
  /** The other words it writes itself, e.g. { close: "Fermer", results: (n) => `${n} résultats` }. */
  labels?: Partial<CommandPaletteLabels>;
  /** Classes for the panel. */
  className?: string;
}
```

### Types

```ts
export interface CommandPaletteItem {
  /** Unique across the palette, nested pages included. Recent stores it. */
  id: string;
  /** The command's title, which the search matches first, e.g. "Duplicate project". */
  label: string;
  /** A short line after the title, e.g. "Make a copy with its settings". Search matches it at word starts. */
  description?: string;
  /** The heading it is listed under, e.g. "Projects". Items without one go under "Commands". */
  group?: string;
  /** Other words that find it, e.g. ["copy", "clone"]. */
  keywords?: string[];
  /** A 16 px icon before the title, e.g. `<Copy />`. */
  icon?: ReactNode;
  /** The keys of its shortcut, e.g. ["⌘", "D"]. The palette only shows them; your app handles the keys. */
  shortcut?: string[];
  /** Listed but can't be chosen; the arrow keys skip it. */
  disabled?: boolean;
  /** Runs when it is chosen. */
  onSelect?: () => void;
  /** Choosing it opens a page of these commands instead, e.g. the themes under "Change theme". Backspace goes back. */
  items?: CommandPaletteItem[];
}

/** The words Command palette writes itself, besides `placeholder`, `emptyMessage` and `recentLabel`. */
export interface CommandPaletteLabels {
  /** Names the button that empties the search. */
  clear: string;
  /** Names the close button. */
  close: string;
  /** The heading for items without a group, and the list's name at the top level. */
  commands: string;
  /** The search field's hint inside a page of commands, e.g. (page) => `Search ${page}`. */
  searchIn: (page: string) => string;
  /** Read out as the matches change, e.g. (n) => `${n} results`. */
  results: (count: number) => string;
  /** The heading when nothing matches the search; `{message}` is `emptyMessage`: "{message} for “{query}”". */
  noMatchesFor: string;
  /** Under that heading: "Try a different word, or clear the search." */
  tryAgain: string;
  /** The close button's key hint, where there is a keyboard: "Esc". */
  escape: string;
  // The key hints along the bottom
  /** After the arrow keys: "to move". */
  hintMove: string;
  /** After Return: "to choose". */
  hintChoose: string;
  /** After Backspace, inside a page: "to go back". */
  hintBack: string;
  /** The Escape key: "esc". */
  hintEscape: string;
  /** After Escape: "to close". */
  hintClose: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/overlays/command-palette. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/overlays/command-palette.tsx`.
