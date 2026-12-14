# Testimonial wall

Liquid Glass theme · Marketing · component · ported from UI Stacks (MIT)

Columns of short quotes drifting at their own pace, held while pointed at, with a pause button.

```tsx
import { TestimonialWall } from "@kiln/ui/glass";
```

Search words: testimonials, reviews, social proof, quotes, marquee, customer love.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
import { TestimonialWall, type WallQuote } from "@kiln/ui/glass";

// ─── Testimonial wall ───────────────────────────────────────────────────────────────────────────
// Invented people at invented companies.
const QUOTES: WallQuote[] = [
  { quote: "We replaced three in-house button sets with Kiln in a week. Nobody has asked for the old ones back.", name: "Marisol Quennell", role: "Head of design", company: "Paper Heron" },
  { quote: "Dark mode used to be a quarter-long project for us. With Kiln's tokens it took one afternoon.", name: "Tobiah Lindqvist-Okoro", role: "Frontend engineer", company: "Otterbyte" },
  { quote: "The charts read our data colours out of the box, so the dashboard finally matches the rest of the app.", name: "Ingrid Valcourt", role: "Product designer", company: "Saltglass" },
  { quote: "Reduced motion is handled in every component. That alone took weeks off our accessibility audit.", name: "Hana Rietveld-Sato", role: "Accessibility lead", company: "Kitewing" },
  { quote: "Designers name a token and engineers use the same word. Reviews got shorter overnight.", name: "Ottilie Brannagh", role: "Design systems lead", company: "Mossgrove Labs" },
  { quote: "I shipped our whole launch site on Kiln's blocks two days early, which never happens.", name: "Ruben Achterhof", role: "Founder", company: "Tinlantern" },
  { quote: "Keyboard support is not an afterthought here. Arrow keys, Home and End just work.", name: "Lior Castellane", role: "Staff engineer", company: "Bramblecode" },
  { quote: "Upgrading from 1.x took a single pull request and one coffee.", name: "Devan Ashworth-Pike", role: "CTO", company: "Quillnote" },
  { quote: "The playground is our living spec. Product managers link to it from every ticket.", name: "Amara Thistlewood", role: "Engineering manager", company: "Copperleaf Freight" },
];

export default function TestimonialWallExample() {
  return <TestimonialWall aria-label="What teams say about Kiln" quotes={QUOTES} height={380} />;
}
```

## API

### TestimonialWall

A masonry wall of short customer quotes in columns that drift slowly, each at its own pace and in alternating
directions, looping without a seam. Pointing at the wall or focusing inside it eases the drift to a stop, and the
corner button pauses it for good. Reduced motion shows a still wall.

`TestimonialWall(props: TestimonialWallProps)`. Defaults: `height = 520`, `speed = 18`, `paused = false`, `showControl = true`, `"aria-label" = "What customers say"`, `className = ""`.

```ts
export interface TestimonialWallProps {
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
  /** An accessible name for the wall. Default "What customers say". */
  "aria-label"?: string;
  className?: string;
}
```

### Types

```ts
export interface WallQuote {
  /** The words only; the card adds the curly quotes. Keep it to two or three lines. */
  quote: string;
  name: string;
  /** Job title, e.g. "Design lead". */
  role?: string;
  /** Company name as plain text. */
  company?: string;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/marketing/testimonial-wall.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/marketing/testimonial-wall` in the playground.
