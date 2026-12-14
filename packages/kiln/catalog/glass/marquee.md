# Marquee

Liquid Glass theme · Effects · component · ported from beUI (MIT)

An endless scrolling strip of logos or items that pauses on hover, on focus or with its pause button.

```tsx
import { Marquee } from "@kiln/ui/glass";
```

Search words: marquee, logo cloud, ticker, infinite scroll, carousel strip, logo wall, scrolling banner.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
import { Marquee } from "@kiln/ui/glass";
import { Anchor, Gem, Hexagon, Leaf, Mountain, Sun, Waves } from "lucide-react";

/* Marquee: a strip of customer logos that scrolls on its own and pauses on hover, focus or the button. */
const CUSTOMERS = [
  { name: "Lumen Labs", icon: <Sun /> },
  { name: "Fernway", icon: <Leaf /> },
  { name: "Quartzline", icon: <Gem /> },
  { name: "Harbor & Co", icon: <Anchor /> },
  { name: "Hexwork", icon: <Hexagon /> },
  { name: "Tidewater", icon: <Waves /> },
  { name: "Summit Ridge", icon: <Mountain /> },
];

export default function MarqueeDemo() {
  return (
    <div className="flex w-full flex-col gap-3">
      <p className="text-center text-label text-ink-muted">Trusted by teams at</p>
      <Marquee label="Customer logos" duration={28}>
        {CUSTOMERS.map((c) => (
          <span key={c.name} className="flex items-center gap-2 text-body-lg font-medium text-ink-muted [&_svg]:size-5">
            {c.icon}
            {c.name}
          </span>
        ))}
      </Marquee>
    </div>
  );
}
```

## API

### Marquee

A strip of items that scrolls on a seamless loop: logos under a hero, testimonials, a ticker of tags.

`Marquee(props: MarqueeProps)`. Defaults: `direction = "left"`, `duration = 30`, `gap = "2.5rem"`, `pauseOnHover = true`, `fade = true`, `controls = true`, `defaultPaused = false`, `pauseLabel = "Pause scrolling"`, `playLabel = "Resume scrolling"`, `className = ""`.

```ts
export interface MarqueeProps extends Omit<ComponentProps<"div">, "children" | "ref"> {
  /** The items, each one a child: logos, testimonials, tags. Each is wrapped in a list item. */
  children: ReactNode;
  /** Names the strip and its list, e.g. "Teams that ship with us". Read before the items. */
  label: string;
  /** Which way the items travel. "up" and "down" need a height on the marquee. */
  direction?: MarqueeDirection;
  /** Seconds for one full loop, so higher is slower, e.g. 40. */
  duration?: number;
  /** Space between items, and between the repeats, as a CSS length, e.g. "3rem". */
  gap?: string;
  /** Holds the strip still while the pointer is over it, so an item can be read. */
  pauseOnHover?: boolean;
  /** Fades the leading and trailing edges. */
  fade?: boolean;
  /** Shows a Pause and Play button after the strip. Moving content that lasts more than five seconds needs one (WCAG 2.2.2): turn it off only when you offer your own, through `paused`. */
  controls?: boolean;
  /** Whether it is paused, for controlled use. */
  paused?: boolean;
  /** Whether it starts paused, uncontrolled. */
  defaultPaused?: boolean;
  /** Called with the new state when the Pause and Play button is pressed. */
  onPausedChange?: (paused: boolean) => void;
  /** Names the button while the strip moves, e.g. "Pause logos". */
  pauseLabel?: string;
  /** Names the button while the strip is paused, e.g. "Play logos". */
  playLabel?: string;
  ref?: Ref<HTMLDivElement>;
}
```

### Types

```ts
export type MarqueeDirection = "left" | "right" | "up" | "down";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/effects/marquee.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/effects/marquee` in the playground.
