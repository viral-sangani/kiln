# Collapsible

Liquid Glass theme · Navigation · primitive · ported from beUI (MIT)

One trigger that shows and hides a section with a smooth height animation, for advanced options or extra detail.

```tsx
import { Collapsible, CollapsibleTrigger, CollapsibleContent, CollapsibleIndicator, useCollapsible } from "@kilnui/react/glass";
```

Search words: collapsible, disclosure, show more, toggle section, expand, details summary.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
import { Badge, Collapsible, CollapsibleContent, CollapsibleIndicator, CollapsibleTrigger } from "@kilnui/react/glass";

/* Collapsible: a photograph's record, with the technical details folded away until a cataloguer needs them. */
const DETAILS = [
  { term: "Process", value: "Gelatin dry plate negative" },
  { term: "Size", value: "16.5 × 21.5 cm (whole plate)" },
  { term: "Condition", value: "Silver mirroring at the edges; one corner chipped" },
  { term: "Scanned", value: "4,800 ppi, 16-bit greyscale" },
  { term: "Credit", value: "Gift of the Marsh family, 1974" },
];

export default function CollapsibleDemo() {
  return (
    <article className="w-full max-w-sm rounded-panel bg-panel p-4 shadow-resting">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-label tabular-nums text-ink-muted">Plate 1912-041</p>
          <h3 className="text-body font-medium text-ink">Harbour at dawn, the herring fleet in</h3>
          <p className="mt-0.5 text-label text-ink-muted">Edith Marsh, 1912</p>
        </div>
        <Badge size="sm" tone="success">
          On view
        </Badge>
      </div>
      <Collapsible className="-mx-2 mt-3 border-t border-line-soft pt-2">
        <CollapsibleTrigger className="w-full justify-between">
          Technical details
          <CollapsibleIndicator />
        </CollapsibleTrigger>
        <CollapsibleContent contentClassName="px-2 pb-1 pt-1">
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-label">
            {DETAILS.map((row) => (
              <div key={row.term} className="contents">
                <dt className="text-ink-muted">{row.term}</dt>
                <dd className="text-ink">{row.value}</dd>
              </div>
            ))}
          </dl>
        </CollapsibleContent>
      </Collapsible>
    </article>
  );
}
```

## API

### Collapsible

One section that shows and hides its content: "Show 3 more", advanced settings, a sidebar group. Put a
CollapsibleTrigger and a CollapsibleContent inside; for several sections that work together, use Accordion.

`Collapsible(props: CollapsibleProps)`. Defaults: `defaultOpen = false`, `disabled = false`, `className = ""`.

```ts
export interface CollapsibleProps extends Omit<ComponentProps<"div">, "ref"> {
  /** Whether the content is shown, for controlled use. */
  open?: boolean;
  /** Whether the content starts shown, uncontrolled. */
  defaultOpen?: boolean;
  /** Called with the new state when the trigger (or `useCollapsible`) opens or closes it. */
  onOpenChange?: (open: boolean) => void;
  /** Ignores toggles, so the content stays as it is, e.g. while a section is saving. */
  disabled?: boolean;
  ref?: Ref<HTMLDivElement>;
}
```

### CollapsibleTrigger

The button that shows and hides the content. Put a CollapsibleIndicator in it for the turning chevron.

`CollapsibleTrigger(props: CollapsibleTriggerProps)`. Defaults: `size = "md"`, `className = ""`.

```ts
export interface CollapsibleTriggerProps extends Omit<ComponentProps<"button">, "id" | "ref"> {
  /**
   * Your own button to use as the trigger, e.g. `<Button variant="ghost" />`. It must render a <button> and pass its
   * props and ref through; it gets the trigger's id, ARIA and click.
   */
  render?: ReactElement;
  /** The default trigger's height: 40 px, or 32 px for "sm". */
  size?: CollapsibleTriggerSize;
  ref?: Ref<HTMLButtonElement>;
}
```

### CollapsibleContent

What shows and hides. It eases its height; once folded it is hidden, so nothing in it can take focus.

`CollapsibleContent(props: CollapsibleContentProps)`. Defaults: `className = ""`, `contentClassName = ""`.

```ts
export interface CollapsibleContentProps extends Omit<ComponentProps<"div">, "id" | "ref"> {
  /** Padding and layout for the content, inside the part that folds, e.g. "pt-2 ps-3". */
  contentClassName?: string;
  ref?: Ref<HTMLDivElement>;
}
```

### CollapsibleIndicator

A chevron that turns when the content opens. Put it last in the trigger; pass children to use your own glyph.

`CollapsibleIndicator(props: CollapsibleIndicatorProps)`. Defaults: `className = ""`.

```ts
export type CollapsibleIndicatorProps = Omit<ComponentProps<"span">, "ref">;
```

### Also exported

```ts
/** The open state and its actions, for a custom part inside a Collapsible, e.g. a "Show less" link at the bottom of the content. */
function useCollapsible(): CollapsibleState
```

### Types

```ts
export interface CollapsibleState {
  /** Whether the content is shown. */
  open: boolean;
  /** Whether toggles are ignored. */
  disabled: boolean;
  /** Opens or closes it. */
  setOpen: (open: boolean) => void;
  /** Flips it. */
  toggle: () => void;
}

export type CollapsibleTriggerSize = "sm" | "md";
```

Live demo: https://kiln.sidemaxx.ing/glass/navigation/collapsible. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/navigation/collapsible.tsx`.
