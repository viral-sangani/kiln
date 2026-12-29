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
import { DualSidebar, type DualSidebarRailItem, type DualSidebarSection } from "@kilnui/react/glass/blocks";
import { BookOpen, Bookmark, Camera, FileText, Image, Layers, Link2, Map, Pin, Tent } from "lucide-react";
import { useState } from "react";

const SPACES: DualSidebarRailItem[] = [
  { id: "studio", label: "Studio", icon: <Camera /> },
  { id: "trail", label: "Field trips", icon: <Tent /> },
];

const FILES = [
  { name: "Lookbook selects", type: "images", folder: "ideas", space: "studio", icon: <Image /> },
  { name: "Camera hire", type: "links", folder: "reading", space: "studio", icon: <Link2 /> },
  { name: "Location shortlist", type: "notes", folder: "ideas", space: "studio", icon: <Map /> },
  { name: "Lighting diagrams", type: "images", folder: "reading", space: "studio", icon: <Image /> },
  { name: "Shoot schedule", type: "notes", folder: "reading", space: "studio", icon: <FileText /> },
  { name: "Ridge walk", type: "images", folder: "ideas", space: "trail", icon: <Image /> },
  { name: "Route map", type: "links", folder: "reading", space: "trail", icon: <Map /> },
  { name: "Packing list", type: "notes", folder: "reading", space: "trail", icon: <FileText /> },
];

const SECTIONS: DualSidebarSection[] = [
  {
    id: "collections",
    label: "Collections",
    items: [
      { id: "reading", label: "Reading list", icon: <BookOpen /> },
      { id: "ideas", label: "Inspiration", icon: <Bookmark /> },
    ],
  },
];

const FORMATS = [
  { id: "images", label: "Images", icon: <Image /> },
  { id: "links", label: "Links", icon: <Link2 /> },
  { id: "notes", label: "Notes", icon: <FileText /> },
];

export default function DualSidebarDemo() {
  const [space, setSpace] = useState("studio");
  const [active, setActive] = useState("all");
  const [pinned, setPinned] = useState(["Location shortlist", "Shoot schedule", "Route map"]);
  const files = FILES.filter((file) => file.space === space);
  const nav = [
    { id: "all", label: "Everything", icon: <Layers />, count: files.length },
    { id: "pinned", label: "Pinned", icon: <Pin />, count: files.filter((file) => pinned.includes(file.name)).length },
  ];
  const title = [...nav, ...FORMATS, ...SECTIONS.flatMap((section) => section.items)].find((item) => item.id === active)?.label;
  const visible = files.filter((file) => active === "all" || active === file.type || active === file.folder || (active === "pinned" && pinned.includes(file.name)));

  return (
    <div className="kiln-glass-canvas flex h-[560px] gap-2 rounded-panel-lg bg-page p-2">
      <DualSidebar
        headingLevel={3}
        className="shrink-0"
        title={SPACES.find((item) => item.id === space)?.label}
        rail={[SPACES]}
        space={space}
        onSpaceChange={setSpace}
        brand={<span aria-hidden className="size-3.5 rounded-full border-[2.5px] border-ink" />}
        account={<Avatar name="Tomás Ibarra" size="sm" />}
        nav={nav}
        more={[FORMATS]}
        sections={SECTIONS}
        active={active}
        onActiveChange={setActive}
        resizable
        shortcut="["
      />
      <div className="kiln-glass-panel min-w-0 flex-1 overflow-y-auto rounded-panel bg-panel p-3 shadow-resting @md:p-4">
        <h3 className="mb-3 truncate text-title font-medium leading-7 text-ink">{title}</h3>
        <ul className="divide-y divide-line-soft">
          {visible.map((file) => {
            const selected = pinned.includes(file.name);
            return (
              <li key={file.name} className="flex items-center gap-2 py-3 text-body text-ink">
                <span aria-hidden className="shrink-0 text-ink-muted [&_svg]:size-4">{file.icon}</span>
                <span className="min-w-0 flex-1 truncate">{file.name}</span>
                <IconButton
                  size="sm"
                  variant={selected ? "soft" : "ghost"}
                  aria-label={`Pin ${file.name}`}
                  aria-pressed={selected}
                  onClick={() => setPinned(selected ? pinned.filter((name) => name !== file.name) : [...pinned, file.name])}
                >
                  <Pin />
                </IconButton>
              </li>
            );
          })}
        </ul>
        {!visible.length && <p className="text-body text-ink-muted">No pinned files</p>}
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
  /** With layout "auto", the width of the containing layout in px below which the panel floats (default 768). */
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
