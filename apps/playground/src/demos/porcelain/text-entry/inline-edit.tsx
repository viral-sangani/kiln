"use client";

import { InlineEdit } from "@kilnui/react/porcelain";
import { useState } from "react";

const EMAIL = /^[^\s@,;<>]+@[^\s@,;<>]+\.[a-z]{2,}$/i;

const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export default function InlineEditDemo() {
  const [activity, setActivity] = useState("Checked in by Theo at the counter");
  // A pretend server round trip, so the row shows Saving and then Saved.
  const saveAs = (field: string) => () => pause(700).then(() => setActivity(`You changed the ${field} just now`));
  return (
    <div className="w-full max-w-[360px] rounded-panel bg-panel p-4 shadow-resting">
      <InlineEdit
        variant="title"
        aria-label="Repair title"
        defaultValue="Full service, Surly Long Haul Trucker"
        validate={(v) => (v ? null : "Give the repair a title.")}
        onSave={saveAs("title")}
      />
      <div className="mt-3 flex flex-col gap-1">
        <InlineEdit label="Customer" defaultValue="Ines Duarte" onSave={saveAs("customer")} />
        <InlineEdit
          label="Email"
          type="email"
          defaultValue="ines.duarte@example.com"
          validate={(v) => (EMAIL.test(v) ? null : "Enter an email like ines@example.com.")}
          onSave={saveAs("email")}
        />
        <InlineEdit label="Frame number" placeholder="Add the number" maxLength={14} onSave={saveAs("frame number")} />
      </div>
      <p role="status" className="mt-3 text-caption text-ink-muted">
        {activity}
      </p>
    </div>
  );
}
