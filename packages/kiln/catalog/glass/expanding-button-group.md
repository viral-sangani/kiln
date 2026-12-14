# Expanding button group

Liquid Glass theme · Actions · component · ported from Arc (MIT)

A compact pill of icon actions where the one you point at shows its label and can confirm in place.

```tsx
import { ExpandingButtonGroup } from "@kiln/ui/glass";
```

Search words: message actions, hover toolbar, icon toolbar, expanding labels, row actions, quick actions.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
import { ExpandingButtonGroup, type ExpandingButtonGroupItem } from "@kiln/ui/glass";
import { Archive, Clock, Reply, Trash2 } from "lucide-react";

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const MESSAGE_ACTIONS: ExpandingButtonGroupItem[] = [
  { id: "reply", label: "Reply", icon: <Reply /> },
  { id: "archive", label: "Archive", icon: <Archive />, doneLabel: "Archived", onSelect: () => wait(500) },
  { id: "snooze", label: "Snooze", icon: <Clock />, doneLabel: "Snoozed" },
  { id: "delete", label: "Delete", icon: <Trash2 />, tone: "danger", doneLabel: "Deleted" },
];

export default function ExpandingButtonGroupDemo() {
  return <ExpandingButtonGroup aria-label="Message actions" items={MESSAGE_ACTIONS} />;
}
```

## API

### ExpandingButtonGroup

A compact pill of icon buttons. One action always shows its label; the one you point at or focus takes it over while
its neighbours slide aside, and an action can confirm in place: the icon draws a check and the label turns past tense.
On touch, a first tap reveals the label and a second runs the action. Tab enters once; arrow keys, Home and End move.

`ExpandingButtonGroup(props: ExpandingButtonGroupProps)`. Defaults: `size = "md"`, `defaultExpanded = null`, `confirmDuration = 1400`, `className = ""`.

```ts
export interface ExpandingButtonGroupProps extends Omit<ComponentProps<"div">, "children"> {
  /** The actions, in order. */
  items: readonly ExpandingButtonGroupItem[];
  /** Names the toolbar, e.g. "Message actions". */
  "aria-label": string;
  /** 28 or 36 px buttons. */
  size?: ExpandingButtonGroupSize;
  /** The action whose label shows at rest, e.g. "reply". The first enabled one by default: one action is always
   *  expanded, and the expansion comes back here when the pointer and focus leave. */
  defaultExpanded?: string | null;
  /** Called with the action's id whenever it runs, before its own onSelect, e.g. (id) => track(id). */
  onAction?: (id: string) => void;
  /** How long the confirmation stays, in ms. */
  confirmDuration?: number;
}
```

### Types

```ts
export type ExpandingButtonGroupSize = "sm" | "md";

export type ExpandingButtonGroupTone = "neutral" | "danger";

export interface ExpandingButtonGroupItem {
  /** Stable key, also passed to onAction, e.g. "archive". */
  id: string;
  /** The label shown once it expands, and always its name. A short verb, e.g. "Archive". */
  label: string;
  /** The icon shown while collapsed, e.g. <Archive />. Sized for you. */
  icon: ReactNode;
  /** Runs the action, e.g. () => archive(id). Return false, or reject, to skip the confirmation; a promise keeps it busy
   *  until it settles. */
  onSelect?: () => void | boolean | PromiseLike<void | boolean>;
  /** A past-tense word shown in place afterwards, e.g. "Archived"; the icon draws a check. Leave it out for actions
   *  that open something. */
  doneLabel?: string;
  /** Danger tints the expanded action red, for actions such as Delete. */
  tone?: ExpandingButtonGroupTone;
  /** Dims it and ignores presses. It stays focusable and still shows its label, so people can learn what it does. */
  disabled?: boolean;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/actions/expanding-button-group.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/actions/expanding-button-group` in the playground.
