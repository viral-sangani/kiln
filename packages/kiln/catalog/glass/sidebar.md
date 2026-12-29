# Sidebar

Liquid Glass theme · Navigation · primitive · ported from beUI (MIT)

A composable app sidebar that folds to an icon rail with tooltips (⌘B), has folding groups and a gliding highlight, and becomes a slide-over sheet on phones.

```tsx
import { SidebarProvider, Sidebar, SidebarTrigger, SidebarRail, SidebarInset, SidebarHeader, SidebarContent, SidebarFooter, SidebarGroup, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarMenuSub, SidebarMenuSubItem, SidebarMenuSubButton, useSidebar } from "@kilnui/react/glass";
```

Search words: sidebar, side nav, app navigation, collapsible sidebar, nav drawer, shadcn sidebar, icon rail, off-canvas menu.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { LayerContainer } from "@kilnui/react";
import {
  Avatar,
  IconButton,
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from "@kilnui/react/glass";
import { ChartColumn, ChevronsUpDown, FolderKanban, House, Inbox, LifeBuoy, Plus, Users } from "lucide-react";
import { useState } from "react";

// Sample data is invented for the playground. Every component and block takes its data through props.
const SIDEBAR_PROJECTS = [
  { id: "spring-launch", label: "Spring launch" },
  { id: "pricing-page", label: "Pricing page" },
  { id: "help-center", label: "Help center" },
];

export default function SidebarDemo() {
  const [page, setPage] = useState("Overview");
  const go = (label: string) => () => setPage(label);
  return (
    <LayerContainer className="h-[540px] w-full rounded-control has-[aside[data-variant=inset]]:rounded-panel-lg">
      <SidebarProvider className="h-full overflow-hidden rounded-[inherit]" mobileBelow={640}>
        <Sidebar variant="inset" label="Workspace">
          <SidebarHeader>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton icon={<span className="grid size-5 place-items-center rounded-mini bg-contrast text-micro font-semibold text-on-contrast">N</span>} tooltip="Northwind">
                  <span className="flex items-center justify-between gap-2">
                    Northwind
                    <ChevronsUpDown aria-hidden size={14} className="text-ink-faint" />
                  </span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton icon={<House />} active={page === "Overview"} onClick={go("Overview")}>
                    Overview
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton icon={<Inbox />} badge={4} active={page === "Inbox"} onClick={go("Inbox")}>
                    Inbox
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton icon={<ChartColumn />} active={page === "Reports"} onClick={go("Reports")}>
                    Reports
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroup>
            <SidebarGroup
              label="Projects"
              action={
                <IconButton aria-label="New project" size="xs" variant="ghost">
                  <Plus />
                </IconButton>
              }
            >
              <SidebarMenu>
                <SidebarMenuItem defaultOpen>
                  <SidebarMenuButton icon={<FolderKanban />}>Active</SidebarMenuButton>
                  <SidebarMenuSub>
                    {SIDEBAR_PROJECTS.map((project) => (
                      <SidebarMenuSubItem key={project.id}>
                        <SidebarMenuSubButton active={page === project.label} onClick={go(project.label)}>
                          {project.label}
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                    ))}
                  </SidebarMenuSub>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton icon={<Users />} active={page === "Team"} onClick={go("Team")}>
                    Team
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroup>
          </SidebarContent>
          <SidebarFooter className="border-t-0">
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton icon={<LifeBuoy />} active={page === "Help"} onClick={go("Help")}>
                  Help
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton icon={<Avatar name="Mira Chen" size="xs" />} tooltip="Mira Chen" active={page === "Account"} onClick={go("Account")}>
                  Mira Chen
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarFooter>
          <SidebarRail />
        </Sidebar>
        <SidebarInset as="div">
          <header className="flex h-12 shrink-0 items-center gap-2 border-b border-line-soft px-3">
            <SidebarTrigger />
            <span aria-hidden className="h-4 w-px bg-line" />
            <p className="text-body font-medium text-ink">{page}</p>
          </header>
          <div className="grid flex-1 content-start gap-3 p-4 sm:grid-cols-3">
            {["Open tasks", "Due this week", "Shipped"].map((label, i) => (
              <div key={label} className="rounded-nested bg-inset p-4">
                <p className="text-label text-ink-muted">{label}</p>
                <p className="mt-1 text-title-sm font-semibold tabular-nums text-ink">{[24, 7, 112][i]}</p>
              </div>
            ))}
            <div className="h-40 rounded-nested bg-inset sm:col-span-3" />
          </div>
        </SidebarInset>
      </SidebarProvider>
    </LayerContainer>
  );
}
```

## API

### SidebarProvider

Holds the sidebar's state for everything inside it: whether it is expanded, whether the phone sheet is open, the
keyboard shortcut and the widths. Lays out `<Sidebar>` and `<SidebarInset>` side by side.

`SidebarProvider(props: SidebarProviderProps)`. Defaults: `defaultOpen = true`, `defaultOpenMobile = false`, `shortcut = "b"`, `mobileBelow = 768`, `width = "16rem"`, `railWidth = "3.5rem"`, `mobileWidth = "18rem"`, `className = ""`.

```ts
export interface SidebarProviderProps extends ComponentProps<"div"> {
  /** Whether the sidebar is expanded on a wide screen, when you control it, e.g. from a saved preference. */
  open?: boolean;
  /** Whether it starts expanded, uncontrolled (default true). */
  defaultOpen?: boolean;
  /** Called with the next state when it expands or folds, e.g. to save it in a cookie. */
  onOpenChange?: (open: boolean) => void;
  /** Whether the phone sheet is open, when you control it. */
  openMobile?: boolean;
  /** Whether the phone sheet starts open, uncontrolled (default false). */
  defaultOpenMobile?: boolean;
  /** Called with the next state when the phone sheet opens or closes. */
  onOpenMobileChange?: (open: boolean) => void;
  /** The key that toggles it with ⌘ or Ctrl, outside rich text (default "b"). false turns it off. Give it to one sidebar per page. */
  shortcut?: string | false;
  /** Below this viewport width in px the sidebar becomes a sheet that slides over the page (default 768). false keeps it docked. */
  mobileBelow?: number | false;
  /** Forces the layout: true always uses the sheet, false always docks, e.g. from a container query of your own. Leave it out to go by `mobileBelow`. */
  mobile?: boolean;
  /** The expanded width, any CSS length (default "16rem"). */
  width?: string;
  /** The width of the folded icon rail (default "3.5rem"). */
  railWidth?: string;
  /** The width of the phone sheet, never more than 85% of the screen (default "18rem"). */
  mobileWidth?: string;
  /** The sidebar and the content beside it: `<Sidebar>` then `<SidebarInset>`. Give the provider a height, e.g. `className="h-svh"`. */
  children?: ReactNode;
}
```

### Sidebar

The sidebar itself. On a wide screen it sits beside the content and folds to an icon rail (or away); below
`mobileBelow` it becomes a sheet that the trigger slides over the page.

`Sidebar(props: SidebarProps)`. Defaults: `side = "left"`, `variant = "sidebar"`, `collapsible = "icon"`, `label = "Sidebar"`, `panelClassName = ""`, `className = ""`.

```ts
export interface SidebarProps extends Omit<ComponentProps<"aside">, MotionClash> {
  /** The edge it sits on (default "left"). */
  side?: SidebarSide;
  /** sidebar: a panel with a hairline edge. floating: a card with a margin. inset: on the backdrop, with the content as the card. */
  variant?: SidebarVariant;
  /** icon: folds to a rail of icons. offcanvas: slides away completely. none: always expanded. */
  collapsible?: SidebarCollapsible;
  /** Names the sidebar landmark and the phone sheet, e.g. "Workspace" (default "Sidebar"). */
  label?: string;
  /** Classes for the inner panel that holds the content. */
  panelClassName?: string;
  /** The parts: `<SidebarHeader>`, `<SidebarContent>` with groups and menus, `<SidebarFooter>`, `<SidebarRail>`. */
  children?: ReactNode;
}
```

### SidebarTrigger

The button that folds and unfolds the sidebar on a wide screen, and opens the sheet on a phone. Put it in the content's header.

`SidebarTrigger(props: SidebarTriggerProps)`. Defaults: `"aria-label" = "Toggle sidebar"`, `tooltip = "Toggle sidebar"`, `className = ""`.

```ts
export interface SidebarTriggerProps extends Omit<ComponentProps<"button">, MotionClash | "children"> {
  /** Names the button (default "Toggle sidebar"). */
  "aria-label"?: string;
  /** Your own glyph in place of the panel icon. */
  children?: ReactNode;
  /** The hint on hover and focus, with the shortcut keys; null hides it (default "Toggle sidebar"). */
  tooltip?: string | null;
}
```

### SidebarRail

A thin strip on the sidebar's inner edge that folds or unfolds it on click, with a hairline on hover. It is for
pointers only and skips the Tab order: the trigger and the shortcut cover the keyboard.

`SidebarRail(props: SidebarRailProps)`. Defaults: `"aria-label" = "Toggle sidebar"`, `className = ""`.

```ts
export interface SidebarRailProps extends Omit<ComponentProps<"button">, "children"> {
  /** Names the strip (default "Toggle sidebar"). */
  "aria-label"?: string;
}
```

### SidebarInset

The content beside the sidebar. With the inset variant it becomes a card on the backdrop.

`SidebarInset(props: SidebarInsetProps)`. Defaults: `as = "main"`, `className = ""`.

```ts
export interface SidebarInsetProps extends ComponentProps<"main"> {
  /** "main" (default) makes it the page's main landmark; "div" for a page that already has one, or a preview inside one. */
  as?: "main" | "div";
}
```

### SidebarHeader

The top of the sidebar: a logo, a workspace switcher or a search. It stays put while the content scrolls.

`SidebarHeader(props: ComponentProps<"div">)`. Defaults: `className = ""`.

### SidebarContent

The scrolling middle, which holds the groups.

`SidebarContent(props: ComponentProps<"div">)`. Defaults: `className = ""`.

### SidebarFooter

The bottom: the signed-in person, a help link or a plan card. It stays put while the content scrolls.

`SidebarFooter(props: ComponentProps<"div">)`. Defaults: `className = ""`.

### SidebarGroup

A titled run of menu items.

`SidebarGroup(props: SidebarGroupProps)`. Defaults: `className = ""`.

```ts
export interface SidebarGroupProps extends Omit<ComponentProps<"div">, "title"> {
  /** A small heading over the group, e.g. "Projects". It names the group and fades out in the icon rail. */
  label?: ReactNode;
  /** One small control beside the heading, e.g. an icon button that adds a project. Hidden in the icon rail. */
  action?: ReactNode;
}
```

### SidebarMenu

A list of menu items. A soft highlight follows the pointer (and keyboard focus) from row to row.

`SidebarMenu(props: ComponentProps<"ul">)`. Defaults: `className = ""`.

### SidebarMenuItem

One row of a menu: a `<SidebarMenuButton>`, and for a folding group a `<SidebarMenuSub>` after it.

`SidebarMenuItem(props: SidebarMenuItemProps)`. Defaults: `className = ""`.

```ts
export interface SidebarMenuItemProps extends ComponentProps<"li"> {
  /** Makes the item a folding group with a `<SidebarMenuSub>` inside: whether it is open, when you control it. */
  open?: boolean;
  /** Makes the item a folding group that starts open (true) or closed (false), uncontrolled. */
  defaultOpen?: boolean;
  /** Called when its button opens or closes the group. */
  onOpenChange?: (open: boolean) => void;
}
```

### SidebarMenuButton

A row's button or link. Inside a folding item it opens and closes the group, with a chevron.

`SidebarMenuButton(props: SidebarMenuButtonProps)`. Defaults: `active = false`, `closeOnSelect = true`, `className = ""`.

```ts
export interface SidebarMenuButtonProps extends ButtonOrLink {
  /** The label, e.g. "Inbox". */
  children: ReactNode;
  /** A glyph before the label, e.g. `<Inbox />`. In the icon rail it is all that shows, so give top-level items one. */
  icon?: ReactNode;
  /** A count or short tag after the label, e.g. 3. A number or text shows as a badge. */
  badge?: ReactNode;
  /** Makes it a link, e.g. "/inbox". Without one it is a button. */
  href?: string;
  /** The link's target, e.g. "_blank". */
  target?: string;
  /** The link's rel; "_blank" links get "noreferrer noopener" by default. */
  rel?: string;
  /** The current page: highlighted, with aria-current="page". The highlight glides between items. */
  active?: boolean;
  /** The hint in the icon rail (defaults to the label when it is text). */
  tooltip?: string;
  /** Closes the phone sheet once chosen (default true; a folding group's button never does). */
  closeOnSelect?: boolean;
}
```

### SidebarMenuSub

The nested list of a folding `<SidebarMenuItem>`. It unrolls with its rows following one by one, and hides in the icon rail.

`SidebarMenuSub(props: Omit<ComponentProps<"ul">, MotionClash>)`. Defaults: `className = ""`.

### SidebarMenuSubItem

One row of a `<SidebarMenuSub>`.

`SidebarMenuSubItem(props: Omit<ComponentProps<"li">, MotionClash>)`. Defaults: `className = ""`.

### SidebarMenuSubButton

A nested row's button or link.

`SidebarMenuSubButton(props: SidebarMenuSubButtonProps)`. Defaults: `active = false`, `closeOnSelect = true`, `className = ""`.

```ts
export interface SidebarMenuSubButtonProps extends ButtonOrLink {
  /** The label, e.g. "Billing". */
  children: ReactNode;
  /** A glyph before the label (default a small dot). */
  icon?: ReactNode;
  /** Makes it a link, e.g. "/settings/billing". Without one it is a button. */
  href?: string;
  /** The current page: highlighted, with aria-current="page". */
  active?: boolean;
  /** Closes the phone sheet once chosen (default true). */
  closeOnSelect?: boolean;
}
```

### Also exported

```ts
/** The sidebar's state, for your own parts: e.g. `const { open, toggle, mobile } = useSidebar()`. Use it inside SidebarProvider. */
function useSidebar()
```

### Types

```ts
export type SidebarSide = "left" | "right";

export type SidebarVariant = "sidebar" | "floating" | "inset";

export type SidebarCollapsible = "icon" | "offcanvas" | "none";
```

Live demo: https://kiln.sidemaxx.ing/glass/navigation/sidebar. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/navigation/sidebar.tsx`.
