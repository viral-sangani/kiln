# Toolbar

Liquid Glass theme · Actions · primitive · ported from Arc (MIT)

A row of related actions with one tab stop and arrow keys: labels always shown, slid out on hover, or one at a time, and actions that confirm in place.

```tsx
import { Toolbar } from "@kilnui/react/glass";
```

Search words: action bar, button group, floating toolbar, selection toolbar, editor toolbar, icon toolbar, hover actions, message actions, bulk actions.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { useEffect, useState } from "react";
import { Toolbar, type ToolbarItem } from "@kilnui/react/glass";
import { Check, ChefHat, EyeOff, Flag, Link, Redo2, Reply, Undo2, Bookmark } from "lucide-react";

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const STEPS = ["Rub the butter into the flour until it looks like breadcrumbs.", "Stir in the yolk and 2 tbsp cold water, then chill for 30 minutes."];

const REVIEW_ACTIONS: ToolbarItem[] = [
  { id: "reply", label: "Reply", icon: <Reply /> },
  { id: "save", label: "Save", icon: <Bookmark />, doneLabel: "Saved", onSelect: () => wait(400) },
  { id: "hide", label: "Hide", icon: <EyeOff />, doneLabel: "Hidden" },
  { id: "report", label: "Report", icon: <Flag />, tone: "danger", doneLabel: "Reported" },
];

export default function ToolbarDemo() {
  const [cooking, setCooking] = useState(false);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(timer);
  }, [copied]);

  const editorActions: ToolbarItem[] = [
    { id: "undo", label: "Undo", icon: <Undo2 />, iconOnly: true, shortcut: ["⌘", "Z"] },
    { id: "redo", label: "Redo", icon: <Redo2 />, iconOnly: true, shortcut: ["⇧", "⌘", "Z"] },
    { type: "separator" },
    { id: "cook", label: "Cook mode", icon: <ChefHat />, pressed: cooking, onSelect: () => setCooking((on) => !on) },
    { id: "share", label: copied ? "Copied" : "Copy link", icon: copied ? <Check /> : <Link />, reserveLabels: ["Copied"], onSelect: () => setCopied(true) },
  ];

  return (
    <div className="flex w-full max-w-lg flex-col gap-6">
      <section className="flex flex-col gap-3 rounded-panel bg-panel p-4 shadow-resting">
        <Toolbar aria-label="Recipe editor" shape="rounded" size="sm" items={editorActions} className="self-start" />
        <h3 className="text-title-sm font-semibold leading-6 text-ink">Shortcrust pastry</h3>
        <ol className="flex list-decimal flex-col gap-1.5 ps-5 text-body leading-5 text-ink-muted">
          {STEPS.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </section>
      <section className="flex flex-col gap-2 rounded-panel bg-panel p-4 shadow-resting">
        <p className="text-label font-medium leading-5 text-ink">Ama Owusu · ★★★★★</p>
        <p className="text-body leading-5 text-ink-muted">Blind-baked it for 15 minutes with rice instead of beans and the base stayed crisp under the lemon curd.</p>
        <Toolbar aria-label="Review actions" reveal="one" variant="outline" size="sm" items={REVIEW_ACTIONS} className="self-start" />
      </section>
    </div>
  );
}
```

## API

### Toolbar

A row (or column) of related actions with one tab stop, arrow keys between them and one soft highlight that travels
to whichever the pointer or keyboard is on. Labels can always show, slide out together on hover, or show one at a
time; an action can be a toggle, carry a count, or confirm in place ("Archived") with a drawn check.

`Toolbar(props: ToolbarProps)`. Defaults: `reveal = "always"`, `variant = "muted"`, `shape = "pill"`, `size = "md"`, `orientation = "horizontal"`, `iconOnly = false`, `defaultExpanded = false`, `expandOnHover = true`, `expandOnFocus = true`, `collapseDelay = 90`, `confirmDuration = 1400`, `className = ""`.

```ts
export interface ToolbarProps extends Omit<ComponentProps<"div">, "children" | "role"> {
  /** Actions and separators, in order. */
  items: readonly ToolbarItem[];
  /** Names the toolbar, e.g. "Recipe actions". */
  "aria-label": string;
  /** How labels show: all of them, all on hover or focus, or one at a time. Default "always". */
  reveal?: ToolbarReveal;
  /** Muted is a quiet tray on a page, Outline a bordered panel, Floating a raised bar over content. Default muted. */
  variant?: ToolbarVariant;
  /** Pill is fully round; Rounded keeps soft corners. Default pill. */
  shape?: ToolbarShape;
  /** 32 or 36 px buttons, as Button's sm and md. Default md. */
  size?: ToolbarSize;
  /** Vertical stacks the actions, for a side rail. Default horizontal. */
  orientation?: ToolbarOrientation;
  /** With `reveal="always"`, shows every action with an icon as the icon alone, its label in a tooltip. */
  iconOnly?: boolean;
  /** Side of the tooltips. Top for a row and right for a column by default. */
  tooltipSide?: ToolbarSide;
  /** With `reveal="one"`, the action whose label shows at rest, e.g. "reply". The first enabled one by default. */
  restingId?: string;
  /** With `reveal="hover"`, whether the labels show, when you control it. */
  expanded?: boolean;
  /** With `reveal="hover"`, whether the labels show at first when uncontrolled. Default false. */
  defaultExpanded?: boolean;
  /** With `reveal="hover"`, called with true when the labels slide out and false when they fold. */
  onExpandedChange?: (expanded: boolean) => void;
  /** With `reveal="hover"`, opens when a hovering pointer rests on the bar. Default true. */
  expandOnHover?: boolean;
  /** With `reveal="hover"`, opens when keyboard focus moves into the bar. Default true. */
  expandOnFocus?: boolean;
  /** With `reveal="hover"`, how long it waits before folding after the pointer or focus leaves, in ms. Default 90. */
  collapseDelay?: number;
  /** Called with the action's id when it is pressed, after its own `onSelect` starts, e.g. `(id) => track(id)`. */
  onAction?: (id: string) => void;
  /** How long a `doneLabel` stays, in ms. Default 1400. */
  confirmDuration?: number;
}
```

### Types

```ts
/**
 * How labels show. "always": every label shows, and an icon-only action names itself in a tooltip. "hover": icons at
 * rest, and every label slides out while the pointer or keyboard is in the bar. "one": one label at a time, the one
 * pointed at or focused, falling back to `restingId`.
 */
