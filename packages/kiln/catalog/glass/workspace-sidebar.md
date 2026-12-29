# Workspace sidebar

Liquid Glass theme · Blocks · block · ported from Panelo UI (MIT)

An app sidebar with a workspace switcher, a search that filters every item (press /), folding groups and badges, that collapses to an icon rail.

```tsx
import { WorkspaceSidebar } from "@kilnui/react/glass/blocks";
```

Search words: sidebar, side nav, navigation, nav menu, team switcher, collapsible sidebar, tree nav.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { TaskCheck } from "@kilnui/react/glass";
import { CircleDot, Code, FolderKanban, GitPullRequest, House, Inbox, Palette, Receipt, Smartphone } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  WorkspaceSidebar,
  type WorkspaceSidebarSection,
  type WorkspaceSidebarWorkspace,
} from "@kilnui/react/glass/blocks";

const WORKSPACES: WorkspaceSidebarWorkspace[] = [
  { id: "copperline", name: "Copperline Studio", detail: "Team plan · 12 members" },
  { id: "copperline-labs", name: "Copperline Labs", detail: "Free plan · 3 members" },
  { id: "west-dock", name: "West Dock Clients", detail: "Business plan · 41 members" },
];

const WORKSPACE_SECTIONS: WorkspaceSidebarSection[] = [
  {
    id: "main",
    items: [
      { id: "home", label: "Home", icon: <House strokeWidth={1.5} />, href: "#home" },
      { id: "inbox", label: "Inbox", icon: <Inbox strokeWidth={1.5} />, href: "#inbox", badge: 4 },
      { id: "my-issues", label: "My issues", icon: <CircleDot strokeWidth={1.5} />, href: "#my-issues" },
      { id: "reviews", label: "Reviews", icon: <GitPullRequest strokeWidth={1.5} />, href: "#reviews", badge: "New" },
    ],
  },
  {
    id: "projects",
    label: "Projects",
    addLabel: "New project",
    items: [
      {
        id: "website",
        label: "Website refresh",
        icon: <FolderKanban strokeWidth={1.5} />,
        children: [
          { id: "website-roadmap", label: "Roadmap", href: "#website-roadmap" },
          { id: "website-backlog", label: "Backlog", href: "#website-backlog", badge: 1 },
          { id: "website-specs", label: "Specs", href: "#website-specs" },
        ],
      },
      {
        id: "mobile",
        label: "Mobile app",
        icon: <Smartphone strokeWidth={1.5} />,
        children: [
          { id: "mobile-board", label: "Board", href: "#mobile-board" },
          { id: "mobile-releases", label: "Releases", href: "#mobile-releases", badge: 2 },
        ],
      },
      { id: "billing", label: "Billing v2", icon: <Receipt strokeWidth={1.5} />, href: "#billing" },
    ],
  },
  {
    id: "teams",
    label: "Teams",
    items: [
      {
        id: "design",
        label: "Design",
        icon: <Palette strokeWidth={1.5} />,
        children: [
          { id: "design-critiques", label: "Critiques", href: "#design-critiques" },
          { id: "design-system", label: "Design system", href: "#design-system" },
        ],
      },
      { id: "engineering", label: "Engineering", icon: <Code strokeWidth={1.5} />, href: "#engineering" },
    ],
  },
];

const TASKS = [
  { id: "site", title: "Map the new navigation", owner: "Lucía", views: ["website-roadmap", "my-issues", "design-system", "reviews"] },
  { id: "search", title: "Test mobile search", owner: "Kai", views: ["website-roadmap", "inbox", "engineering"] },
  { id: "cta", title: "Review the checkout flow", owner: "Tara", views: ["website-roadmap", "inbox", "billing", "design-critiques"] },
  { id: "copy", title: "Sign off on launch copy", owner: "Lucía", views: ["website-roadmap", "my-issues", "website-specs"] },
  { id: "push", title: "Fix duplicate push alerts", owner: "Kai", views: ["mobile-releases", "mobile-board", "inbox", "engineering"] },
  { id: "beta", title: "Send the beta to testers", owner: "Tara", views: ["mobile-releases", "mobile-board", "inbox"] },
  { id: "redirect", title: "Redirect the old landing page", owner: "Lucía", views: ["website-backlog", "my-issues", "engineering"] },
];

