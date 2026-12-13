/* The same scene as Kiln's empty-state demo, built from the UI Stacks original. */
import { Button } from "../components/actions/button";
import { EmptyState, type EmptyStateProps, type EmptyStateVariant } from "../components/feedback/empty-state";
import { Plus, RotateCw, Upload } from "lucide-react";
import { useEffect, useState } from "react";

/** The card most of these demos sit on, the way they would in an app. */
const card = "w-full rounded-[20px] bg-surface shadow-[var(--shadow-card)]";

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
      <p role="status" className="min-h-5 text-[13px] leading-5 text-fg-muted">
        {note}
      </p>
    </div>
  );
}
