# Site header

Liquid Glass theme · Blocks · block · ported from Arc (MIT)

A website header that sticks and turns solid on scroll, with mega menu panels and a menu sheet on narrow screens.

```tsx
import { SiteHeader } from "@kilnui/react/glass/blocks";
```

Search words: navbar, top navigation, mega menu, marketing header, website nav, hamburger menu, sticky header, navigation menu.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { SegmentedControl } from "@kilnui/react/glass";
import { SiteHeader, type SiteHeaderItem, type SiteHeaderVariant } from "@kilnui/react/glass/blocks";
import {
  BookOpen,
  CalendarRange,
  Inbox,
  LifeBuoy,
  ListChecks,
  Newspaper,
  NotebookPen,
  Plug,
  Workflow,
} from "lucide-react";
import { useRef, useState } from "react";

// ─── Site header ────────────────────────────────────────────────────────────────────────────────
const HEADER_ITEMS: SiteHeaderItem[] = [
  {
    value: "product",
    label: "Product",
    links: [
      { label: "Inbox", description: "Every request in one calm list", icon: <Inbox />, href: "/product/inbox" },
      { label: "Planner", description: "Drag the week into shape", icon: <CalendarRange />, href: "/product/planner" },
      { label: "Automations", description: "Hand off the busywork", icon: <Workflow />, href: "/product/automations" },
      { label: "Integrations", description: "Connect the tools you already use", icon: <Plug />, href: "/integrations" },
    ],
    feature: { title: "What's new in 3.2", description: "Recurring tasks and a faster inbox.", href: "/changelog/3-2" },
  },
  {
    value: "resources",
    label: "Resources",
    links: [
      { label: "Guides", description: "Set up a team in an afternoon", icon: <BookOpen />, href: "/guides" },
      { label: "Changelog", description: "Shipped this month", icon: <Newspaper />, href: "/changelog" },
      { label: "Help center", description: "Answers from the support team", icon: <LifeBuoy />, href: "/help" },
      { label: "Templates", description: "Plans other teams start from", icon: <ListChecks />, href: "/templates" },
    ],
  },
  { value: "customers", label: "Customers", href: "/customers" },
  { value: "pricing", label: "Pricing", href: "/pricing" },
];

const HEADER_VARIANTS = [
  { value: "mega", label: "Mega menu" },
  { value: "simple", label: "Simple" },
  { value: "centered", label: "Centered" },
];

