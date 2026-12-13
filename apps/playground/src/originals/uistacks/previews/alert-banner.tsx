/* The same scene as Kiln's alert-banner demo, built from the UI Stacks original. */
import { AlertBanner } from "../components/feedback/alert-banner";
import { Button } from "../components/actions/button";
import { useState } from "react";

// ─── Alert banner ───────────────────────────────────────────────────────────────────────────────
export default function AlertBannerDemo() {
  const [open, setOpen] = useState(true);
  const [updated, setUpdated] = useState(false);
  return (
    <div className="flex w-full flex-col gap-3">
      <AlertBanner variant="info" title="Maintenance on Sunday, 02:00 to 03:00 UTC">
        Exports pause during the window. Scheduled invoices still go out on time.
      </AlertBanner>
      <AlertBanner
        variant={updated ? "success" : "danger"}
        title={updated ? "Card updated" : "Payment failed"}
        action={updated ? undefined : { label: "Update card", onClick: () => setUpdated(true) }}
        dismissible
        dismissLabel="Dismiss billing alert"
        open={open}
        onOpenChange={setOpen}
      >
        {updated
          ? "The card ending 0193 will be charged $48.00 on Dec 14."
          : "The card ending 4821 was declined. Update it by Dec 14 to keep your Pro plan."}
      </AlertBanner>
      {(!open || updated) && (
        <div className="flex justify-center">
          <Button
            size="xs"
            variant="ghost"
            onClick={() => {
              setUpdated(false);
              setOpen(true);
            }}
          >
            Reset billing alert
          </Button>
        </div>
      )}
    </div>
  );
}
