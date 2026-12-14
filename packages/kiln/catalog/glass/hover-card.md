# Hover card

Liquid Glass theme · Overlays · component · ported from Arc (MIT)

A rich preview of a person, a link or a repository that opens after a short hover or on keyboard focus.

```tsx
import { HoverCard, HoverCardProfile } from "@kiln/ui/glass";
```

Search words: hover card, profile preview, link preview, user card, mention preview, peek, rich tooltip.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
import { HoverCard, HoverCardProfile } from "@kiln/ui/glass";
import { MapPin, Star } from "lucide-react";

/* Hover card: previews of a person and of a repository, from links that still go to the full pages. */
export default function HoverCardDemo() {
  return (
    <p className="max-w-md text-body leading-6 text-ink">
      Approved by{" "}
      <HoverCard
        content={
          <HoverCardProfile
            name="Ines Okafor"
            role="Product designer, Payments"
            bio="Leads the checkout redesign. Ask her about the refund flows."
            stats={[
              { label: "Reviews", value: 128 },
              { label: "Projects", value: 9 },
            ]}
            meta={
              <>
                <MapPin aria-hidden /> Lisbon · 14:20 local time
              </>
            }
          />
        }
      >
        <a href="#people/ines-okafor" className="font-medium text-signal-ink underline-offset-2 outline-none hover:underline focus-visible:rounded-mini focus-visible:ring-2 focus-visible:ring-signal">
          @ines.okafor
        </a>
      </HoverCard>{" "}
      after the tests in{" "}
      <HoverCard
        side="top"
        content={
          <div className="grid gap-2">
            <p className="text-body font-medium text-ink">northwind/ledger</p>
            <p className="text-label leading-5 text-ink-muted">Double-entry accounting for small teams, with bank sync and monthly closes.</p>
            <p className="flex items-center gap-3 text-caption text-ink-muted">
              <span>TypeScript</span>
              <span className="flex items-center gap-1">
                <Star aria-hidden size={12} /> 2.4k
              </span>
              <span>Updated 3 days ago</span>
            </p>
          </div>
        }
      >
        <a href="#repos/northwind-ledger" className="font-medium text-signal-ink underline-offset-2 outline-none hover:underline focus-visible:rounded-mini focus-visible:ring-2 focus-visible:ring-signal">
          northwind/ledger
        </a>
      </HoverCard>{" "}
      passed.
    </p>
  );
}
```

## API

### HoverCard

A rich preview of a person, a link or a repository that opens after a short hover or on keyboard focus, for
mentions, avatars and references where a click should stay free for navigation. It stays open while the pointer
travels into it and closes on leave or Escape. It never opens on touch, and screen readers hear it only as a
description, so it is never the only way to reach the information: the trigger should lead to the full page.
Other div props, such as className, go to the card.

`HoverCard(props: HoverCardProps)`. Defaults: `side = "bottom"`, `align = "center"`, `openDelay = 500`, `closeDelay = 140`, `defaultOpen = false`, `width = 296`, `disabled = false`, `className = ""`.

```ts
export interface HoverCardProps extends NativeDiv {
  /** The trigger: a link or a button that works on its own, e.g. <a href="/people/ines">@ines</a>. It gets
   *  aria-describedby while the card shows. */
  children: ReactElement<HTMLAttributes<HTMLElement> & { ref?: Ref<HTMLElement> }>;
  /** The preview, read-only: HoverCardProfile for a person, or any summary of a link or a repository. */
  content: ReactNode;
  /** Which side of the trigger it opens on. It flips when there is no room. */
  side?: HoverCardSide;
  /** Which edge of the trigger it lines up with. */
  align?: HoverCardAlign;
  /** Milliseconds of hover before the first card opens. */
  openDelay?: number;
  /** Milliseconds of grace after the pointer leaves, so it can travel into the card. */
  closeDelay?: number;
  /** Controlled open state. */
  open?: boolean;
  /** Starting open state when uncontrolled. */
  defaultOpen?: boolean;
  /** Called when it opens or closes, e.g. setOpen. */
  onOpenChange?: (open: boolean) => void;
  /** Card width in px. */
  width?: number;
  /** Stops it opening. */
  disabled?: boolean;
}
```

### HoverCardProfile

A person preview for HoverCard: portrait, name, role, a short bio, a few numbers and a footer line.

`HoverCardProfile(props: HoverCardProfileProps)`. Defaults: `stats = []`, `className = ""`.

```ts
export interface HoverCardProfileProps extends Omit<ComponentProps<"div">, "children" | "role"> {
  /** The person's name, e.g. "Ines Okafor". */
  name: string;
  /** Role and team, e.g. "Product designer, Payments". */
  role?: string;
  /** A portrait URL. Initials show without one. */
  src?: string;
  /** A sentence or two about them. */
  bio?: string;
  /** A few numbers, e.g. [{ label: "Reviews", value: 128 }]. */
  stats?: HoverCardStat[];
  /** A quiet footer line, e.g. "Lisbon · 14:20 local time". */
  meta?: ReactNode;
}
```

### Types

```ts
export type HoverCardSide = "top" | "right" | "bottom" | "left";

export type HoverCardAlign = "start" | "center" | "end";

export interface HoverCardStat {
  /** What it counts, e.g. "Reviews". */
  label: string;
  /** The number, e.g. 128 or "4.2k". */
  value: string | number;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/overlays/hover-card.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/overlays/hover-card` in the playground.
