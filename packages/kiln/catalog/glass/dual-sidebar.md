# Dual sidebar

Liquid Glass theme · Blocks · block · ported from Panelo UI (MIT)

An icon rail of spaces beside a resizable panel of pages, a More menu and collections, which hides with [ and floats over the page on a narrow screen.

```tsx
import { DualSidebar } from "@kilnui/react/glass/blocks";
```

Search words: sidebar, dual sidebar, icon rail, navigation rail, collections sidebar, library sidebar, resizable sidebar, side panel.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Avatar, IconButton } from "@kilnui/react/glass";
import {
  DualSidebar,
  type DualSidebarRailItem,
  type DualSidebarSection,
} from "@kilnui/react/glass/blocks";
import {
  Archive,
  BookOpen,
  Bookmark,
  CalendarDays,
  FileText,
  House,
  Image,
  Inbox,
  Layers,
  Link2,
  Pin,
  Plus,
  Search,
  Settings,
  Trash2,
  Upload,
} from "lucide-react";
import { useState } from "react";

const RESOURCE_RAIL: DualSidebarRailItem[][] = [
  [
    { id: "home", label: "Home", icon: <House /> },
    { id: "inbox", label: "Inbox", icon: <Inbox />, dot: true },
    { id: "resources", label: "Resources", icon: <Layers /> },
    { id: "calendar", label: "Calendar", icon: <CalendarDays /> },
  ],
  [{ id: "new", label: "New", icon: <Plus />, action: true }],
];

const RESOURCE_SECTIONS: DualSidebarSection[] = [
  {
    id: "collections",
    label: "Collections",
    addLabel: "New collection",
    items: [
      { id: "col-reading", label: "Reading list", emoji: "📚", count: 18 },
      { id: "col-moodboard", label: "Moodboard", emoji: "🎨", count: 42 },
      { id: "col-recipes", label: "Weeknight recipes", emoji: "🥘", count: 9 },
    ],
  },
  {
    id: "shared",
    label: "Shared with me",
    items: [
      { id: "sh-handbook", label: "Team handbook", icon: <BookOpen /> },
      { id: "sh-roadmap", label: "Q3 roadmap", icon: <FileText /> },
    ],
  },
];

