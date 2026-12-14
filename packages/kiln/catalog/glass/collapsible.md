# Collapsible

Liquid Glass theme · Navigation · component · ported from beUI (MIT)

One trigger that shows and hides a section with a smooth height animation, for advanced options or extra detail.

```tsx
import { Collapsible, CollapsibleTrigger, CollapsibleContent, CollapsibleIndicator, useCollapsible } from "@kiln/ui/glass";
```

Search words: collapsible, disclosure, show more, toggle section, expand, details summary.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleIndicator,
  CollapsibleTrigger,
  Switch,
} from "@kiln/ui/glass";

/* Collapsible: advanced options tucked under a toggle. */
export default function CollapsibleDemo() {
  return (
    <Collapsible className="w-full max-w-sm rounded-panel bg-panel p-2 shadow-resting">
      <CollapsibleTrigger className="w-full justify-between">
        Advanced options
        <CollapsibleIndicator />
      </CollapsibleTrigger>
      <CollapsibleContent contentClassName="flex flex-col gap-4 px-3 pb-3 pt-1">
        <Switch label="Cache build dependencies" description="Reuses packages between runs." defaultChecked side="left" />
        <Switch label="Run tests in parallel" description="Splits the suite across four workers." side="left" />
      </CollapsibleContent>
    </Collapsible>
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
  /** Padding and layout for the content, inside the part that folds, e.g. "pt-2 pl-3". */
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

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/navigation/collapsible.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/navigation/collapsible` in the playground.
