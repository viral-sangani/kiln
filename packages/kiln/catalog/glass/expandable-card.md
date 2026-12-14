# Expandable card

Liquid Glass theme · Data display · component · ported from Arc (MIT)

A compact summary card that springs open in width and height to show its details, and closes on Escape.

```tsx
import { ExpandableCard } from "@kiln/ui/glass";
```

Search words: expanding card, disclosure card, summary card, details card, morphing card, widget.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
import { ExpandableCard } from "@kiln/ui/glass";
import { HardDrive } from "lucide-react";

/* Expandable card: a storage summary that opens into its breakdown. */
const STORAGE = [
  { name: "Design files", size: "18.4 GB" },
  { name: "Recordings", size: "11.2 GB" },
  { name: "Exports", size: "4.6 GB" },
];

export default function ExpandableCardDemo() {
  return (
    <ExpandableCard title="Storage" description="34.2 of 50 GB used" icon={<HardDrive />} width={320} expandedWidth={380}>
      <ul className="flex flex-col gap-2">
        {STORAGE.map((item) => (
          <li key={item.name} className="flex items-center justify-between text-body leading-5">
            <span className="text-ink">{item.name}</span>
            <span className="tabular-nums text-ink-muted">{item.size}</span>
          </li>
        ))}
      </ul>
    </ExpandableCard>
  );
}
```

## API

### ExpandableCard

`ExpandableCard(props: ExpandableCardProps)`. Defaults: `defaultExpanded = false`, `headingLevel = 3`, `className = ""`.

```ts
export interface ExpandableCardProps extends NativeArticle {
  /** The header's name, e.g. "Shipping to Berlin". */
  title: string;
  /** A one-line summary under the title, e.g. "3 parcels · arrives Thursday". When it changes, the changed words roll in. */
  description?: string;
  /** A glyph before the title, e.g. `<Package />` from lucide-react. */
  icon?: ReactNode;
  /** What the card reveals when it opens. It is laid out at the open width the whole time, so it never reflows while the card moves. */
  children: ReactNode;
  /** Whether the card is open, for controlled use. */
  expanded?: boolean;
  /** Whether the card starts open, uncontrolled. */
  defaultExpanded?: boolean;
  /** Called with the new state when the header is pressed, or with false when Escape closes it. */
  onExpandedChange?: (expanded: boolean) => void;
  /** Closed width cap in px, e.g. 320. The card is centred and never wider than its container. Fills the container when left out. */
  width?: number;
  /** Open width cap in px, e.g. 480, so the card can grow sideways into more room. Defaults to `width`. */
  expandedWidth?: number;
  /** The heading level that wraps the header button, to fit the page outline. Default 3. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  ref?: Ref<HTMLElement>;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/data-display/expandable-card.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/data-display/expandable-card` in the playground.
