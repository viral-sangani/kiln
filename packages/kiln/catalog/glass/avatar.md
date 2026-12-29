# Avatar

Liquid Glass theme · Data display · primitive · ported from UI Stacks (MIT)

A person's photo or initial, or a workspace logo, with a presence dot, and AvatarGroup for overlapping faces with name tags and a count for the rest.

```tsx
import { Avatar, AvatarGroup } from "@kilnui/react/glass";
```

Search words: avatar, profile picture, user image, initials, presence, online status, avatar group, avatar stack, facepile, collaborators, members.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Avatar, AvatarGroup, Button, type AvatarGroupPerson, type AvatarStatus } from "@kilnui/react/glass";
import { useState } from "react";

const PRESENCE: { status: AvatarStatus; label: string }[] = [
  { status: "online", label: "Online" },
  { status: "away", label: "Away" },
  { status: "busy", label: "Busy" },
  { status: "offline", label: "Offline" },
];

// Who is on shift at the seed swap, and what each of them is doing.
const ON_SHIFT: AvatarGroupPerson[] = [
  { id: "odile", name: "Odile Marchetti", meta: "Running the swap table" },
  { id: "kwame", name: "Kwame Asante", meta: "Sorting donated envelopes" },
  { id: "rosa", name: "Rosa Villanueva", meta: "Germination tests" },
  { id: "teodor", name: "Teodor Nilsson", meta: "Labelling squash" },
  { id: "hina", name: "Hina Qureshi", meta: "On break" },
  { id: "bea", name: "Beatriz Okonkwo-Lindgren", meta: "Greenhouse 2" },
];

/** An invented nursery logo: a seedling in a pot. */
function FernwayLogo() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden>
      <path d="M12 13c0-4 2.5-6.5 6-7-0.3 3.6-2.6 6.4-6 7Z" className="fill-positive" />
      <path d="M12 13c0-3-2-5-5-5.5 0.2 3 2 5.2 5 5.5Z" className="fill-positive" fillOpacity={0.7} />
      <path d="M7 14h10l-1.4 6H8.4L7 14Z" className="fill-caution" />
    </svg>
  );
}

export default function AvatarDemo() {
  const [status, setStatus] = useState<AvatarStatus>("online");
  const [others, setOthers] = useState<AvatarGroupPerson[] | null>(null);
  return (
    <div className="flex w-full flex-col gap-5">
      <div className="flex items-center gap-4">
        <Avatar name="Odile Marchetti" size="xl" status={status} />
        <div className="min-w-0">
          <p className="truncate text-body-lg font-medium leading-6 text-ink">Odile Marchetti</p>
          <p className="truncate text-label leading-5 text-ink-muted">Propagation lead · Greenhouse 2</p>
          <div role="group" aria-label="Set status" className="mt-2 flex flex-wrap gap-1">
            {PRESENCE.map((p) => (
              <Button key={p.status} size="xs" variant={p.status === status ? "secondary" : "ghost"} aria-pressed={p.status === status} onClick={() => setStatus(p.status)}>
                {p.label}
              </Button>
            ))}
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-end gap-1.5 border-t border-line pt-4 @md:gap-3">
        <Avatar name="Kwame Asante" size="xs" />
        <Avatar name="Rosa Villanueva" size="sm" status="away" />
        <Avatar name="Teodor Nilsson" size="md" />
        <Avatar name="Hina Qureshi" size="lg" status="busy" />
        <Avatar size="lg" aria-label="Walk-in visitor" />
        <Avatar name="Fernway Nursery" shape="square" size="md" logo={<FernwayLogo />} />
        <Avatar name="Seed library" shape="square" size="md" />
      </div>
      <div className="flex flex-col gap-2 border-t border-line pt-4">
        <div className="flex items-center justify-between gap-3">
          <span className="text-label leading-5 text-ink-muted">On shift at the seed swap</span>
          <AvatarGroup people={ON_SHIFT} max={4} labels={{ people: "{count} volunteers on shift" }} onMoreClick={(hidden) => setOthers((open) => (open ? null : hidden))} />
        </div>
        {others && (
          <ul aria-label="Also on shift" className="flex flex-col gap-1.5 rounded-control bg-inset px-3 py-2.5">
            {others.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 text-label leading-5">
                <span className="min-w-0 truncate text-ink">{p.name}</span>
                <span className="shrink-0 text-ink-muted">{p.meta}</span>
              </li>
            ))}
          </ul>
        )}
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

Overlapping faces for the people on a page or a record, with a name tag on hover or focus and a count for the rest.
The faces are one Tab stop that the arrow keys walk; with `onPersonClick` and `onMoreClick` they are buttons.

`AvatarGroup(props: AvatarGroupProps)`. Defaults: `size = "sm"`, `max = 4`, `spread = true`, `className = ""`.

```ts
export interface AvatarGroupProps extends NativeDiv {
  /** The people, in the order their faces show. */
  people: AvatarGroupPerson[];
  /** Each face's size: 24, 32, 40, 48 or 64 px (default "sm", 32). */
  size?: AvatarSize;
  /** Faces before the +N chip (default 4). One extra person shows as a face, not as "+1". */
  max?: number;
  /** Hovering or focusing the group fans the faces apart a little (default true). */
  spread?: boolean;
  /** Turns each face into a button, called with that person. */
  onPersonClick?: (person: AvatarGroupPerson) => void;
  /** Turns the +N chip into a button, called with the people it hides. */
  onMoreClick?: (hidden: AvatarGroupPerson[]) => void;
  /** Replace any built-in string, e.g. for another language. The group's name defaults to "5 people". */
  labels?: Partial<typeof avatarGroupLabels>;
}
```

### Also exported

```ts
/** Every string the group writes itself. `{count}` and `{names}` are filled in. */
const avatarGroupLabels = {
  people: "{count} people",
  person: "1 person",
  more: "{count} more",
  moreNames: "{count} more: {names}",
  andMore: "{names} and {count} more",
}
```

### Types

```ts
export type AvatarSize = "xs" | "sm" | "md" | "lg" | "xl";

export type AvatarShape = "circle" | "square";

export type AvatarStatus = "online" | "away" | "busy" | "offline";

export interface AvatarGroupPerson {
  /** Stable key; the name is used when it is missing. */
  id?: string;
  /** Full name, e.g. "Odile Marchetti". */
  name: string;
  /** Photo URL. The initial shows until it loads, and stays if it fails. */
  src?: string;
  /** A second line in the name tag, such as "Propagation" or "Editing". */
  meta?: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/data-display/avatar. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/data-display/avatar.tsx`.