export type ToolbarReveal = "always" | "hover" | "one";

export type ToolbarVariant = "muted" | "outline" | "floating";

export type ToolbarShape = "pill" | "rounded";

export type ToolbarSize = "sm" | "md";

export type ToolbarOrientation = "horizontal" | "vertical";

export type ToolbarSide = "top" | "right" | "bottom" | "left";

export type ToolbarTone = "neutral" | "danger";

export interface ToolbarAction {
  type?: "action";
  /** Stable key, also passed to `onAction`, e.g. "archive". */
  id: string;
  /** The action's name, and its visible label whenever labels show, e.g. "Archive". */
  label: string;
  /** A 16 px glyph before the label, e.g. `<Archive />`. An action without one always shows its label. */
  icon?: ReactNode;
  /** Shows only the icon, with the label in a tooltip, when `reveal` is "always". Wins over the bar's `iconOnly`. */
  iconOnly?: boolean;
  /** Runs on press, e.g. `() => archive(id)`. A promise keeps the action busy until it settles; returning false, or
   *  rejecting, skips the confirmation. */
  onSelect?: () => void | boolean | PromiseLike<void | boolean>;
  /** A past-tense word shown in place once it ran, e.g. "Archived"; the icon draws a check and the word is spoken.
   *  Leave it out for actions that open something. */
  doneLabel?: string;
  /** Danger tints the action red while it is pointed at or showing its label, e.g. for Delete. */
  tone?: ToolbarTone;
  /** Dims it and ignores presses; the arrow keys skip it. */
  disabled?: boolean;
  /** Makes it a toggle that reports aria-pressed and keeps a quiet tint while on, e.g. the tool in use. */
  pressed?: boolean;
  /** A small count on the action, e.g. 3. It sits on the corner while the label is hidden. */
  badge?: ReactNode;
  /** Its keyboard shortcut, e.g. ["⌘", "Z"]: shown in the tooltip, or after the label on wider screens. The bar
   *  doesn't bind it. */
  shortcut?: string[];
  /** Other labels you will switch it to, e.g. ["Copied"]. It keeps the widest one's width, so nothing moves. */
  reserveLabels?: readonly string[];
}

export interface ToolbarSeparator {
  type: "separator";
  /** Stable key, when there are several. */
  id?: string;
}

export type ToolbarItem = ToolbarAction | ToolbarSeparator;
```

Live demo: https://kiln.sidemaxx.ing/glass/actions/toolbar. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/actions/toolbar.tsx`.
