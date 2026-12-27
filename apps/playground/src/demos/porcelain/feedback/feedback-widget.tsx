"use client";

import { FeedbackWidget, Switch } from "@kilnui/react/porcelain";
import { useState } from "react";

/* Feedback widget: in the corner of the shop page. It sends after a short wait, or fails, to show the error. */
export default function FeedbackWidgetDemo() {
  const [fail, setFail] = useState(false);
  // Stands in for your server. With a server action, pass it as `action` instead and the message posts as a form.
  const send = () => new Promise<void>((resolve, reject) => setTimeout(() => (fail ? reject(new Error("We couldn't send that. Check your connection and try again.")) : resolve()), 900));
  return (
    <div className="grid w-full gap-3">
      <Switch label="Fail the next send" checked={fail} onCheckedChange={setFail} />
      <div className="relative h-80 w-full overflow-hidden rounded-panel bg-inset">
        <div className="grid gap-2 p-5">
          <p className="text-body font-medium leading-5 text-ink">This week's bread</p>
          <p className="max-w-[28rem] text-label leading-5 text-ink-muted">White sourdough, dark rye, spelt and seeds. Orders close on Friday at 6 pm.</p>
        </div>
        <FeedbackWidget strategy="absolute" title="How was ordering?" placeholder="Tell us what was hard, or what you'd like us to bake" onSubmit={send} />
      </div>
    </div>
  );
}