export default function WorkspaceSidebarDemo() {
  const frame = useRef<HTMLDivElement>(null);
  const [compact, setCompact] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const next = entry.contentRect.width < 540;
      if (next !== compact) {
        setCompact(next);
        setCollapsed(next);
      }
    });
    observer.observe(frame.current!);
    return () => observer.disconnect();
  }, [compact]);
  const [sections, setSections] = useState(WORKSPACE_SECTIONS);
  const [active, setActive] = useState({ id: "website-roadmap", label: "Roadmap" });
  const [workspace, setWorkspace] = useState("copperline");
  const [done, setDone] = useState<Record<string, boolean>>({ "copperline/site": true });
  const tasks = TASKS.filter((task) => active.id === "home" || task.views.includes(active.id));
  return (
    <div ref={frame} className="kiln-glass-canvas flex h-[620px] gap-2 rounded-panel-lg bg-page p-2">
      <WorkspaceSidebar
        headingLevel={3}
        collapsed={collapsed}
        onCollapsedChange={setCollapsed}
        className={`rounded-[max(0px,calc(var(--kiln-radius-panel-lg)-0.5rem))]! ${compact && !collapsed ? "min-w-full max-w-full" : ""}`}
        workspaces={WORKSPACES}
        workspaceId={workspace}
        onWorkspaceChange={setWorkspace}
        sections={sections}
        activeId={active.id}
        onNavigate={(item, event) => {
          event.preventDefault();
          setActive({ id: item.id, label: item.label });
          if (compact) setCollapsed(true);
        }}
        onItemCreate={(sectionId, label) =>
          setSections((list) =>
            list.map((section) =>
              section.id === sectionId
                ? { ...section, items: [...section.items, { id: `${sectionId}-${section.items.length + 1}`, label, icon: <FolderKanban strokeWidth={1.5} />, href: "#new" }] }
                : section,
            ),
          )
        }
        user={{ name: "Lucía Ferrer", detail: "lucia@copperline.studio" }}
      />
      <div hidden={compact && !collapsed} className="kiln-glass-panel min-w-0 flex-1 overflow-y-auto rounded-[max(0px,calc(var(--kiln-radius-panel-lg)-0.5rem))] bg-panel p-3 shadow-resting @md:p-4">
        <p className="truncate text-caption text-ink-muted">{WORKSPACES.find((item) => item.id === workspace)?.name}</p>
        <h3 className="mb-4 truncate text-title font-medium leading-7 text-ink">{active.label}</h3>
        <div className="flex flex-col gap-2">
          {tasks.map((task) => {
            const key = workspace + "/" + task.id;
            return (
              <TaskCheck key={key} description={task.owner} checked={done[key] ?? false} onCheckedChange={(next) => setDone((current) => ({ ...current, [key]: next }))}>
                {task.title}
              </TaskCheck>
            );
          })}
          {!tasks.length && <p className="text-body text-ink-muted">No tasks yet</p>}
        </div>
      </div>
    </div>
  );
}
```

## API

### WorkspaceSidebar

`WorkspaceSidebar(props: WorkspaceSidebarProps)`. Defaults: `title = "Workspace"`, `headingLevel = 2`, `defaultQuery = ""`, `searchShortcut = "/"`, `defaultCollapsed = false`, `className = ""`.

```ts
export interface WorkspaceSidebarProps extends Omit<ComponentProps<"aside">, "action" | "title" | "onDrag" | "onDragStart" | "onDragEnd" | "onAnimationStart"> {
  /** Names the sidebar for assistive tech, e.g. "Northwind" (default "Workspace"). It is a visually hidden heading. */
  title?: string;
  /** One control in the header, e.g. a "New page" icon button. */
  action?: ReactNode;
  /** Heading level for the hidden title; section headings are one level below (default 2). */
  headingLevel?: HeadingLevel;
  /** The workspaces the person belongs to. The switcher lists them. */
  workspaces: WorkspaceSidebarWorkspace[];
  /** The current workspace, when you control it. */
  workspaceId?: string;
  /** The workspace to start in (default the first). */
  defaultWorkspaceId?: string;
  /** Called when someone switches workspace. */
  onWorkspaceChange?: (id: string) => void;
  /** Adds "Create workspace" to the switcher. */
  onWorkspaceCreate?: () => void;
  /** The navigation, in sections. */
  sections: WorkspaceSidebarSection[];
  /** The current item's id, when you control it. It is highlighted and gets aria-current="page", and its groups open. */
  activeId?: string;
  /** The item to start on. */
  defaultActiveId?: string;
  /** Called on every item click. Call `event.preventDefault()` to route in your app instead of following the href. */
  onNavigate?: (item: WorkspaceSidebarItem, event: MouseEvent<HTMLElement>) => void;
  /** Called with a new item's name from an "add" row, e.g. to create a space. Add it to `sections` to show it. */
  onItemCreate?: (sectionId: string, label: string) => void;
  /** The search text, when you control it. */
  query?: string;
  /** The search text to start with. */
  defaultQuery?: string;
  /** Called as the search text changes. */
  onQueryChange?: (query: string) => void;
  /** The key that focuses search from anywhere outside a text field (default "/"). false turns it off. Give it to one sidebar per page. */
  searchShortcut?: string | false;
  /** Whether it is folded to an icon rail, when you control it. */
  collapsed?: boolean;
  /** Start folded to the icon rail. */
  defaultCollapsed?: boolean;
  /** Called when it folds or unfolds. */
  onCollapsedChange?: (collapsed: boolean) => void;
  /** The signed-in person, at the foot. */
  user?: WorkspaceSidebarUser;
  /** Next to the person, e.g. a settings button. */
  userAction?: ReactNode;
  /** Pinned above the person, e.g. an upgrade card. Hidden in the rail. */
  footer?: ReactNode;
  /** The words it writes itself, e.g. `{ search: "Suchen", createWorkspace: "Arbeitsbereich erstellen" }`. See `WorkspaceSidebarLabels`. */
  labels?: Partial<WorkspaceSidebarLabels>;
}
```

### Types

```ts
export interface WorkspaceSidebarWorkspace {
  id: string;
  /** e.g. "Northwind". */
  name: string;
  /** Your logo for it. Without one it shows a letter tile. */
  logo?: ReactNode;
  /** A second line in the switcher, e.g. "Team plan · 12 members". */
  detail?: string;
}

