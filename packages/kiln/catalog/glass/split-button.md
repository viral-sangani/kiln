# Split button

Liquid Glass theme · Actions · component · ported from UI Stacks (MIT)

One main action with a chevron beside it that opens the related actions, like scheduling or voiding an invoice.

```tsx
import { SplitButton } from "@kiln/ui/glass";
```

Search words: split button, dropdown button, menu button, button group, more actions, secondary actions.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { SplitButton, type SplitButtonAction } from "@kiln/ui/glass";
import { CalendarClock, Check, Download, FileDown, FileText, Mail, Send, Trash } from "lucide-react";
import { useState } from "react";

const icon20 = { size: 20, strokeWidth: 1.5 } as const;

const icon16 = { size: 16, strokeWidth: 1.75 } as const;

const INVOICE_ACTIONS: SplitButtonAction[] = [
  { id: "schedule", label: "Schedule send", description: "Tomorrow at 9:00 AM", icon: <CalendarClock {...icon20} /> },
  { id: "pdf", label: "Download PDF", icon: <FileDown {...icon20} />, shortcut: "⌘D" },
  { id: "paid", label: "Mark as paid", icon: <Check {...icon20} /> },
  { id: "void", label: "Void invoice", icon: <Trash {...icon20} />, destructive: true },
];

const EXPORT_ACTIONS: SplitButtonAction[] = [
  { id: "pdf", label: "Export as PDF", icon: <FileText {...icon20} /> },
  { id: "json", label: "Export as JSON", icon: <FileDown {...icon20} /> },
  { id: "email", label: "Email the export", description: "To priya.raman@example.com", icon: <Mail {...icon20} /> },
];

const OUTCOMES: Record<string, string> = {
  schedule: "INV-2041 will go out tomorrow at 9:00 AM",
  "invoice:pdf": "INV-2041.pdf downloaded",
  paid: "INV-2041 marked as paid: $1,240.00",
  void: "INV-2041 voided",
  "export:pdf": "38 invoices exported as PDF",
  json: "38 invoices exported as JSON",
  email: "Export emailed to priya.raman@example.com",
};

export default function SplitButtonDemo() {
  const [status, setStatus] = useState("INV-2041 · $1,240.00 · Draft");
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex flex-wrap items-center justify-center gap-3">
        <SplitButton
          icon={<Send {...icon20} />}
          actions={INVOICE_ACTIONS}
          onClick={() => setStatus("INV-2041 sent to Juniper Labs")}
          onAction={(id) => setStatus(OUTCOMES[id === "pdf" ? "invoice:pdf" : id])}
          menuLabel="More ways to send"
          align="start"
        >
          Send invoice
        </SplitButton>
        <SplitButton
          variant="secondary"
          size="sm"
          icon={<Download {...icon16} />}
          actions={EXPORT_ACTIONS}
          onClick={() => setStatus("38 invoices exported as CSV")}
          onAction={(id) => setStatus(OUTCOMES[id === "pdf" ? "export:pdf" : id])}
          menuLabel="Other export formats"
        >
          Export CSV
        </SplitButton>
      </div>
      <p role="status" className="text-label text-ink-muted">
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
export interface SplitButtonProps {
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
  variant?: SplitButtonVariant;
  /** 32, 36 or 40 px tall. */
  size?: SplitButtonSize;
  disabled?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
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
  ref?: Ref<SplitButtonHandle>;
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
export interface SplitButtonHandle {
  open: () => void;
  close: () => void;
  /** Highlights a row as if the pointer were over it; null clears it. */
  highlight: (id: string | null) => void;
}

export type SplitButtonVariant = "primary" | "secondary";

export type SplitButtonSize = "sm" | "md" | "lg";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/actions/split-button.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/actions/split-button` in the playground.
