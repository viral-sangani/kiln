# Scroll reveal

Liquid Glass theme · Effects · component · ported from Arc (MIT)

Fades and lifts content into place as it scrolls into view, with section titles that blur in, rise, open their letter spacing or wipe in.

```tsx
import { ScrollReveal, ScrollRevealTitle } from "@kiln/ui/glass";
```

Search words: reveal on scroll, animate on scroll, AOS, in view, fade in, scroll animation, intersection observer, section title.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { useRef } from "react";
import { ScrollReveal, ScrollRevealTitle } from "@kiln/ui/glass";
import { ArrowDown, Layers, Lock, Zap } from "lucide-react";

const scrollBox = "relative h-72 overflow-y-auto rounded-panel bg-panel shadow-resting outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";

// ─── Scroll reveal ──────────────────────────────────────────────────────────────────────────────
const FEATURES = [
  { title: "Instant previews", body: "Every branch gets its own link in seconds.", icon: <Zap size={18} /> },
  { title: "Layered reviews", body: "Comments sit on the exact pixel they are about.", icon: <Layers size={18} /> },
  { title: "Locked releases", body: "Nothing ships until two people approve it.", icon: <Lock size={18} /> },
];

export default function ScrollRevealDemo() {
  const box = useRef<HTMLDivElement>(null);
  return (
    <div ref={box} role="region" aria-label="Product tour" tabIndex={0} className={scrollBox}>
      <div className="flex h-56 flex-col items-center justify-center gap-2 px-6 text-center">
        <p className="text-body leading-5 text-ink-muted">Scroll inside this panel</p>
        <ArrowDown size={18} className="text-ink-faint" aria-hidden />
      </div>
      <div className="flex flex-col gap-4 px-5 pb-8">
        <ScrollRevealTitle root={box} text="Everything your team ships, in one place" titleClassName="text-heading font-semibold leading-8 tracking-tight" />
        <div className="grid gap-3 sm:grid-cols-3">
          {FEATURES.map((feature, index) => (
            <ScrollReveal key={feature.title} root={box} delay={index * 0.08} className="rounded-nested bg-inset p-4">
              <span className="text-ink-muted" aria-hidden>
                {feature.icon}
              </span>
              <h3 className="mt-2 text-body font-medium leading-5 text-ink">{feature.title}</h3>
              <p className="mt-1 text-label leading-5 text-ink-muted">{feature.body}</p>
            </ScrollReveal>
          ))}
        </div>
        <ScrollRevealTitle root={box} as="h3" variant="wipe" text="Ready when you are." titleClassName="text-title font-semibold leading-7" />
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

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/effects/scroll-reveal.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/effects/scroll-reveal` in the playground.