export default function DualSidebarDemo() {
  const [sections, setSections] = useState(RESOURCE_SECTIONS);
  const [active, setActive] = useState("everything");
  return (
    <div className="flex h-[560px] gap-3 rounded-nested bg-page p-2 ring-1 ring-line-soft">
      <DualSidebar
        headingLevel={3}
        rail={RESOURCE_RAIL}
        railFooter={[{ id: "settings", label: "Settings", icon: <Settings /> }]}
        defaultSpace="resources"
        brand={<span aria-hidden className="size-3.5 rounded-full border-[2.5px] border-ink" />}
        account={<Avatar name="Tomás Ibarra" size="sm" />}
        action={
          <IconButton aria-label="Search resources" size="xs" variant="ghost">
            <Search />
          </IconButton>
        }
        nav={[
          { id: "everything", label: "Everything", icon: <Layers />, count: 214 },
          { id: "pinned", label: "Pinned", icon: <Pin />, count: 6 },
          { id: "bookmarks", label: "Bookmarks", icon: <Bookmark /> },
        ]}
        more={[
          [
            { id: "images", label: "Images", icon: <Image /> },
            { id: "links", label: "Links", icon: <Link2 /> },
          ],
          [
            { id: "archive", label: "Archive", icon: <Archive /> },
            { id: "trash", label: "Trash", icon: <Trash2 /> },
          ],
        ]}
        sections={sections}
        onSectionAdd={(sectionId) =>
          setSections((list) =>
            list.map((section) => (section.id === sectionId ? { ...section, items: [...section.items, { id: `${sectionId}-${section.items.length + 1}`, label: `Untitled ${section.items.length + 1}`, emoji: "📁" }] } : section)),
          )
        }
        footer={{ id: "import", label: "Import", icon: <Upload /> }}
        active={active}
        onActiveChange={setActive}
        resizable
        shortcut="["
      />
      <div className="flex min-w-0 flex-1 flex-col gap-3 rounded-panel bg-panel p-5 shadow-resting">
        <p className="text-body font-medium text-ink">Showing: {active}</p>
        <div className="grid flex-1 grid-cols-2 gap-3 md:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="rounded-nested bg-inset" />
          ))}
        </div>
      </div>
    </div>
  );
}
```

## API

### DualSidebar

An icon rail for the app's spaces beside a panel for the current one: a title, its pages (with a "More" menu for
the rest), scrolling sections of entries and a footer action. The panel hides and comes back from the rail, resizes
from its edge, and floats over the page on a narrow screen.

`DualSidebar(props: DualSidebarProps)`. Defaults: `title = "Resources"`, `headingLevel = 2`, `railFooter = []`, `railLabel = "Spaces"`, `nav = []`, `more = []`, `moreLabel = "More"`, `sections = []`, `defaultPanel = "open"`, `defaultWidth = 260`, `resizable = false`, `minWidth = 220`, `maxWidth = 400`, `layout = "auto"`, `overlayBelow = 768`, `density = "default"`, `shortcut = false`, `railClassName = ""`, `panelClassName = ""`, `className = ""`.

```ts
export interface DualSidebarProps extends Omit<ComponentProps<"aside">, "title"> {
  /** The panel's heading, e.g. "Resources" (default "Resources"). It also names the navigation. */
  title?: string;
  /** Controls in the panel header, before the hide button, e.g. a search icon button. */
  action?: ReactNode;
  /** Heading level for the title; section headings are one level below (default 2). */
  headingLevel?: HeadingLevel;
  /** Rail icons in groups, with a gap between groups. Without a rail, the panel always shows. */
  rail?: DualSidebarRailItem[][];
  /** Rail icons pinned to the bottom, above the account. */
  railFooter?: DualSidebarRailItem[];
  /** Names the rail's navigation (default "Spaces"). */
  railLabel?: string;
  /** Called with the id of a rail item marked `action`, e.g. "new". */
  onRailAction?: (id: string) => void;
  /** Your mark at the top of the rail, e.g. <BrandMark />. While the panel is hidden, a "Show panel" button takes its place. */
  brand?: ReactNode;
  /** The account control at the foot of the rail, e.g. an Avatar in a menu. */
  account?: ReactNode;
  /** The panel's main pages. */
  nav?: DualSidebarNavItem[];
  /** Pages behind "More", in groups split by a line. */
  more?: DualSidebarNavItem[][];
  /** The "More" row's label (default "More"). */
  moreLabel?: string;
  /** Scrolling sections under the pages. */
  sections?: DualSidebarSection[];
  /** Adds a "+" to each section header; called with the section's id, e.g. to create a collection. */
  onSectionAdd?: (sectionId: string) => void;
  /** A pinned row at the foot of the panel, e.g. { id: "import", label: "Import", icon: <Upload /> }. */
  footer?: DualSidebarNavItem;
  /** Called when the footer row is pressed. */
  onFooter?: () => void;
  /** Whether the panel shows, when you control it. */
  panel?: DualSidebarPanel;
  /** Whether it shows at first, uncontrolled (default "open"); a panel that floats over the page starts hidden. */
  defaultPanel?: DualSidebarPanel;
  /** Called when it is shown or hidden. */
  onPanelChange?: (panel: DualSidebarPanel) => void;
  /** Shows the header's hide button (default true with a rail). */
  collapsible?: boolean;
  /** The chosen rail space, when you control it. */
  space?: string;
  /** The space chosen at first, uncontrolled. */
  defaultSpace?: string;
  /** Called with a space's id when it is chosen. */
  onSpaceChange?: (id: string) => void;
  /** The chosen page or entry, when you control it. It gets aria-current="page". */
  active?: string;
  /** The page chosen at first, uncontrolled. */
  defaultActive?: string;
  /** Called with a page or entry's id when it is chosen. */
  onActiveChange?: (id: string) => void;
  /** The panel's width in px, when you control it. */
  width?: number;
  /** Its starting width, uncontrolled; a double-click on the edge goes back to it (default 260). */
  defaultWidth?: number;
  /** Called with the width as the edge is dragged or moved with the arrow keys. */
  onWidthChange?: (width: number) => void;
  /** Lets the panel's edge resize it, by drag or with the arrow keys. */
  resizable?: boolean;
  /** The narrowest it resizes to, in px (default 220). */
  minWidth?: number;
  /** The widest it resizes to, in px (default 400). */
  maxWidth?: number;
  /** auto docks it beside the page and floats it over the page below `overlayBelow`; docked and overlay force one. */
  layout?: "auto" | "docked" | "overlay";
  /** With layout "auto", the viewport width in px below which the panel floats (default 768). */
  overlayBelow?: number;
  /** Row height: 32 px, or 28 px when compact. */
  density?: "default" | "compact";
  /** A key that shows and hides the panel from anywhere outside a text field, e.g. "[". Give it to one sidebar per page. */
  shortcut?: string | false;
  /** Classes for the rail. */
  railClassName?: string;
  /** Classes for the panel. */
  panelClassName?: string;
  /** The words it writes itself, e.g. `{ hidePanel: "Bereich ausblenden", showPanel: "Bereich einblenden" }`. See `DualSidebarLabels`. */
  labels?: Partial<DualSidebarLabels>;
}
```

### Types

```ts
/** An icon on the rail: a space of the app, or an action such as "New". */
export interface DualSidebarRailItem {
  /** Unique key, e.g. "inbox". */
  id: string;
  /** Names the button and its tooltip, e.g. "Inbox". */
  label: string;
  /** A 16 px icon, e.g. <Inbox />. */
  icon: ReactNode;
  /** Shows a small unread dot. */
  dot?: boolean;
  /** An action, not a space: drawn on a round chip and reported to `onRailAction`. */
  action?: boolean;
}

