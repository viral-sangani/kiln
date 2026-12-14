# Scroll area

Liquid Glass theme · Data display · component · ported from Arc (MIT)

A scrolling box with soft faded edges and a thin overlay scrollbar that appears while you scroll.

```tsx
import { ScrollArea } from "@kiln/ui/glass";
```

Search words: scroll area, scrollbar, overflow, scroll container, fade edges, custom scrollbar.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
import { ScrollArea } from "@kiln/ui/glass";

/* Scroll area: a long activity feed in a short box, with soft edges and a thin overlay scrollbar. */
const ACTIVITY = [
  "Priya merged “Faster image uploads”",
  "Deploy 482 went out to production",
  "Leo commented on “Onboarding checklist”",
  "Nightly backup finished in 4 min",
  "Ana invited two people to Design",
  "Release notes for 3.8 were published",
  "Sam closed 6 stale issues",
  "Billing switched to the new ledger",
  "Deploy 481 was rolled back",
  "Marta renamed the “Growth” project",
];

export default function ScrollAreaDemo() {
  return (
    <div className="w-full max-w-sm rounded-panel bg-panel py-2 shadow-resting">
      <ScrollArea label="Recent activity" maxHeight={220}>
        <ol className="flex flex-col px-4">
          {ACTIVITY.map((line) => (
            <li key={line} className="border-b border-line-soft py-2.5 text-body leading-5 text-ink last:border-0">
              {line}
            </li>
          ))}
        </ol>
      </ScrollArea>
    </div>
  );
}
```

## API

### ScrollArea

A native scroll container with thin overlay scrollbars that appear while scrolling or on hover and fade away at rest.
Each edge fades only while there is more content beyond it, in proportion to how much. Scrolling stays native, so
keyboard, touch momentum and scroll snap behave as the platform expects.

`ScrollArea(props: ScrollAreaProps)`. Defaults: `orientation = "vertical"`, `fade = 28`, `scrollbars = "auto"`, `hideDelay = 900`, `wheelToHorizontal = true`, `viewportClassName = ""`, `className = ""`.

```ts
export interface ScrollAreaProps extends Omit<ComponentProps<"div">, "onScroll" | "ref"> {
  children?: ReactNode;
  /** The axes that scroll: "vertical" (the default), "horizontal" for a strip of cards, or "both" for a wide table. */
  orientation?: ScrollAreaOrientation;
  /** Length of the edge fades in px, e.g. 28. 0 turns them off. */
  fade?: number;
  /** "auto" shows the scrollbars while scrolling or hovering; "always" keeps them visible while the content overflows. */
  scrollbars?: "auto" | "always";
  /** How long the scrollbars linger after scrolling stops, in ms, e.g. 900. */
  hideDelay?: number;
  /** Maximum height of the viewport, e.g. 320 or "40vh", for a vertical area that grows with its content up to a point. */
  maxHeight?: CSSProperties["maxHeight"];
  /** The viewport's `scroll-snap-type`, e.g. "x mandatory". Children set their own `scroll-snap-align`. */
  snap?: CSSProperties["scrollSnapType"];
  /** Names the area, e.g. "Release notes". The viewport becomes a labelled region that arrow and page keys scroll. */
  label?: string;
  /** Turns vertical wheel movement into sideways scrolling for a horizontal area, while there is room to move. Default true. */
  wheelToHorizontal?: boolean;
  /** Classes for the viewport, e.g. padding: "px-4 py-3". */
  viewportClassName?: string;
  /** Inline styles for the viewport. */
  viewportStyle?: CSSProperties;
  /** The element that scrolls, e.g. to call `scrollTo` on it. */
  viewportRef?: Ref<HTMLDivElement>;
  /** Called on every scroll of the viewport. */
  onScroll?: (event: UIEvent<HTMLDivElement>) => void;
  /** Called when content starts or stops extending past an edge, e.g. to show a "More below" hint. */
  onEdgeChange?: (edges: ScrollAreaEdges) => void;
  /** The outer element. */
  ref?: Ref<HTMLDivElement>;
}
```

### Types

```ts
/** Which edges still have content beyond them. */
export interface ScrollAreaEdges {
  top: boolean;
  bottom: boolean;
  left: boolean;
  right: boolean;
}

export type ScrollAreaOrientation = "vertical" | "horizontal" | "both";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/data-display/scroll-area.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/data-display/scroll-area` in the playground.
