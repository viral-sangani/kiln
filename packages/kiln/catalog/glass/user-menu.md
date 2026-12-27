# User menu

Liquid Glass theme · Navigation · component · ported from Arc (MIT)

The account menu behind a person's photo, with their status, theme switch, shortcuts and sign out.

```tsx
import { UserMenu } from "@kilnui/react/glass";
```

Search words: account menu, profile menu, avatar dropdown, user dropdown, sign out, presence status, top bar.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { UserMenu, type UserMenuItem } from "@kilnui/react/glass";
import { Keyboard, Settings, UserRound } from "lucide-react";
import { useState } from "react";

// Stands in for a network call in these examples.
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// ─── User menu ──────────────────────────────────────────────────────────────────────────────────
const ACCOUNT_ITEMS: UserMenuItem[] = [
  { label: "Profile", icon: <UserRound />, keys: ["⌘", "P"] },
  { label: "Settings", icon: <Settings />, keys: ["⌘", ","] },
  { label: "Keyboard shortcuts", icon: <Keyboard />, keys: ["?"] },
];

export default function UserMenuDemo() {
  const [status, setStatus] = useState<"available" | "busy" | "away">("available");
  return (
    <div className="flex w-full items-center justify-between rounded-panel bg-panel py-2 pl-4 pr-2 shadow-resting">
      <span className="text-body font-medium leading-5 text-ink">Northwind</span>
      <UserMenu
        user={{ name: "Ana Ruiz", email: "ana@northwind.app", plan: "Team" }}
        status={status}
        onStatusChange={setStatus}
        items={ACCOUNT_ITEMS}
        onSignOut={() => wait(1200)}
        signOutKeys={["⇧", "⌘", "Q"]}
        showName
      />
    </div>
  );
}
```

## API

### UserMenu

The account menu behind a person's photo in an app's top bar: an identity header, a short list of destinations with
shortcuts, inline Status and Theme switches, and Sign out. One highlight glides between rows under the pointer and
the keyboard; letters jump to rows. Status and theme keep it open; everything else closes it and returns focus.

`UserMenu(props: UserMenuProps)`. Defaults: `defaultStatus = "available"`, `defaultTheme = "system"`, `showTheme = true`, `items = []`, `align = "end"`, `showName = false`, `defaultOpen = false`, `sheetOnPhones = true`, `className = ""`.

```ts
export interface UserMenuProps extends Omit<ComponentProps<"button">, "children" | "onSelect"> {
  /** Who is signed in. */
  user: UserMenuUser;
  /** Controlled presence; passing `status` or `onStatusChange` shows the dot and the status switch. */
  status?: UserMenuStatus;
  /** The starting presence when uncontrolled. */
  defaultStatus?: UserMenuStatus;
  /** Called with the chosen presence. */
  onStatusChange?: (status: UserMenuStatus) => void;
  /** Controlled theme choice. */
  theme?: UserMenuTheme;
  /** The starting theme choice when uncontrolled. */
  defaultTheme?: UserMenuTheme;
  /** Called with the choice; applying it to the page is up to the app. */
  onThemeChange?: (theme: UserMenuTheme) => void;
  /** Shows the inline Light, Dark and System switch. */
  showTheme?: boolean;
  /** Account destinations; keep it to three or four, e.g. Profile, Settings, Billing. */
  items?: UserMenuItem[];
  /** Signs out; when it returns a promise the row shows progress and the menu closes once it settles. */
  onSignOut?: () => void | Promise<unknown>;
  /** Shortcut keys for sign out, e.g. ["⇧", "⌘", "Q"]. */
  signOutKeys?: string[];
  /** The panel edge that lines up with the trigger. */
  align?: "start" | "center" | "end";
  /** Shows the name and a chevron beside the photo from 640 px up. */
  showName?: boolean;
  /** Controlled open state. */
  open?: boolean;
  /** Starts open, uncontrolled. */
  defaultOpen?: boolean;
  /** Called when the menu opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** Below 640 px the menu rises as a Bottom sheet with larger rows. */
  sheetOnPhones?: boolean;
  /** The words it writes itself, e.g. { signOut: "Se déconnecter" }. Pass `statuses` or `themes` whole. */
  labels?: Partial<UserMenuLabels>;
}
```

### Also exported

```ts
/** Statuses in menu order, with the Avatar dot each one shows. */
const USER_MENU_STATUSES: { value: UserMenuStatus; label: string; dot: AvatarStatus }[] = [
  { value: "available", label: DEFAULT_STATUS_LABELS.available, dot: "online" },
  { value: "busy", label: DEFAULT_STATUS_LABELS.busy, dot: "busy" },
  { value: "away", label: DEFAULT_STATUS_LABELS.away, dot: "away" },
]
```

### Types

```ts
export type UserMenuStatus = "available" | "busy" | "away";

export type UserMenuTheme = "light" | "dark" | "system";

export interface UserMenuUser {
  /** Full name, e.g. "Maya Chen". */
  name: string;
  /** Shown under the name, e.g. "maya@northwind.app". */
  email: string;
  /** A short plan or role chip beside the name, e.g. "Pro". */
  plan?: string;
  /** Portrait URL; initials show without one. */
  avatar?: string;
}

export interface UserMenuItem {
  /** e.g. "Settings". */
  label: string;
  /** A 16 px icon, e.g. <Settings />. */
  icon?: ReactNode;
  /** Shortcut keys shown on the right, e.g. ["⌘", ","]; bind them yourself. */
  keys?: string[];
  /** Runs as the menu closes, with focus already back on the trigger. */
  onSelect?: () => void;
}

/** The words User menu writes itself. */
export interface UserMenuLabels {
  /** Names the status switch. */
  status: string;
  /** Names the theme switch. */
  theme: string;
  /** The presence names, e.g. { available: "Available", busy: "Busy", away: "Away" }. */
  statuses: Record<UserMenuStatus, string>;
  /** The theme names, e.g. { light: "Light", dark: "Dark", system: "System" }. */
  themes: Record<UserMenuTheme, string>;
  /** The sign out row. */
  signOut: string;
  /** The sign out row while it waits. */
  signingOut: string;
  /** Names the trigger, e.g. (name, status) => `Account menu, ${name}, ${status}`; status is there when the dot shows. */
  account: (name: string, status?: string) => string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/navigation/user-menu. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/navigation/user-menu.tsx`.