export default function SiteHeaderDemo() {
  const [variant, setVariant] = useState<SiteHeaderVariant>("mega");
  const [section, setSection] = useState("pricing");
  const [opened, setOpened] = useState("");
  const scroller = useRef<HTMLDivElement>(null);
  return (
    <div className="flex w-full flex-col gap-3">
      <SegmentedControl className="self-start" aria-label="Header layout" size="sm" options={HEADER_VARIANTS} value={variant} onValueChange={(next) => setVariant(next as SiteHeaderVariant)} />
      <div ref={scroller} className="relative h-[440px] overflow-y-auto overflow-x-hidden rounded-panel bg-page kiln-glass-panel shadow-[inset_0_0_0_1px_var(--kiln-line)]">
        <SiteHeader
          variant={variant}
          brand={{ name: "Fieldnote", href: "/", mark: <NotebookPen className="size-5" /> }}
          items={HEADER_ITEMS}
          value={section}
          onValueChange={setSection}
          onNavigate={(destination, event) => {
            event.preventDefault();
            setOpened(destination.label);
          }}
          secondaryAction={{ label: "Sign in", href: "/login" }}
          primaryAction={{ label: "Start free trial", href: "/signup" }}
          scrollContainer={scroller}
        />
        <div className="mx-auto grid max-w-[720px] gap-4 px-6 pb-16 pt-14 text-center">
          <p className="m-0 text-label font-medium text-ink-muted">Pricing</p>
          <p className="m-0 text-display-sm font-semibold leading-9 tracking-[-0.02em] text-ink">Plans that grow with your team</p>
          {[
            ["Starter", "Free for one person and three projects."],
            ["Team", "$9 per member each month for shared planners and unlimited projects."],
            ["Business", "$18 per member each month with single sign-on and audit logs."],
          ].map(([plan, description]) => (
            <div key={plan} className="rounded-panel bg-panel p-6 text-left shadow-resting dark:bg-float">
              <p className="m-0 text-title-sm font-medium text-ink">{plan}</p>
              <p className="m-0 mt-1 text-body text-ink-muted">{description}</p>
            </div>
          ))}
        </div>
      </div>
      <p role="status" className="m-0 min-h-5 px-1 text-label leading-5 text-ink-muted">
        {opened && `Opened ${opened}`}
      </p>
    </div>
  );
}
```

## API

### SiteHeader

`SiteHeader(props: SiteHeaderProps)`. Defaults: `variant = "mega"`, `sticky = true`, `scrollThreshold = 8`, `navLabel = "Main"`, `className = ""`.

```ts
export interface SiteHeaderProps extends Omit<ComponentProps<"header">, "children" | "onChange"> {
  /** "simple": links beside the brand. "centered": links in a capsule in the middle. "mega": items with `links` open a panel. */
  variant?: SiteHeaderVariant;
  /** Your mark and name at the start, e.g. `{ name: "Fieldnote", href: "/", mark: <Logo /> }`. */
  brand?: SiteHeaderBrand;
  /** The top-level destinations, e.g. Product, Resources, Pricing. */
  items: SiteHeaderItem[];
  /** The value of the item that holds the current page (controlled), e.g. "pricing". */
  value?: string;
  /** The current item when uncontrolled. */
  defaultValue?: string;
  /** Called with an item's value when a destination inside it is chosen. */
  onValueChange?: (value: string) => void;
  /** Called for every destination: items, panel links, the brand and actions with an href. Call `event.preventDefault()` to route in your app. */
  onNavigate?: (destination: SiteHeaderDestination, event: MouseEvent<HTMLElement>) => void;
  /** A quiet action before the primary one, e.g. `{ label: "Sign in", href: "/login" }`. Hidden in the narrow layout's bar. */
  secondaryAction?: SiteHeaderAction | null;
  /** The one primary action at the end, e.g. `{ label: "Start free trial", href: "/signup" }`. */
  primaryAction?: SiteHeaderAction | null;
  /** Sticks to the top of its scroll container (default true). */
  sticky?: boolean;
  /** The element that scrolls, when it is not the window. The header turns solid once it scrolls. */
  scrollContainer?: RefObject<HTMLElement | null>;
  /** Pixels of scroll before the background turns solid (default 8). */
  scrollThreshold?: number;
  /** Names the navigation landmark (default "Main"). */
  navLabel?: string;
  /** Replaces the words the header writes itself, e.g. `{ openMenu: "Menü öffnen" }`. */
  labels?: Partial<SiteHeaderLabels>;
}
```

### Types

```ts
export type SiteHeaderVariant = "simple" | "centered" | "mega";

export interface SiteHeaderBrand {
  /** The product name, e.g. "Fieldnote". It also names the home link. */
  name: string;
  /** Where the brand links to, e.g. "/". */
  href?: string;
  /** Your logo before the name, e.g. `<Logo className="size-6" />`. */
  mark?: ReactNode;
}

export interface SiteHeaderLink {
  /** e.g. "Integrations". */
  label: string;
  /** One short line under the label, e.g. "Connect the tools you already use". */
  description?: string;
  /** A 16 px glyph beside the label, e.g. `<Plug />`. */
  icon?: ReactNode;
  /** e.g. "/integrations". Without one the link is a button that only calls `onNavigate`. */
  href?: string;
}

export interface SiteHeaderFeature {
  /** e.g. "What's new in 3.2". */
  title: string;
  /** e.g. "Recurring tasks and a faster inbox." */
  description?: string;
  /** e.g. "/changelog". */
  href?: string;
  /** A picture over the title, e.g. `{ src: "/release.jpg", alt: "The new inbox" }`. */
  image?: { src: string; alt: string };
}

export interface SiteHeaderItem {
  /** Stable id, also what `value` matches, e.g. "product". */
  value: string;
  /** e.g. "Product". */
  label: string;
  /** e.g. "/pricing". Used when the item has no `links` (or the variant is not mega). */
  href?: string;
  /** In the mega variant, the item opens a panel with these links. */
  links?: SiteHeaderLink[];
  /** A highlighted card beside the panel's links, e.g. the latest release. */
  feature?: SiteHeaderFeature;
}

export interface SiteHeaderAction {
  /** e.g. "Start free trial". */
  label: string;
  /** e.g. "/signup". Without one it is a button. */
  href?: string;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
}

export interface SiteHeaderDestination {
  /** What was chosen, e.g. "Integrations". */
  label: string;
  href?: string;
  /** The top-level item it belongs to, e.g. "product". Missing for the brand and the actions. */
  section?: string;
}

/** Every word the header writes itself, for translation. */
export interface SiteHeaderLabels {
  /** Names the menu button while the sheet is closed: "Open menu". */
  openMenu: string;
  /** Names it while the sheet is open: "Close menu". */
  closeMenu: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/blocks/site-header. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/site-header.tsx`.
