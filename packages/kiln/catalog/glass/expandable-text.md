# Expandable text

Liquid Glass theme · Data display · component · ported from Arc (MIT)

Long text clamped to a few lines with a soft fade, and a Read more toggle that opens it smoothly to its full height.

```tsx
import { ExpandableText } from "@kiln/ui/glass";
```

Search words: read more, show more, line clamp, truncate text, collapsible text, see more, clamp.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
import { ExpandableText } from "@kiln/ui/glass";

const tile = "w-full rounded-panel bg-panel p-5 shadow-resting";

// ─── Expandable text ────────────────────────────────────────────────────────────────────────────
export default function ExpandableTextDemo() {
  return (
    <div className={tile}>
      <h3 className="mb-2 text-body font-medium leading-5 text-ink">About this template</h3>
      <ExpandableText lines={3}>
        <p>
          A planning board for small product teams: a backlog that sorts itself by impact, a cycle view that shows what is due this week, and a release
          lane that turns finished cards into notes for customers.
        </p>
        <p>
          It comes with eight starter automations, such as moving a card to Review when its pull request opens, and posting to your team channel when a
          release ships. Every automation can be paused or edited from the board&apos;s settings.
        </p>
        <p>Works with the tools you already use, and imports from spreadsheets in one step.</p>
      </ExpandableText>
    </div>
  );
}
```

## API

### ExpandableText

Long text clamped to a few lines with a soft fade over the last one. Read more opens it to its full height, and Show
less closes it again, bringing its start back into view if that had scrolled away. The toggle appears only when the
text really overflows, and stays right as the width or font changes.

`ExpandableText(props: ExpandableTextProps)`. Defaults: `lines = 3`, `defaultExpanded = false`, `moreLabel = "Read more"`, `lessLabel = "Show less"`, `className = ""`.

```ts
export interface ExpandableTextProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  /** The text: a string, paragraphs or inline links, e.g. a product description. Screen readers get all of it while it is clamped. */
  children: ReactNode;
  /** How many lines show while it is closed, e.g. 2. */
  lines?: number;
  /** Whether it is open, for controlled use. */
  expanded?: boolean;
  /** Whether it starts open when uncontrolled. */
  defaultExpanded?: boolean;
  /** Called with the new state when Read more or Show less is pressed, e.g. (open) => track("description", open). */
  onExpandedChange?: (expanded: boolean) => void;
  /** The toggle's label while closed, e.g. "Show full description". */
  moreLabel?: string;
  /** The toggle's label while open, e.g. "Hide description". */
  lessLabel?: string;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/data-display/expandable-text.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/data-display/expandable-text` in the playground.
