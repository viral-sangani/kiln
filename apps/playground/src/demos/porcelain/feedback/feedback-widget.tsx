"use client";

import { FeedbackWidget, Switch } from "@kiln/ui/porcelain";
import { useState } from "react";

/* Feedback widget: in the corner of a page, sending after a short wait (or failing, to show the error). */
export default function FeedbackWidgetDemo() {
  const [fail, setFail] = useState(false);
  const send = () => new Promise<void>((resolve, reject) => setTimeout(() => (fail ? reject(new Error("Offline")) : resolve()), 900));
  return (
    <div className="grid w-full gap-3">
      <Switch label="Fail the next send" checked={fail} onCheckedChange={setFail} />
      <div className="relative h-80 w-full overflow-hidden rounded-panel bg-inset">
        <div className="grid gap-2 p-5" aria-hidden>
          <div className="h-3 w-2/5 rounded-mini bg-rail-strong" />
          <div className="h-2.5 w-4/5 rounded-mini bg-rail" />
          <div className="h-2.5 w-3/5 rounded-mini bg-rail" />
        </div>
        <FeedbackWidget strategy="absolute" onSubmit={send} />
      </div>
    </div>
  );
}
