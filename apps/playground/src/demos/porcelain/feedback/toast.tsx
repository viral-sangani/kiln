"use client";

import { Button } from "@kiln/ui/porcelain";
import { useState } from "react";
import { Toaster, toast } from "@kiln/ui/porcelain";

/** The card most of these demos sit on, the way they would in an app. */
const card = "w-full rounded-panel bg-panel shadow-resting";

const panel = `${card} p-4`;

// ─── Toast ──────────────────────────────────────────────────────────────────────────────────────
const DRAFT_TITLES = ["Q3 planning notes", "Hiring plan, design team", "Offsite agenda"];

/** A pretend export that takes a couple of seconds, then hands back the file it made. */
const exportContacts = () => new Promise<string>((resolve) => window.setTimeout(() => resolve("contacts-2026-12-10.csv"), 1800));

export default function ToastDemo() {
  const [archived, setArchived] = useState(0);
  const archive = () => {
    const title = DRAFT_TITLES[archived % DRAFT_TITLES.length];
    setArchived((n) => n + 1);
    // Undo turns the same toast into its result instead of stacking a second one.
    toast(`“${title}” archived`, {
      description: "Find it under Archive for 30 days.",
      action: { label: "Undo", onClick: (id) => toast.success("Draft restored", { id, description: `“${title}” is back in Drafts.` }) },
    });
  };
  return (
    <div className={`${panel} flex flex-col gap-4`}>
      <div className="flex flex-col gap-1">
        <p className="text-body font-medium leading-5 text-ink">Workspace actions</p>
        <p className="text-label leading-5 text-ink-muted">Each button reports back with a toast. Hover the stack to fan it out, swipe one away, or press F8.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" onClick={() => toast.success("Profile saved", { description: "Your new display name is live." })}>
          Save profile
        </Button>
        <Button size="sm" variant="secondary" onClick={archive}>
          Archive draft
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onClick={() =>
            toast.promise(exportContacts, {
              loading: { title: "Exporting contacts", description: "1,284 rows" },
              success: (file) => ({ title: "Export ready", description: `${file} is in your downloads.` }),
              error: "Export failed",
            })
          }
        >
          Export contacts
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onClick={() =>
            toast.error("Payment failed", {
              description: "The card ending 0119 was declined.",
              action: { label: "Update card", onClick: () => toast.info("Opening billing settings") },
            })
          }
        >
          Charge card
        </Button>
      </div>
      {/* Mount one Toaster near the root of the app; toast() works from anywhere after that. */}
      <Toaster position="bottom-right" />
    </div>
  );
}
