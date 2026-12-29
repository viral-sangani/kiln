"use client";

import { Button, Toaster, toast } from "@kilnui/react/porcelain";
import { useState } from "react";

/* Toast: the bakery's shop admin, where each action reports back. */
const LOAVES = ["Dark rye", "Spelt and seeds", "Cinnamon knots"];

/** Stands in for building the baking list on the server: takes a moment, then hands back the file it made. */
const bakingList = () => new Promise<string>((resolve) => window.setTimeout(() => resolve("baking-list-saturday.pdf"), 1800));

export default function ToastDemo() {
  const [removed, setRemoved] = useState(0);
  const remove = () => {
    const loaf = LOAVES[removed % LOAVES.length];
    setRemoved((n) => n + 1);
    // Undo turns the same toast into its result instead of stacking a second one.
    toast(`${loaf} taken off this week`, {
      description: "Customers can't order it until you add it back.",
      action: { label: "Undo", onClick: (id) => toast.success(`${loaf} is back`, { id, description: "It shows in the shop again." }) },
    });
  };
  return (
    <>
      <div className="flex w-full flex-col gap-4 rounded-panel bg-panel p-4 shadow-resting">
        <div className="flex flex-col gap-1">
          <p className="text-body font-medium leading-5 text-ink">This week's bread</p>
          <p className="text-label leading-5 text-ink-muted">Each button reports back with a toast. Hover the stack to fan it out, swipe one away, or press F8.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={() => toast.success("Prices saved", { description: "The shop shows them from now on." })}>
            Save prices
          </Button>
          <Button size="sm" variant="secondary" onClick={remove}>
            Take a loaf off
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() =>
              toast.promise(bakingList, {
                loading: { title: "Making the baking list", description: "41 orders, 63 loaves" },
                success: (file) => ({ title: "Baking list ready", description: `${file} is in your downloads.` }),
                error: "The baking list couldn't be made",
              })
            }
          >
            Print baking list
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() =>
              toast.error("Joe's payment failed", {
                description: "His card was declined. We can email him a link to pay.",
                action: { label: "Email Joe", onClick: () => toast.info("Payment link sent to Joe") },
              })
            }
          >
            Take weekly payments
          </Button>
        </div>
      </div>
      {/* Mount one Toaster near the root of the app; toast() works from anywhere after that. */}
      <Toaster position="bottom-right" />
    </>
  );
}
