# Spinner

Liquid Glass theme · Feedback · component · ported from beUI (MIT)

A loading indicator in twelve styles, from a plain ring to braille glyphs and orbiting dots, announced as a status.

```tsx
import { Spinner } from "@kiln/ui/glass";
```

Search words: spinner, loader, loading indicator, busy, activity indicator, progress circle.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
import { Spinner, type SpinnerVariant } from "@kiln/ui/glass";

/* Spinner: every style, each with its own label. */
const SPINNERS: SpinnerVariant[] = ["ring", "dots", "bars", "dot-matrix", "dither", "glyphs", "morph", "comet", "scramble", "metaballs", "newton", "helix"];

export default function SpinnerDemo() {
  return (
    <div className="flex w-full flex-col gap-5">
      <ul className="grid grid-cols-3 gap-3 sm:grid-cols-6">
        {SPINNERS.map((variant) => (
          <li key={variant} className="flex flex-col items-center gap-2 rounded-nested bg-inset px-2 py-3">
            <span className="grid h-10 place-items-center">
              <Spinner variant={variant} size="lg" tone="neutral" label={`Loading, ${variant} style`} />
            </span>
            <span className="text-caption text-ink-muted">{variant}</span>
          </li>
        ))}
      </ul>
      <div className="flex items-center gap-3 text-body text-ink-muted">
        <Spinner size="sm" tone="accent" label="" />
        Syncing 24 files…
      </div>
    </div>
  );
}
```

## API

### Spinner

A loading indicator for work of unknown length: a ring by default, or one of eleven other loops.

`Spinner(props: SpinnerProps)`. Defaults: `variant = "ring"`, `size = "md"`, `tone = "current"`, `speed = 1`, `glyphs = "braille"`, `word = "LOADING"`, `label = "Loading"`, `className = ""`.

```ts
export interface SpinnerProps extends Omit<ComponentProps<"span">, "children" | "ref"> {
  /** The animation: "ring" (the default), "dots", "bars", "dot-matrix", "dither", "glyphs" (a terminal-style character loop), "morph", "comet", "scramble", "metaballs", "newton" or "helix". */
  variant?: SpinnerVariant;
  /** 16, 20, 24, 32 or 48 px ("xs" to "xl"), or a number of px, e.g. 64. Everything scales from it. */
  size?: SpinnerSize | number;
  /** "current" follows the text colour (inside a button, say), "neutral" is muted ink, "accent" the signal colour, "ai" for model activity. */
  tone?: SpinnerTone;
  /** Seconds per cycle, e.g. 0.8 for a quicker beat. Default 1. */
  speed?: number;
  /** Which characters the "glyphs" variant cycles through. */
  glyphs?: SpinnerGlyphs;
  /** The word "scramble" resolves to, e.g. "SYNCING". */
  word?: string;
  /**
   * Read by screen readers, e.g. "Loading invoices". Pass "" when the spinner sits in a control that already says it
   * is busy (a button with aria-busy, say): it is then decorative.
   */
  label?: string;
  ref?: Ref<HTMLSpanElement>;
}
```

### Types

```ts
export type SpinnerVariant = "ring" | "dots" | "bars" | "dot-matrix" | "dither" | "glyphs" | "morph" | "comet" | "scramble" | "metaballs" | "newton" | "helix";

export type SpinnerSize = "xs" | "sm" | "md" | "lg" | "xl";

export type SpinnerTone = "current" | "neutral" | "accent" | "ai";

export type SpinnerGlyphs = "braille" | "dots" | "line" | "blocks" | "bounce";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/feedback/spinner.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/feedback/spinner` in the playground.
