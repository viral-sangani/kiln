# Card

Liquid Glass theme · Data display · component · ported from beUI (MIT)

A panel for one item, made of media, header, content and footer parts, that can lift as one target or open a quick look that grows out of it.

```tsx
import { Card, CardMedia, CardHeader, CardTitle, CardDescription, CardAction, CardContent, CardFooter, CardStatus, CARD_TARGET_CLASS } from "@kiln/ui/glass";
```

Search words: card, tile, panel, quick look, preview card, shadcn card, project card, clickable card.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
import {
  Badge,
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardMedia,
  CardStatus,
  CardTitle,
  IconButton,
} from "@kiln/ui/glass";
import { CreditCard, Layers, MoreHorizontal } from "lucide-react";

/* Card: a project board where two cards open a quick look with their milestones. */
const MILESTONES = {
  checkout: [
    { name: "Address autocomplete", due: "Dec 18", done: true },
    { name: "Saved payment methods", due: "Jan 9", done: false },
    { name: "One-page review step", due: "Jan 23", done: false },
  ],
  billing: [
    { name: "Move invoices to the new ledger", due: "Dec 20", done: true },
    { name: "Dual-run for one cycle", due: "Jan 31", done: false },
  ],
};

function MilestoneList({ items }: { items: { name: string; due: string; done: boolean }[] }) {
  return (
    <ul className="flex flex-col gap-2">
      {items.map((m) => (
        <li key={m.name} className="flex items-center justify-between gap-3 text-body leading-5">
          <span className={m.done ? "text-ink-muted line-through" : "text-ink"}>{m.name}</span>
          <span className="shrink-0 text-label tabular-nums text-ink-muted">{m.due}</span>
        </li>
      ))}
    </ul>
  );
}

