# Testimonial wall

Liquid Glass theme · Marketing · component · based on UI Stacks (MIT)

Columns of short quotes from real customers drifting at their own pace, held while pointed at, with a pause button.

```tsx
import { TestimonialWall, testimonialWallLabels } from "@kiln/ui/glass";
```

Search words: testimonials, reviews, social proof, quotes, marquee, customer love.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { TestimonialWall, type WallQuote } from "@kiln/ui/glass";

// What neighbours and regulars say about the village bakery, in their own words.
const QUOTES: WallQuote[] = [
  { quote: "The rye is the only bread my dad will eat now. I order two on Thursday and drop one round to him.", name: "Ruth A.", role: "Lives on Church Row" },
  { quote: "I used to queue at seven on Saturdays. Now I order on Friday night and the bag is waiting with my name on it.", name: "Owen", role: "Neighbour" },
  { quote: "They'd sold out of sourdough before I'd even asked, so they kept one back for me the next week.", name: "Priya S.", role: "Runs the flower stall" },
  { quote: "My kids call the cinnamon knots Saturday buns. I set them as a weekly order so I never forget.", name: "Joe M.", role: "Parent at the primary school" },
  { quote: "Our loaves arrive at half six. In three years they've been late once, and that was the snow.", name: "Hannah and Carl", role: "The Corner Café" },
  { quote: "I can't eat wheat, and the shop page says exactly what goes into everything. That's rarer than it should be.", name: "Miriam T.", role: "Neighbour" },
  { quote: "I ordered my mum's birthday cake from Leeds. She said it tasted like the ones from when she was little.", name: "Aisha K.", role: "Moved away, still orders" },
  { quote: "They know I like my loaf well done. There's a box for that on the order form now, too.", name: "Frank", role: "Neighbour since 1971" },
  { quote: "Mostly I just like walking past at five in the morning when the lights are on.", name: "Sam O.", role: "Postman" },
];

export default function TestimonialWallExample() {
  return <TestimonialWall quotes={QUOTES} height={380} labels={{ region: "What neighbours say" }} />;
}
```

## API

### TestimonialWall

A masonry wall of short customer quotes in columns that drift slowly, each at its own pace and in alternating
directions, looping without a seam. Pointing at the wall or focusing inside it eases the drift to a stop, and the
corner button pauses it for good. Reduced motion shows a still wall.

`TestimonialWall(props: TestimonialWallProps)`. Defaults: `height = 520`, `speed = 18`, `paused = false`, `showControl = true`, `className = ""`.

```ts
export interface TestimonialWallProps extends Omit<ComponentProps<"section">, "children"> {
  /** The quotes, dealt into columns in order. */
  quotes: WallQuote[];
  /** Columns; by default 3 on wide containers, 2 from 440 px, 1 below. */
  columns?: number;
  /** Visible height of the wall in px. Default 520. Give each column enough quotes to fill it. */
  height?: number;
  /** Drift speed in px per second. Default 18. Columns run a little faster or slower and alternate direction. */
  speed?: number;
  /** Holds the wall still (also under reduced motion). */
  paused?: boolean;
  /** The small pause and play button in the corner. Default true. */
  showControl?: boolean;
  /** Replace any built-in word. */
  labels?: Partial<TestimonialWallLabels>;
}
```

### Also exported

```ts
/** Every word the wall writes itself. */
const testimonialWallLabels = {
  /** The wall's name, unless `aria-label` says. */
  region: "What customers say",
  play: "Play the wall",
  pause: "Pause the wall",
}
```

### Types

```ts
export interface WallQuote {
  /** The words only; the card adds the curly quotes. Keep it to two or three lines. */
  quote: string;
  /** Who said it, as they agreed to be named. */
  name: string;
  /** Who they are, e.g. "Neighbour" or "Runs the café on Mill Lane". */
  role?: string;
  /** Where they are from or work, as plain text. */
  company?: string;
}

export type TestimonialWallLabels = typeof testimonialWallLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/marketing/testimonial-wall. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/marketing/testimonial-wall.tsx`.
