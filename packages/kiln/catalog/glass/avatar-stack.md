# Avatar stack

Liquid Glass theme · Data display · component · ported from UI Stacks (MIT)

Overlapping faces for the people on a page, with name tags on hover and a count for the rest.

```tsx
import { AvatarStack } from "@kiln/ui/glass";
```

Search words: avatar group, facepile, collaborators, people, overlapping avatars, members.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { AvatarStack, type AvatarStackPerson } from "@kiln/ui/glass";
import { useState } from "react";

/** The card most of these demos sit on, the way they would in an app. */
const panel = "w-full rounded-panel bg-panel p-4 shadow-resting";

// ─── Avatar stack ───────────────────────────────────────────────────────────────────────────────
const IN_DOCUMENT: AvatarStackPerson[] = [
  { id: "mara", name: "Mara Okafor", meta: "Editing" },
  { id: "tomas", name: "Tomas Lindqvist", meta: "Viewing" },
  { id: "priya", name: "Priya Raman", meta: "Commenting" },
  { id: "jonah", name: "Jonah Weiss", meta: "Viewing" },
  { id: "aiko", name: "Aiko Tanaka", meta: "Viewing" },
  { id: "luis", name: "Luis Ferreira", meta: "Idle for 4 min" },
  { id: "nadia", name: "Nadia Haddad", meta: "Owner" },
];

const REVIEWERS: AvatarStackPerson[] = [{ name: "Priya Raman" }, { name: "Elif Demir" }, { name: "Jonah Weiss" }];

export default function AvatarStackDemo() {
  const [following, setFollowing] = useState<AvatarStackPerson | null>(null);
  const [others, setOthers] = useState<AvatarStackPerson[] | null>(null);
  return (
    <div className={panel}>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-body font-medium leading-5 text-ink">Q4 pricing review</p>
          <p className="text-caption leading-4 text-ink-muted">Edited 2 min ago</p>
        </div>
        <AvatarStack
          people={IN_DOCUMENT}
          aria-label={`${IN_DOCUMENT.length} people in this document`}
          onPersonClick={(person) => setFollowing((now) => (now?.id === person.id ? null : person))}
          onMoreClick={(hidden) => setOthers((open) => (open ? null : hidden))}
        />
      </div>
      {others && (
        <ul aria-label="Also in this document" className="mt-3 flex flex-col gap-1.5 rounded-control bg-inset px-3 py-2.5">
          {others.map((p) => (
            <li key={p.id ?? p.name} className="flex items-center justify-between gap-3 text-label leading-5">
              <span className="truncate text-ink">{p.name}</span>
              <span className="shrink-0 text-ink-muted">{p.meta}</span>
            </li>
          ))}
        </ul>
      )}
      <p role="status" className="mt-3 rounded-control bg-inset px-3 py-2 text-label leading-5 text-ink-muted">
        {following ? (
          <>
            Following <span className="font-medium text-ink">{following.name}</span>. Select the same face again to stop.
          </>
        ) : (
          "Select a face to follow that person around the document."
        )}
      </p>
      <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-3">
        <span className="text-label leading-5 text-ink-muted">Reviewers</span>
        <AvatarStack people={REVIEWERS} size={24} aria-label="3 reviewers" />
      </div>
    </div>
  );
}
```

## API

### AvatarStack

`AvatarStack(props: AvatarStackProps)`. Defaults: `max = 4`, `size = 32`, `spread = true`, `className = ""`.

```ts
export interface AvatarStackProps {
  people: AvatarStackPerson[];
  /** Faces before the +N chip (4). One extra person shows as a face, not as “+1”. */
  max?: number;
  /** 24, 32 or 40 px. */
  size?: AvatarStackSize;
  /** Hovering or focusing the stack fans the faces apart a little. */
  spread?: boolean;
  /** Turns each face into a button; the +N chip calls it with the hidden people. */
  onPersonClick?: (person: AvatarStackPerson) => void;
  onMoreClick?: (hidden: AvatarStackPerson[]) => void;
  /** Accessible name of the group; defaults to “5 people”. */
  "aria-label"?: string;
  className?: string;
}
```

### Types

```ts
export type AvatarStackSize = 24 | 32 | 40;

export interface AvatarStackPerson {
  /** Stable key; the name is used when it is missing. */
  id?: string;
  name: string;
  /** Photo URL. The one-letter initial shows until it loads, and stays if it fails. */
  src?: string;
  /** A second line in the tooltip, such as “Editing” or “Owner”. */
  meta?: string;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/data-display/avatar-stack.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/data-display/avatar-stack` in the playground.
