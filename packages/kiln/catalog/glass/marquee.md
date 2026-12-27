# Marquee

Liquid Glass theme · Effects · component · ported from beUI (MIT)

Scrolls a strip of logos or short items without end, with a pause button; use it for a logo wall or a live ticker.

```tsx
import { Marquee } from "@kilnui/react/glass";
```

Search words: marquee, logo cloud, ticker, infinite scroll, carousel strip, logo wall, scrolling banner.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
import { Marquee } from "@kilnui/react/glass";
import { CloudMoon, Eye, Moon, Orbit, Satellite, Sunset, Wind } from "lucide-react";

/* Marquee: tonight's conditions on a strip that scrolls by itself and pauses on hover, on focus or with its button. */
const CONDITIONS = [
  { label: "Sunset 18:12", icon: <Sunset /> },
  { label: "Moon 31%, sets 22:40", icon: <Moon /> },
  { label: "Seeing 4 of 5", icon: <Eye /> },
  { label: "Cloud 8%", icon: <CloudMoon /> },
  { label: "Wind 9 km/h", icon: <Wind /> },
  { label: "ISS pass 21:47", icon: <Satellite /> },
  { label: "Jupiter high at 23:05", icon: <Orbit /> },
];

export default function MarqueeDemo() {
  return (
    <div className="flex w-full flex-col gap-3">
      <p className="text-center text-label text-ink-muted">Tonight at Kestrel Ridge</p>
      <Marquee label="Tonight's conditions" duration={32}>
        {CONDITIONS.map((c) => (
          <span key={c.label} className="flex items-center gap-2 text-body font-medium text-ink-muted [&_svg]:size-4">
            {c.icon}
            {c.label}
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

Live demo: https://kiln.sidemaxx.ing/glass/effects/marquee. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/effects/marquee.tsx`.
