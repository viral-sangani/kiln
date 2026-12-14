# Empty state

Liquid Glass theme · Feedback · component · ported from UI Stacks (MIT)

Explains why a view is empty and offers the next step, for a first visit, a search with no hits or a failed load.

```tsx
import { EmptyState } from "@kiln/ui/glass";
```

Search words: empty state, no results, zero state, error state, blank slate, first run.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Button, EmptyState, type EmptyStateProps, type EmptyStateVariant } from "@kiln/ui/glass";
import { Plus, RotateCw, Upload } from "lucide-react";
import { useEffect, useState } from "react";

/** The card most of these demos sit on, the way they would in an app. */
const card = "w-full rounded-panel bg-panel shadow-resting";

// ─── Empty state ────────────────────────────────────────────────────────────────────────────────
const EMPTY_VIEWS: { id: EmptyStateVariant; label: string }[] = [
  { id: "first-use", label: "First use" },
  { id: "no-results", label: "No results" },
  { id: "error", label: "Error" },
];

export default function EmptyStateDemo() {
  const [variant, setVariant] = useState<EmptyStateVariant>("first-use");
  const [retrying, setRetrying] = useState(false);
  const [note, setNote] = useState("");

  // Retry stands in for a request that comes back fine: the list loads, and it is empty.
  useEffect(() => {
    if (!retrying) return;
    const id = setTimeout(() => {
      setRetrying(false);
      setVariant("first-use");
      setNote("Invoices loaded. This workspace has none yet.");
    }, 1400);
    return () => clearTimeout(id);
  }, [retrying]);

  const views: Record<EmptyStateVariant, Omit<EmptyStateProps, "variant">> = {
    "first-use": {
      title: "No invoices yet",
      description: "Create your first invoice, or bring last year’s in from a spreadsheet.",
      primaryAction: { label: "New invoice", icon: <Plus />, onClick: () => setNote("Draft INV-0001 created.") },
      secondaryAction: { label: "Import CSV", icon: <Upload />, onClick: () => setNote("Choose a CSV file with one invoice per row.") },
    },
    "no-results": {
      meta: "0 of 312 match",
      title: "No invoices match “fernhil”",
      description: "Check the spelling, or search by client, invoice number or amount.",
      primaryAction: { label: "Clear search", onClick: () => setNote("Search cleared. Showing all 312 invoices.") },
    },
    error: {
      meta: "Error 503",
      title: "Couldn’t load invoices",
      description: "The billing service didn’t respond. Nothing was lost.",
      primaryAction: {
        label: "Retry",
        icon: <RotateCw />,
        loading: retrying,
        onClick: () => {
          setNote("");
          setRetrying(true);
        },
      },
    },
  };

  return (
    <div className="flex w-full flex-col items-center gap-3">
      <div role="group" aria-label="Empty state to show" className="flex flex-wrap justify-center gap-1">
        {EMPTY_VIEWS.map((v) => (
          <Button
            key={v.id}
            size="xs"
            variant={variant === v.id ? "secondary" : "ghost"}
            aria-pressed={variant === v.id}
            onClick={() => {
              setVariant(v.id);
              setRetrying(false);
              setNote("");
            }}
          >
            {v.label}
          </Button>
        ))}
      </div>
      <div className={`${card} grid min-h-[264px] place-items-center px-6 py-8`}>
        {/* Keyed by variant, so each state plays its entrance. */}
        <EmptyState key={variant} variant={variant} {...views[variant]} />
      </div>
      <p role="status" className="min-h-5 text-label leading-5 text-ink-muted">
        {note}
      </p>
    </div>
  );
}
```

## API

### EmptyState

A text-only empty state: no illustration, just a clear title, one line and the next step.

`EmptyState(props: EmptyStateProps)`. Defaults: `variant = "first-use"`, `align = "center"`, `headingAs = "h3"`, `size = "md"`, `className = ""`.

```ts
export interface EmptyStateProps {
  /** First use invites the first action, no results offers a way out of the filter, error offers Retry. */
  variant?: EmptyStateVariant;
  /** A small pill above the title, e.g. "0 of 312 match" or "Error 503". Error turns it red. */
  meta?: ReactNode;
  title: ReactNode;
  /** One line that says why it is empty and what happens next. */
  description?: ReactNode;
  /** The main button (dark). */
  primaryAction?: EmptyStateAction;
  /** A quieter button next to it (white). */
  secondaryAction?: EmptyStateAction;
  /** Center for a panel or page; start for a column or a narrow sidebar. */
  align?: "center" | "start";
  /** Heading element for the title, to fit the page outline. */
  headingAs?: "h2" | "h3" | "h4";
  size?: "sm" | "md";
  /** Extra content under the actions, such as a help link. */
  children?: ReactNode;
  className?: string;
}
```

### Types

```ts
export type EmptyStateVariant = "first-use" | "no-results" | "error";

export interface EmptyStateAction {
  label: string;
  onClick?: () => void;
  /** Renders the action as a link. */
  href?: string;
  /** A 16 px glyph before the label. */
  icon?: ReactNode;
  /** Shows a dot loader in place of the icon and ignores clicks, e.g. while Retry runs. */
  loading?: boolean;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/feedback/empty-state.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/feedback/empty-state` in the playground.