export interface WorkspaceSidebarItem {
  id: string;
  /** e.g. "Pricing page". Search matches it. */
  label: string;
  /** A 16 px glyph before the label, e.g. `<Inbox />`. In the rail it is all that shows, so give top-level items one. */
  icon?: ReactNode;
  /** Makes the item a link. Without one it is a button that only calls `onNavigate`. */
  href?: string;
  /** A count or short tag after the label, e.g. 3. A number or text shows as a badge. */
  badge?: ReactNode;
  /** Items that fold under this one. An item with children is a disclosure, not a destination. */
  children?: WorkspaceSidebarItem[];
}

export interface WorkspaceSidebarSection {
  id: string;
  /** A small heading over the section, e.g. "Spaces". Leave it out for the first section. */
  label?: string;
  items: WorkspaceSidebarItem[];
  /** Shows a "+" by the heading and a last row that add an item inline, e.g. "New space". Needs `onItemCreate`. */
  addLabel?: string;
}

export interface WorkspaceSidebarUser {
  name: string;
  /** Second line, e.g. an email. */
  detail?: string;
  src?: string;
}

/** Every word Workspace sidebar writes itself, for translation. */
export interface WorkspaceSidebarLabels {
  /** The fold button's name while open: "Collapse sidebar". */
  collapse: string;
  /** Its name in the rail: "Expand sidebar". */
  expand: string;
  /** The search field's placeholder, and the rail's search button and tooltip: "Search". */
  search: string;
  /** The search field's name: "Search the sidebar". */
  searchField: string;
  /** When nothing matches the search: "Nothing matches “{query}”". */
  noMatches: string;
  /** A group's name in the rail, where picking it unfolds the sidebar: "{label}, open group". */
  openGroup: string;
  /** An item's name in the rail when it has a count or tag: "{label}, {badge}". */
  withBadge: string;
  /** The placeholder of an "add" row's field: "Name". */
  newItemPlaceholder: string;
  // The switcher
  /** The switcher's name, with the current workspace: "Workspace: {name}". */
  workspace: string;
  /** The heading over the list, and its name: "Workspaces". */
  workspaces: string;
  /** "Create workspace". */
  createWorkspace: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/blocks/workspace-sidebar. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/workspace-sidebar.tsx`.
