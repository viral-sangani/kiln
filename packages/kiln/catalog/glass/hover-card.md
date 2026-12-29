# Hover card

Liquid Glass theme · Overlays · primitive · ported from Arc (MIT)

A rich preview of a person, a link or a repository that opens after a short hover or on keyboard focus.

```tsx
import { HoverCard, HoverCardProfile } from "@kilnui/react/glass";
```

Search words: hover card, profile preview, link preview, user card, mention preview, peek, rich tooltip.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
import { HoverCard, HoverCardProfile } from "@kilnui/react/glass";
import { Clock, Images } from "lucide-react";

/* Hover card: previews of a cataloguer and of a collection in a photograph's caption, from links that still go to
   their full pages. */
const LINK =
  "font-medium text-signal-ink underline-offset-2 outline-none hover:underline focus-visible:rounded-mini focus-visible:ring-2 focus-visible:ring-signal";

export default function HoverCardDemo() {
  return (
    <p className="max-w-md text-body leading-6 text-ink">
      Catalogued by{" "}
      <HoverCard
        content={
          <HoverCardProfile
            name="Rachel Okoro"
            role="Assistant curator, Photographs"
            bio="Numbers and captions the glass negatives. Ask her about the Marsh plates."
            stats={[
              { label: "Records", value: "4,210" },
              { label: "This month", value: 86 },
            ]}
            meta={
              <>
                <Clock aria-hidden /> In the reading room until 16:00
              </>
            }
          />
        }
      >
        <a href="#people/rachel-okoro" className={LINK}>
          Rachel Okoro
        </a>
      </HoverCard>{" "}
      from the{" "}
      <HoverCard
        side="top"
        content={
          <div className="grid gap-2">
            <p className="text-body font-medium text-ink">The Marsh gift</p>
            <p className="text-label leading-5 text-ink-muted">Glass negatives by Edith Marsh and her assistant, given by the family in 1974.</p>
            <p className="flex items-center gap-3 text-caption text-ink-muted">
              <span className="flex items-center gap-1">
                <Images aria-hidden size={12} /> 1,140 plates
              </span>
              <span>1904–1951</span>
              <span>92% scanned</span>
            </p>
          </div>
        }
      >
        <a href="#collections/marsh-gift" className={`${LINK} whitespace-nowrap`}>
          Marsh gift
        </a>
      </HoverCard>
      .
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

Live demo: https://kiln.sidemaxx.ing/glass/overlays/hover-card. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/overlays/hover-card.tsx`.
