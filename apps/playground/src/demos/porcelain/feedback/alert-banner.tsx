"use client";

import { AlertBanner, Button } from "@kilnui/react/porcelain";
import { useState } from "react";

export default function AlertBannerDemo() {
  const [open, setOpen] = useState(true);
  const [updated, setUpdated] = useState(false);
  return (
    <div className="flex w-full flex-col gap-3">
      <AlertBanner variant="info" title="Collection starts at 9:00 this Saturday">
        The village market is on Mill Lane until 9, so we open an hour later. Orders close at the usual time.
      </AlertBanner>
      <AlertBanner
        variant={updated ? "success" : "danger"}
        title={updated ? "Card updated" : "Your weekly order wasn't paid"}
        action={updated ? undefined : { label: "Update card", onClick: () => setUpdated(true) }}
        dismissible
        dismissLabel="Dismiss payment alert"
        open={open}
        onOpenChange={setOpen}
      >
        {updated
          ? "Your dark rye is paid and will be ready on Saturday."
          : "The card ending 4821 was declined. Update it by Friday at 6 pm to keep Saturday's loaf."}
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
            Show the payment alert again
          </Button>
        </div>
      )}
    </div>
  );
}
