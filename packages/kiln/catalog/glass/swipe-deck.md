# Swipe deck

Liquid Glass theme · Data display · component · ported from Arc (MIT)

A stack of cards you swipe left or right, or decide with buttons and arrow keys, with undo.

```tsx
import { SwipeDeck } from "@kilnui/react/glass";
```

Search words: tinder cards, card stack, swipe cards, triage, like or pass, flashcards.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { SwipeDeck, type SwipeDeckDecision } from "@kilnui/react/glass";
import { Heart, X } from "lucide-react";
import { useState } from "react";

/* Pictures for the media demos, drawn in SVG as data URIs instead of photos: a sky, a sun and three ridges. */
function landscape(sky: number, land: number, width = 1200, height = 800, grey = false) {
  const tone = (l: number, c: number, h: number) => `oklch(${l} ${grey ? 0 : c} ${h})`;
  const ridge = (y: number, rise: number, shift: number) =>
    `M0 ${y} C ${width * (0.2 + shift)} ${y - rise} ${width * (0.4 + shift)} ${y + rise * 0.6} ${width * 0.6} ${y - rise * 0.3} S ${width * 0.9} ${y - rise} ${width} ${y} V ${height} H 0 Z`;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">` +
    `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${tone(0.78, 0.09, sky)}"/><stop offset="1" stop-color="${tone(0.94, 0.05, sky + 40)}"/></linearGradient></defs>` +
    `<rect width="${width}" height="${height}" fill="url(#sky)"/>` +
    `<circle cx="${width * 0.7}" cy="${height * 0.32}" r="${Math.min(width, height) * 0.08}" fill="${tone(0.97, 0.06, 85)}"/>` +
    `<path d="${ridge(height * 0.58, height * 0.12, 0)}" fill="${tone(0.66, 0.08, land)}"/>` +
    `<path d="${ridge(height * 0.7, height * 0.1, 0.08)}" fill="${tone(0.5, 0.08, land + 15)}"/>` +
    `<path d="${ridge(height * 0.82, height * 0.08, -0.06)}" fill="${tone(0.36, 0.06, land + 30)}"/>` +
    `</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/* Swipe deck: triage talk proposals for a meetup, keeping or passing each. */
const TALKS = [
  { id: "t1", label: "Shipping a design system to six teams", speaker: "Noor Haddad", track: "Design", sky: 250, land: 160 },
  { id: "t2", label: "What our on-call rota taught us", speaker: "Felix Brandt", track: "Operations", sky: 20, land: 60 },
  { id: "t3", label: "Typed SQL without an ORM", speaker: "Amara Osei", track: "Backend", sky: 200, land: 120 },
  { id: "t4", label: "Animating with springs, not curves", speaker: "Kenji Mori", track: "Frontend", sky: 300, land: 200 },
  { id: "t5", label: "Accessibility audits on a budget", speaker: "Lucía Ferrer", track: "Design", sky: 80, land: 140 },
];

export default function SwipeDeckDemo() {
  const [decisions, setDecisions] = useState<SwipeDeckDecision[]>([]);
  const kept = decisions.filter((d) => d.direction === "right").length;
  return (
    <div className="flex w-full flex-col items-center gap-3">
      <SwipeDeck
        label="Talk proposals"
        items={TALKS}
        value={decisions}
        onValueChange={setDecisions}
        labels={{ left: "Pass", right: "Keep" }}
        leftIcon={<X />}
        rightIcon={<Heart />}
        renderCard={(talk) => (
          <div className="flex size-full flex-col">
            <img src={landscape(talk.sky, talk.land, 800, 500)} alt="" draggable={false} className="block aspect-[8/5] w-full object-cover" />
            <div className="flex flex-1 flex-col gap-1 p-4">
              <span className="text-caption font-medium uppercase tracking-[0.08em] text-ink-muted">{talk.track}</span>
              <span className="text-title-sm font-medium leading-snug text-ink">{talk.label}</span>
              <span className="mt-auto text-label text-ink-muted">{talk.speaker}</span>
            </div>
          </div>
        )}
      />
      <p className="text-label text-ink-muted">
        {kept} kept · {decisions.length - kept} passed · {TALKS.length - decisions.length} to go
      </p>
    </div>
  );
}
```

## API

### SwipeDeck

`SwipeDeck<T extends SwipeDeckItem>(props: SwipeDeckProps<T>)`. Defaults: `defaultValue = NONE`, `label = "Cards"`, `threshold = 120`, `visible = 3`, `controls = true`, `cardClassName = ""`, `className = ""`.

```ts
export interface SwipeDeckProps<T extends SwipeDeckItem> extends NativeDiv {
  /** Every card, top of the deck first. Decided cards stay in the list and are skipped. */
  items: T[];
  /** The card's face; it fills the card, e.g. a photo with a caption. */
  renderCard: (item: T) => ReactNode;
  /** Decisions so far, oldest first, controlled. */
  value?: SwipeDeckDecision[];
  /** Decisions already made, uncontrolled. */
  defaultValue?: SwipeDeckDecision[];
  /** Called with every decision so far after a swipe, an undo or a reset. */
  onValueChange?: (value: SwipeDeckDecision[]) => void;
  /** Called with the card and its direction when it is thrown. */
  onSwipe?: (item: T, direction: SwipeDeckDirection) => void;
  /** Called with the card and the direction it had gone when Undo brings it back. */
  onUndo?: (item: T, direction: SwipeDeckDirection) => void;
  /** Called when Start over deals every card back. */
  onReset?: () => void;
  /** The action on each side, on the buttons and the stamps that show while dragging, e.g. `{ left: "Skip", right: "Shortlist" }`, and every other word the deck writes itself. */
  labels?: Partial<SwipeDeckLabels>;
  /** Past tense of each action for announcements, e.g. `{ left: "skipped", right: "shortlisted" }`. */
  outcomes?: { left: string; right: string };
  /** Names the deck for screen readers, e.g. "Destinations to review". */
  label?: string;
  /** How far a card must be dragged to go on release, in px. A fast flick needs less. */
  threshold?: number;
  /** Cards drawn in the stack, the top one included. */
  visible?: number;
  /** The Pass, Undo and Keep buttons under the deck. Keys and drags still work without them. */
  controls?: boolean;
  /** Icon on the left button. Defaults to an X. */
  leftIcon?: ReactNode;
  /** Icon on the right button. Defaults to a check. */
  rightIcon?: ReactNode;
  /** Shown once every card is decided. Pass a function to get `reset`, which deals the cards back. */
  empty?: ReactNode | ((reset: () => void) => ReactNode);
  /** Classes for each card's frame, e.g. a different radius. */
  cardClassName?: string;
}
```

### Types

```ts
export type SwipeDeckDirection = "left" | "right";

export interface SwipeDeckItem {
  /** Unique key for the card, also used in `value`. */
  id: string;
  /** A short name for the card, read in its accessible name and announcements, e.g. "Lisbon". */
  label: string;
}

export interface SwipeDeckDecision {
  /** The `id` of the decided card. */
  id: string;
  /** Which way it went. */
  direction: SwipeDeckDirection;
}

/** Every word SwipeDeck writes itself. `{name}` slots are filled in. */
export interface SwipeDeckLabels {
  /** "Pass": the left action, on its button and the stamp that shows while dragging. */
  left: string;
  /** "Keep": the right action. */
  right: string;
  /** "Undo": the button that brings the last card back. */
  undo: string;
  /** "All cards reviewed": the empty deck's heading. */
  allReviewed: string;
  /** "Start over": the empty deck's button. */
  startOver: string;
  /** "card deck": what screen readers call the deck. */
  deck: string;
  /** "{card}, {index} of {count}": a card's name. */
  card: string;
  /** "Drag the top card, or use the left and right arrow keys, to pass or keep it. Backspace undoes the last decision." */
  hint: (actions: { left: string; right: string }) => string;
  /** "{card}: {action}.": announced after a decision, when there are no `outcomes`. */
  decided: string;
  /** "{card} {outcome}.": announced after a decision, with `outcomes`. */
  decidedOutcome: string;
  /** "3 left.": announced after `decided`. */
  remaining: (count: number) => string;
  /** "All cards reviewed.": announced after `decided` for the last card. */
  noneLeft: string;
  /** "{card} restored.": announced after an undo. */
  restored: string;
  /** "All cards are back in the deck.": announced after Start over. */
  dealtBack: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/data-display/swipe-deck. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/data-display/swipe-deck.tsx`.
