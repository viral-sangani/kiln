"use client";

import { Button, EmptyState, type EmptyStateProps, type EmptyStateVariant } from "@kilnui/react/porcelain";
import { Link, Plus, RotateCw } from "lucide-react";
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
      setNote("Orders loaded. Nobody has ordered for Saturday yet.");
    }, 1400);
    return () => clearTimeout(id);
  }, [retrying]);

  const views: Record<EmptyStateVariant, Omit<EmptyStateProps, "variant">> = {
    "first-use": {
      title: "No orders for Saturday yet",
      description: "Orders show here as they come in. Share the shop link, or add a phone order yourself.",
      primaryAction: { label: "Add phone order", icon: <Plus />, onClick: () => setNote("A new order opened for Saturday.") },
      secondaryAction: { label: "Copy shop link", icon: <Link />, onClick: () => setNote("Shop link copied.") },
    },
    "no-results": {
      meta: "0 of 41 match",
      title: "No orders match “cinamon”",
      description: "Check the spelling, or search by name, loaf or order number.",
      primaryAction: { label: "Clear search", onClick: () => setNote("Search cleared. Showing all 41 orders.") },
    },
    error: {
      meta: "Error 503",
      title: "Couldn’t load orders",
      description: "The shop didn’t answer in time. No order was lost.",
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
