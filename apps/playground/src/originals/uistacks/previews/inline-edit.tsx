/* The same scene as Kiln's inline-edit demo, built from the UI Stacks original. */
import { InlineEdit } from "../components/text-entry/inline-edit";
import { useState } from "react";

const EMAIL = /^[^\s@,;<>]+@[^\s@,;<>]+\.[a-z]{2,}$/i;

const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export default function InlineEditDemo() {
  const [activity, setActivity] = useState("Last edited by Priya Raman on December 3");
  // A pretend server round trip, so the row shows Saving and then Saved.
  const saveAs = (field: string) => () => pause(700).then(() => setActivity(`You changed the ${field} just now`));
  return (
    <div className="w-full max-w-[360px] rounded-[20px] bg-surface p-4 shadow-[var(--shadow-card)]">
      <InlineEdit
        variant="title"
        aria-label="Project name"
        defaultValue="Q3 launch plan"
        validate={(v) => (v ? null : "Give the project a name.")}
        onSave={saveAs("project name")}
      />
      <div className="mt-3 flex flex-col gap-1">
        <InlineEdit label="Owner" defaultValue="Priya Raman" onSave={saveAs("owner")} />
        <InlineEdit
          label="Contact email"
          type="email"
          defaultValue="priya.raman@example.com"
          validate={(v) => (EMAIL.test(v) ? null : "Enter an email like name@company.com.")}
          onSave={saveAs("contact email")}
        />
        <InlineEdit label="Budget code" placeholder="Add a code" maxLength={12} onSave={saveAs("budget code")} />
      </div>
      <p role="status" className="mt-3 text-[12px] text-fg-muted">
        {activity}
      </p>
    </div>
  );
}
