# Spinner

Liquid Glass theme · Feedback · component · ported from beUI (MIT)

A loading indicator in five styles: a ring, dots, bars, a dot matrix, or the braille glyphs of a command line, announced as a status.

```tsx
import { Spinner } from "@kilnui/react/glass";
```

Search words: loader, loading indicator, busy, activity indicator, progress circle, loading dots, braille.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
import { Spinner, type SpinnerVariant } from "@kilnui/react/glass";

/* Spinner: every style, each with its own label. */
const SPINNERS: SpinnerVariant[] = ["ring", "dots", "bars", "dot-matrix", "glyphs"];

export default function SpinnerDemo() {
  return (
    <div className="flex w-full flex-col gap-5">
      <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5">
        {SPINNERS.map((variant) => (
          <li key={variant} className="flex flex-col items-center gap-2 rounded-nested bg-panel px-2 py-4">
            <span className="grid h-10 place-items-center">
              <Spinner variant={variant} size="lg" tone="neutral" label={`Loading, ${variant} style`} />
            </span>
            <span className="text-caption text-ink-muted">{variant}</span>
          </li>
        ))}
      </ul>
      <div className="flex items-center gap-3 text-body text-ink-muted">
        <Spinner size="sm" tone="accent" label="" />
        Sending your order…
      </div>
    </div>
  );
}
```

## API

### Spinner

A loading indicator for work of unknown length: a ring by default, or dots, bars, a dot matrix or terminal glyphs.

`Spinner(props: SpinnerProps)`. Defaults: `variant = "ring"`, `size = "md"`, `tone = "current"`, `speed = 1`, `glyphs = "braille"`, `label = "Loading"`, `className = ""`.

```ts
export interface SpinnerProps extends Omit<ComponentProps<"span">, "children" | "ref"> {
  /** The animation: "ring" (the default), "dots", "bars", "dot-matrix", or "glyphs" (a character loop, as command-line AI agents show). */
  variant?: SpinnerVariant;
  /** 16, 20, 24, 32 or 48 px ("xs" to "xl"), or a number of px, e.g. 64. Everything scales from it. */
  size?: SpinnerSize | number;
  /** "current" follows the text colour (inside a button, say), "neutral" is muted ink, "accent" the signal colour, "ai" for model activity. */
  tone?: SpinnerTone;
  /** Seconds per cycle, e.g. 0.8 for a quicker beat. Default 1. */
  speed?: number;
  /** Which characters the "glyphs" variant cycles through. */
  glyphs?: SpinnerGlyphs;
  /**
   * Read by screen readers, e.g. "Loading orders". Pass "" when the spinner sits in a control that already says it
   * is busy (a button with aria-busy, say): it is then decorative.
   */
  label?: string;
  ref?: Ref<HTMLSpanElement>;
}
```

### Types

```ts
export type SpinnerVariant = "ring" | "dots" | "bars" | "dot-matrix" | "glyphs";

export type SpinnerSize = "xs" | "sm" | "md" | "lg" | "xl";

export type SpinnerTone = "current" | "neutral" | "accent" | "ai";

export type SpinnerGlyphs = "braille" | "dots" | "line" | "blocks" | "bounce";
```

Live demo: https://kiln.sidemaxx.ing/glass/feedback/spinner. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/feedback/spinner.tsx`.
