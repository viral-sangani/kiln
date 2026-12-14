# Avatar

Liquid Glass theme · Data display · component · ported from UI Stacks (MIT)

A person's photo or initial, or a workspace logo, with an optional presence dot and a grouped form.

```tsx
import { Avatar, AvatarGroup } from "@kiln/ui/glass";
```

Search words: avatar, profile picture, user image, initials, presence, online status.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Avatar, AvatarGroup, Button, type AvatarStatus } from "@kiln/ui/glass";
import { useState } from "react";

// ─── Avatar ─────────────────────────────────────────────────────────────────────────────────────
const PRESENCE: { status: AvatarStatus; label: string }[] = [
  { status: "online", label: "Online" },
  { status: "away", label: "Away" },
  { status: "busy", label: "Busy" },
  { status: "offline", label: "Offline" },
];

const SHARED_WITH = ["Mara Okafor", "Tomas Lindqvist", "Priya Raman", "Jonah Weiss", "Aiko Tanaka", "Luis Ferreira", "Nadia Haddad"];

/** An invented workspace logo: two overlapping discs. */
function HaldenLogo() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden>
      <circle cx="9" cy="12" r="6.5" className="fill-signal" />
      <circle cx="15" cy="12" r="6.5" className="fill-positive" fillOpacity={0.8} />
    </svg>
  );
}

export default function AvatarDemo() {
  const [status, setStatus] = useState<AvatarStatus>("online");
  return (
    <div className="flex w-full flex-col gap-5">
      <div className="flex items-center gap-4">
        <Avatar name="Mara Okafor" size="xl" status={status} />
        <div className="min-w-0">
          <p className="truncate text-body-lg font-medium leading-6 text-ink">Mara Okafor</p>
          <p className="truncate text-label leading-5 text-ink-muted">Product designer · Lisbon</p>
          <div role="group" aria-label="Set status" className="mt-2 flex flex-wrap gap-1">
            {PRESENCE.map((p) => (
              <Button
                key={p.status}
                size="xs"
                variant={p.status === status ? "secondary" : "ghost"}
                aria-pressed={p.status === status}
                onClick={() => setStatus(p.status)}
              >
                {p.label}
              </Button>
            ))}
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-end gap-3 border-t border-line pt-4">
        <Avatar name="Jonah Weiss" size="xs" />
        <Avatar name="Aiko Tanaka" size="sm" status="away" />
        <Avatar name="Luis Ferreira" size="md" />
        <Avatar name="Nadia Haddad" size="lg" status="busy" />
        <Avatar size="lg" aria-label="Guest" />
        <Avatar name="Halden Studio" shape="square" size="lg" logo={<HaldenLogo />} />
        <Avatar name="Design team" shape="square" size="lg" />
      </div>
      <div className="flex items-center justify-between gap-3">
        <span className="text-label leading-5 text-ink-muted">Shared with</span>
        <AvatarGroup people={SHARED_WITH.map((name) => ({ name }))} max={4} />
      </div>
    </div>
  );
}
```

## API

### Avatar

`Avatar(props: AvatarProps)`. Defaults: `size = "md"`, `shape = "circle"`, `className = ""`.

```ts
export interface AvatarProps extends Omit<ComponentProps<"span">, "children"> {
  /** Full name. Gives the one-letter initial, the hue and the accessible name. */
  name?: string;
  /** Photo URL. The initial shows until it loads, and stays if it fails. */
  src?: string;
  /** Replaces the person glyph shown when there is no name or photo. */
  icon?: ReactNode;
  /** A company or workspace logo, centred on a white tile in place of the initial. `name` stays the accessible name. */
  logo?: ReactNode;
  /** 24, 32, 40, 48 and 64 px. */
  size?: AvatarSize;
  /** Circle for people, square for workspaces and teams. */
  shape?: AvatarShape;
  /** Presence dot, cut out of the corner so it reads on any background. */
  status?: AvatarStatus;
}
```

### AvatarGroup

`AvatarGroup(props: AvatarGroupProps)`. Defaults: `size = "sm"`, `max = 4`, `className = ""`.

```ts
export interface AvatarGroupProps extends NativeDiv {
  people: AvatarGroupPerson[];
  size?: AvatarSize;
  /** Faces shown before the +N counter (default 4). */
  max?: number;
}
```

### Types

```ts
export type AvatarSize = "xs" | "sm" | "md" | "lg" | "xl";

export type AvatarShape = "circle" | "square";

export type AvatarStatus = "online" | "away" | "busy" | "offline";

export interface AvatarGroupPerson {
  name: string;
  src?: string;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/data-display/avatar.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/data-display/avatar` in the playground.
