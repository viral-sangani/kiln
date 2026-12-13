/* The same scene as Kiln's switch demo, built from the UI Stacks original. */
import { Switch } from "../components/choice/switch";
import { useState } from "react";

/* Switch: notification settings rows, one locked on by an admin. */
export default function SwitchDemo() {
  const [prefs, setPrefs] = useState({ email: true, push: false, digest: true });
  const set = (key: keyof typeof prefs) => (on: boolean) => setPrefs((p) => ({ ...p, [key]: on }));
  const channels = [prefs.email && "email", prefs.push && "push"].filter(Boolean).join(" and ");
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <Switch side="left" label="Email notifications" description="Mentions, assignments and replies." checked={prefs.email} onCheckedChange={set("email")} />
      <Switch side="left" label="Push notifications" description="On this device, outside quiet hours." checked={prefs.push} onCheckedChange={set("push")} />
      <Switch side="left" label="Weekly digest" description="A Monday recap of what moved." checked={prefs.digest} onCheckedChange={set("digest")} />
      <Switch side="left" label="Sign-in alerts" description="Required by your workspace admin." checked disabled />
      <p aria-live="polite" className="border-t border-border pt-3 text-[13px] text-fg-muted">
        {channels ? `New activity reaches you by ${channels}.` : "You won't hear about new activity until you check in."}
      </p>
    </div>
  );
}
