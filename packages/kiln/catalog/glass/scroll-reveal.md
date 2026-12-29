# Scroll reveal

Liquid Glass theme · Effects · recipe · ported from Arc (MIT)

Lifts sections and their titles into place as they scroll into view; use it on long pages so content arrives as the reader gets there.

```tsx
import { ScrollReveal, ScrollRevealTitle } from "@kilnui/react/glass";
```

Search words: reveal on scroll, animate on scroll, AOS, in view, fade in, scroll animation, intersection observer, section title.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { ScrollReveal, ScrollRevealTitle } from "@kilnui/react/glass";
import { Accessibility, Moon, Thermometer } from "lucide-react";
import { useRef } from "react";

/* Scroll reveal: a visit page whose section title and cards rise into place as they scroll into view. */
const TIPS = [
  { title: "Come after dark", body: "Doors open 30 minutes after sunset, so your eyes adjust on the walk up.", icon: <Moon size={18} /> },
  { title: "Dress for outside", body: "The dome is open to the sky and as cold as the hillside.", icon: <Thermometer size={18} /> },
  { title: "Step-free dome", body: "A ramp and a low eyepiece are ready for wheelchair users.", icon: <Accessibility size={18} /> },
];

export default function ScrollRevealDemo() {
  const box = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={box}
      role="region"
      aria-label="Plan your visit"
      tabIndex={0}
      className="@container relative h-72 w-full max-w-2xl overflow-y-auto rounded-panel bg-panel shadow-resting outline-none focus-visible:ring-2 focus-visible:ring-signal"
    >
      <div className="flex flex-col gap-1 p-5">
        <p className="text-caption font-medium uppercase leading-4 tracking-wide text-ink-muted">Plan your visit</p>
        <p className="text-title font-semibold leading-7 text-ink">An evening at Kestrel Ridge</p>
        <p className="text-body leading-5 text-ink-muted">Two hours, three telescopes, one very dark sky.</p>
      </div>
      <div className="flex flex-col gap-4 px-5 pb-8">
        <ScrollRevealTitle root={box} text="Before you come" titleClassName="text-heading font-semibold leading-8 tracking-tight text-ink" />
        <div className="grid gap-3 @xl:grid-cols-3">
          {TIPS.map((tip, index) => (
            <ScrollReveal key={tip.title} root={box} delay={index * 0.08} className="rounded-nested bg-inset p-4">
              <span className="text-ink-muted" aria-hidden>
                {tip.icon}
              </span>
              <h3 className="mt-2 text-body font-medium leading-5 text-ink">{tip.title}</h3>
              <p className="mt-1 text-label leading-5 text-ink-muted">{tip.body}</p>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </div>
  );
}
```

## API

### ScrollReveal

Fades and lifts any block into place as it scrolls into view, sharpening from a soft blur. Content above the viewport
shows at once, focus inside shows it at once, and with reduced motion it is simply there.

`ScrollReveal(props: ScrollRevealProps)`. Defaults: `y = 16`, `blur = 6`, `duration = 0.6`, `delay = 0`, `once = true`, `amount = 0.3`, `className = ""`.

```ts
export interface ScrollRevealProps extends NativeDiv {
  /** What shows as it scrolls in, e.g. a feature card or a row of logos. */
  children: ReactNode;
  /** How far below its place it starts, in px, e.g. 24. */
  y?: number;
  /** How soft it starts, in px, e.g. 4. 0 turns the blur off. */
  blur?: number;
  /** Seconds the reveal takes, e.g. 0.8. */
  duration?: number;
  /** Seconds to wait once it is in view, e.g. 0.1 times its place in a row, to stagger a grid. */
  delay?: number;
  /** Reveal only the first time (default), or hide again when it leaves and reveal on every entry. */
  once?: boolean;
  /** How much of it must show before it reveals, 0 to 1, e.g. 0.5. */
  amount?: number;
  /** A scrolling box to watch instead of the page, e.g. a panel's ref. */
  root?: RefObject<Element | null>;
  ref?: Ref<HTMLDivElement>;
}
```

### ScrollRevealTitle

A section title that reveals itself once it scrolls into view, in one of five styles. Titles already scrolled past
show at once, server-rendered titles appear by themselves if scripts are slow, and with reduced motion the title is
simply there.

`ScrollRevealTitle(props: ScrollRevealTitleProps)`. Defaults: `variant = "blur"`, `as = "h2"`, `titleClassName = ""`, `once = true`, `className = ""`.

```ts
export interface ScrollRevealTitleProps extends NativeDiv {
  /** The title, e.g. "Everything your team ships, in one place". Screen readers read it once, as written. */
  text: string;
  /** How it arrives: "blur" sharpens word by word and suits most headings; "word" and "line" rise out of a clip, for
   *  editorial pages; "tracking" opens tight letter spacing; "wipe" uncovers it left to right through a soft edge. */
  variant?: ScrollRevealTitleVariant;
  /** The heading level, e.g. "h1" for the page title. */
  as?: "h1" | "h2" | "h3" | "h4";
  /** Where the lines break for "line", e.g. ["Everything your team ships,", "in one place"]. Defaults to one line. */
  lines?: string[];
  /** Classes for the heading itself, e.g. "text-display font-semibold". `className` goes on the box around it. */
  titleClassName?: string;
  /** Reveal only the first time (default), or every time it comes back into view. */
  once?: boolean;
  /** A scrolling box to watch instead of the page, e.g. a panel's ref. */
  root?: RefObject<Element | null>;
  ref?: Ref<HTMLDivElement>;
}
```

### Types

```ts
export type ScrollRevealTitleVariant = "blur" | "word" | "line" | "tracking" | "wipe";
```

Live demo: https://kiln.sidemaxx.ing/glass/effects/scroll-reveal. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/effects/scroll-reveal.tsx`.