/** A page in the panel, or in the "More" menu. */
export interface DualSidebarNavItem {
  /** Unique key, e.g. "everything". */
  id: string;
  /** e.g. "Everything". */
  label: string;
  /** A 16 px icon, e.g. <Inbox />. */
  icon: ReactNode;
  /** A count after the label, e.g. 12. */
  count?: number;
}

/** An entry in a section. */
export interface DualSidebarEntry {
  /** Unique key, e.g. "col-research". */
  id: string;
  /** e.g. "Research notes". */
  label: string;
  /** A 16 px icon. Without one, `emoji` or a dot. */
  icon?: ReactNode;
  /** A single emoji in place of an icon, e.g. "📚". */
  emoji?: string;
  /** A count after the label, e.g. 4. */
  count?: number;
}

/** A titled list of entries under the pages. */
export interface DualSidebarSection {
  /** Unique key, e.g. "collections". */
  id: string;
  /** The section's heading, e.g. "Collections". */
  label: string;
  /** Its entries. */
  items: DualSidebarEntry[];
  /** Names the add button (default "Add to <label>"). */
  addLabel?: string;
}

export type DualSidebarPanel = "open" | "hidden";

/** Every word Dual sidebar writes itself, for translation. */
export interface DualSidebarLabels {
  /** Names the whole sidebar, from `title`: "{title} navigation". */
  navigation: string;
  /** The header's button and tooltip that put the panel away: "Hide panel". */
  hidePanel: string;
  /** The rail's button and tooltip that bring it back: "Show panel". */
  showPanel: string;
  /** Names the panel's edge: "Resize panel". */
  resizePanel: string;
  /** The "More" row's name while one of its pages is chosen: "{more}, {page} selected". */
  moreSelected: string;
  /** A section's add button without `addLabel`: "Add to {section}". */
  addTo: string;
  /** A rail icon's name with its dot: "{label}, unread". */
  unread: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/blocks/dual-sidebar. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/dual-sidebar.tsx`.
