# Split button

Liquid Glass theme · Actions · primitive · ported from UI Stacks (MIT)

One main action with a chevron beside it for its variants, like Print with Save as PDF or Email a copy.

```tsx
import { SplitButton } from "@kilnui/react/glass";
```

Search words: split button, dropdown button, menu button, button group, more actions, secondary actions.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { SplitButton, type SplitButtonAction } from "@kilnui/react/glass";
import { CalendarPlus, FileDown, Mail, Printer, ShoppingBasket, Trash } from "lucide-react";
import { useState } from "react";

const icon20 = { size: 20, strokeWidth: 1.5 } as const;
const icon16 = { size: 16, strokeWidth: 1.75 } as const;

const PRINT_ACTIONS: SplitButtonAction[] = [
  { id: "pdf", label: "Save as PDF", icon: <FileDown {...icon20} />, shortcut: "⌘⇧P" },
  { id: "card", label: "Print as a recipe card", description: "4 × 6 in, one side", icon: <Printer {...icon20} /> },
  { id: "email", label: "Email a copy", description: "To yourself", icon: <Mail {...icon20} /> },
];

const PLAN_ACTIONS: SplitButtonAction[] = [
  { id: "list", label: "Add ingredients to list", icon: <ShoppingBasket {...icon20} /> },
  { id: "week", label: "Choose another day", icon: <CalendarPlus {...icon20} /> },
  { id: "remove", label: "Remove from plan", icon: <Trash {...icon20} />, destructive: true },
];

const OUTCOMES: Record<string, string> = {
  pdf: "Saved brown-butter-gnocchi.pdf",
  card: "Sent to the printer as a 4 × 6 card",
  email: "Recipe emailed to you",
  list: "7 ingredients added to your shopping list",
  week: "Pick a day for Brown butter gnocchi",
  remove: "Removed from Thursday",
};

export default function SplitButtonDemo() {
  const [status, setStatus] = useState("Brown butter gnocchi · planned for Thursday");
  return (
    <div className="group/split flex flex-col items-center gap-4">
      <div className="flex flex-wrap items-center justify-center gap-3">
        <SplitButton icon={<Printer {...icon20} />} actions={PRINT_ACTIONS} onClick={() => setStatus("Printing 2 pages")} onAction={(id) => setStatus(OUTCOMES[id])} menuLabel="Other ways to print" align="start">
          Print recipe
        </SplitButton>
        <SplitButton variant="secondary" size="sm" icon={<CalendarPlus {...icon16} />} actions={PLAN_ACTIONS} onClick={() => setStatus("Moved to tonight")} onAction={(id) => setStatus(OUTCOMES[id])} menuLabel="More plan options">
          Cook tonight
        </SplitButton>
      </div>
      <p role="status" className="text-label text-ink-muted group-has-[[aria-expanded=true]]/split:opacity-0">
        {status}
      </p>
    </div>
  );
}
```

## API

### SplitButton

`SplitButton(props: SplitButtonProps)`. Defaults: `variant = "primary"`, `size = "md"`, `disabled = false`, `defaultOpen = false`, `align = "end"`, `side = "bottom"`, `flip = true`, `menuLabel = "More options"`, `menuWidth = 248`, `className = ""`.

```ts
/** Native props (`ref`, `id`, `data-*`, handlers) go to the wrapper around both buttons; `onClick` is the main action. */
export interface SplitButtonProps extends Omit<ComponentProps<"div">, "children" | "onClick" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd"> {
  /** The main action's label. */
  children: ReactNode;
  /** An icon before the label: 16 px at sm, 20 px from md. */
  icon?: ReactNode;
  /** The main action. */
  onClick?: () => void;
  /** The related actions behind the chevron. */
  actions: SplitButtonAction[];
  /** Called with the id of the row that was picked, after its own onSelect. */
  onAction?: (id: string) => void;
  /** Primary fills with the contrast colour; Secondary is a raised white pill. */
  variant?: SplitButtonVariant;
  /** 32, 36 or 40 px tall. */
  size?: SplitButtonSize;
  /** Dims both buttons and ignores presses. */
  disabled?: boolean;
  /** Whether the menu is open (controlled). */
  open?: boolean;
  /** Whether the menu starts open (uncontrolled). */
  defaultOpen?: boolean;
  /** Called when the menu opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** Which edge of the button the menu lines up with. */
  align?: "start" | "end";
  /** Where the menu prefers to open. It flips when there is no room on that side. */
  side?: "bottom" | "top";
  /** Set false to always open on `side`, e.g. when the menu must stay inside a fixed card. */
  flip?: boolean;
  /** Names the chevron for screen readers. */
  menuLabel?: string;
  /** Menu width in px. */
  menuWidth?: number;
  /** Drives the menu from code: `open()`, `close()` and `highlight(id)`. */
  actionsRef?: Ref<SplitButtonActions>;
  className?: string;
}
```

### Types

```ts
/** One row in the menu behind the chevron. */
export interface SplitButtonAction {
  id: string;
  label: string;
  /** A second, muted line under the label, e.g. "Tomorrow at 8:00 AM". */
  description?: string;
  /** A 20 px icon before the label. */
  icon?: ReactNode;
  /** Keys shown on the right, e.g. "⌘⇧↵". */
  shortcut?: string;
  /** Red label for actions that delete or can't be undone. A line separates it from the rows above. */
  destructive?: boolean;
  disabled?: boolean;
  onSelect?: () => void;
}

/** Drive the menu from code, e.g. in a product tour. None of these move focus. */
export interface SplitButtonActions {
  open: () => void;
  close: () => void;
  /** Highlights a row as if the pointer were over it; null clears it. */
  highlight: (id: string | null) => void;
}

export type SplitButtonVariant = "primary" | "secondary";

export type SplitButtonSize = "sm" | "md" | "lg";
```

Live demo: https://kiln.sidemaxx.ing/glass/actions/split-button. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/actions/split-button.tsx`.
