# Expandable tabs

Liquid Glass theme · Navigation · component · ported from beUI (MIT)

A bottom tab bar whose tabs open a panel that grows out of the bar, as on a phone.

```tsx
import { ExpandableTabs } from "@kiln/ui/glass";
```

Search words: tab bar, bottom navigation, morphing tabs panel, expanding tabs, mobile nav, popover tabs.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
import { Avatar } from "@kiln/ui/glass";
import { ExpandableTabs, type ExpandableTabsItem } from "@kiln/ui/glass";
import { Bell, Home, Search, User } from "lucide-react";

/* Expandable tabs: a bottom bar whose tab opens a panel above it, morphing out of the bar. */
const PHONE_TABS: ExpandableTabsItem[] = [
  {
    id: "home",
    label: "Home",
    icon: <Home />,
    content: (
      <div className="w-64">
        <p className="text-body font-medium text-ink">Good morning</p>
        <p className="mt-1 text-label text-ink-muted">3 meetings today, the first at 10:30.</p>
      </div>
    ),
  },
  {
    id: "search",
    label: "Search",
    icon: <Search />,
    content: (
      <div className="w-64">
        <p className="text-caption font-medium text-ink-muted">Recent</p>
        <ul className="mt-2 flex flex-col gap-1.5 text-body text-ink">
          <li>Quarterly report</li>
          <li>Team offsite</li>
          <li>Logo files</li>
        </ul>
      </div>
    ),
  },
  {
    id: "alerts",
    label: "Alerts",
    icon: <Bell />,
    content: (
      <div className="w-72">
        <p className="text-body text-ink">
          <span className="font-medium">Omar</span> <span className="text-ink-muted">assigned you Fix the sign-up form.</span>
        </p>
        <p className="mt-2 text-body text-ink">
          <span className="font-medium">Build 512</span> <span className="text-ink-muted">passed on main.</span>
        </p>
      </div>
    ),
  },
  {
    id: "profile",
    label: "Profile",
    icon: <User />,
    content: (
      <div className="flex w-60 items-center gap-3">
        <Avatar name="Jamie Rivera" size="md" />
        <div>
          <p className="text-body font-medium text-ink">Jamie Rivera</p>
          <p className="text-label text-ink-muted">Product design</p>
        </div>
      </div>
    ),
  },
];

export default function ExpandableTabsDemo() {
  return (
    <div className="flex min-h-72 w-full items-end justify-center">
      <ExpandableTabs aria-label="App sections" items={PHONE_TABS} />
    </div>
  );
}
```

## API

### ExpandableTabs

A small bar of icon tabs; opening one names it and grows a panel out above the bar, and the panel closes again on
a second press, Escape or a press outside. For quick panels over a page: a mini inbox, a player, filters.

`ExpandableTabs(props: ExpandableTabsProps)`. Defaults: `defaultValue = null`, `"aria-label" = "Tabs"`, `className = ""`.

```ts
export interface ExpandableTabsProps extends NativeDiv {
  /** The tabs, each with an icon, a label and a panel. */
  items: ExpandableTabsItem[];
  /** The open tab's id, or null for the bar alone, when you control it. */
  value?: string | null;
  /** The tab open at first when uncontrolled. Default: none, the bar alone. */
  defaultValue?: string | null;
  /** Called with a tab's id when it opens, and with null when the panel closes. */
  onValueChange?: (value: string | null) => void;
  /** Names the tab list, e.g. "Quick panels". */
  "aria-label"?: string;
}
```

### Types

```ts
export interface ExpandableTabsItem {
  /** Unique key, used in `value`, e.g. "inbox". */
  id: string;
  /** Shown beside the icon while the tab is open, and always its accessible name, e.g. "Inbox". */
  label: string;
  /** A 16 px glyph shown at all times, e.g. `<Inbox />`. */
  icon: ReactNode;
  /** The panel that grows out above the bar while this tab is open. */
  content: ReactNode;
  /** Greys the tab out and skips it with the arrow keys. */
  disabled?: boolean;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/navigation/expandable-tabs.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/navigation/expandable-tabs` in the playground.