export default function CardDemo() {
  return (
    <div className="grid w-full gap-4 sm:grid-cols-3">
      <Card details={<MilestoneList items={MILESTONES.checkout} />}>
        <CardMedia className="h-28">
          <div className="flex items-center justify-center bg-linear-to-br from-signal-wash to-ai-wash">
            <CreditCard aria-hidden className="size-8 text-signal-ink" />
          </div>
        </CardMedia>
        <CardHeader>
          <CardTitle>Checkout redesign</CardTitle>
          <CardDescription>Spring release · 3 milestones</CardDescription>
        </CardHeader>
        <CardFooter>
          <Badge tone="success" dot>On track</Badge>
          <CardStatus>Updated 2 min ago</CardStatus>
        </CardFooter>
      </Card>
      <Card details={<MilestoneList items={MILESTONES.billing} />}>
        <CardMedia className="h-28">
          <div className="flex items-center justify-center bg-linear-to-br from-tint to-signal-wash">
            <Layers aria-hidden className="size-8 text-signal-ink" />
          </div>
        </CardMedia>
        <CardHeader>
          <CardTitle>Billing migration</CardTitle>
          <CardDescription>Finance · 2 milestones</CardDescription>
        </CardHeader>
        <CardFooter>
          <Badge tone="warning" dot>At risk</Badge>
          <CardStatus>Updated today</CardStatus>
        </CardFooter>
      </Card>
      <Card variant="outlined">
        <CardHeader>
          <CardTitle>Usage reports</CardTitle>
          <CardDescription>Analytics · paused until Q2</CardDescription>
          <CardAction>
            <IconButton aria-label="More actions for Usage reports" variant="ghost" size="xs">
              <MoreHorizontal />
            </IconButton>
          </CardAction>
        </CardHeader>
        <CardContent>
          <p className="text-body leading-5 text-ink-muted">Waiting on the new events pipeline before work picks up again.</p>
        </CardContent>
      </Card>
    </div>
  );
}
```

## API

### Card

`Card(props: CardProps)`. Defaults: `variant = "raised"`, `size = "md"`, `as = "div"`, `selected = false`, `defaultOpen = false`, `closeLabel = "Close quick look"`, `className = ""`.

```ts
export interface CardProps extends NativeCard {
  /** "raised" is Liquid Glass's card (a panel with a soft shadow), "outlined" a flat panel with a hairline, "muted" a sunken well. */
  variant?: CardVariant;
  /** Padding and spacing for every part: "md" (20 px) or "sm" (16 px), e.g. "sm" in a dense grid. */
  size?: CardSize;
  /** The element: "article" for a self-contained item such as a post or a product, "li" inside a list. */
  as?: CardElement;
  /**
   * The whole card is one target: it lifts under the pointer, presses in, zooms its media and shows a focus ring while
   * its target control has focus. Put that control inside with `CARD_TARGET_CLASS`. On by default with `details`.
   */
  interactive?: boolean;
  /** Marks a selectable card as chosen, e.g. the plan picked in a pricing grid. Visual only: the control inside carries the state. */
  selected?: boolean;
  /**
   * Content for a quick look, e.g. a run's full log or a product's specs. When set, the card's title becomes a button
   * and the whole card opens a larger view that grows out of it: the card's parts again, with this under them.
   */
  details?: ReactNode;
  /** Whether the quick look is open, for controlled use. */
  open?: boolean;
  /** Whether the quick look starts open, uncontrolled. */
  defaultOpen?: boolean;
  /** Called with true when the card opens its quick look, and false when Escape, the backdrop or the close button closes it. */
  onOpenChange?: (open: boolean) => void;
  /** Names the quick look's close button, e.g. "Close" or a translation. */
  closeLabel?: string;
  ref?: Ref<HTMLElement>;
}
```

### CardMedia

An edge-to-edge strip for a photo or an illustration, at the top (or bottom) of the card. In an interactive card it zooms in slowly under the pointer.

`CardMedia(props: CardMediaProps)`. Defaults: `className = ""`.

```ts
export interface CardMediaProps extends ComponentProps<"div"> {
  /** The picture, e.g. an <img> with `className="size-full object-cover"`, or an illustration. Fills the strip edge to edge. */
  children?: ReactNode;
}
```

### CardHeader

Title and description, with an optional CardAction pinned to the top right.

`CardHeader(props: CardHeaderProps)`. Defaults: `className = ""`.

```ts
export type CardHeaderProps = ComponentProps<"div">;
```

### CardTitle

The card's name. In a card with `details` it is the button that opens the quick look, and its hit area covers the
whole card; in the quick look it is the dialog's heading.

`CardTitle(props: CardTitleProps)`. Defaults: `as = "h3"`, `className = ""`.

```ts
export interface CardTitleProps extends Omit<ComponentProps<"h3">, "ref"> {
  /** The heading level, to fit the page outline: "h3" under a section heading. "div" when the card starts no section. */
  as?: "div" | "h2" | "h3" | "h4";
}
```

### CardDescription

A sentence or two under the title. In the quick look it also describes the dialog.

`CardDescription(props: CardDescriptionProps)`. Defaults: `className = ""`.

```ts
export type CardDescriptionProps = ComponentProps<"p">;
```

### CardAction

A control beside the title and description inside CardHeader, e.g. a menu button. It stays clickable over a stretched target.

`CardAction(props: CardActionProps)`. Defaults: `className = ""`.

```ts
export type CardActionProps = ComponentProps<"div">;
```

### CardContent

The body: text, a list, a chart.

`CardContent(props: CardContentProps)`. Defaults: `className = ""`.

```ts
export type CardContentProps = ComponentProps<"div">;
```

### CardFooter

A row along the bottom: a byline, a status, actions. Controls in it stay clickable over a stretched target.

`CardFooter(props: CardFooterProps)`. Defaults: `className = ""`.

```ts
export type CardFooterProps = ComponentProps<"div">;
```

### CardStatus

A one-line status for the footer, e.g. "Deployed 3 minutes ago", that rolls its changed words in.

`CardStatus(props: CardStatusProps)`. Defaults: `className = ""`.

```ts
export interface CardStatusProps extends Omit<ComponentProps<"span">, "children"> {
  /** A short status, e.g. "Updated 2 minutes ago". When it changes, the changed words rise in and it is announced politely. */
  children: string;
}
```

### Also exported

```ts
/**
 * Spread onto the one control that owns a card (a link, a button, a Checkbox) to stretch its hit area over the whole
 * card, e.g. `<a href="/runs/42" className={CARD_TARGET_CLASS}>Nightly build</a>`. An interactive card shows its focus
 * ring while that control has focus. Any other control inside the card needs `relative z-10` to stay clickable
 * (CardAction does this for you).
 */
const CARD_TARGET_CLASS = "kiln-card-target outline-none after:absolute after:inset-0 after:z-[1] after:rounded-[inherit]"
```

### Types

```ts
export type CardVariant = "raised" | "outlined" | "muted";

export type CardSize = "sm" | "md";

export type CardElement = "div" | "article" | "section" | "li";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/data-display/card.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/data-display/card` in the playground.
