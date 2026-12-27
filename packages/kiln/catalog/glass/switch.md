# Switch

Liquid Glass theme · Choice · component · ported from UI Stacks (MIT)

A setting that turns on or off the moment it is flipped, with a label and a hint.

```tsx
import { Switch } from "@kilnui/react/glass";
```

Search words: toggle, switch, on off, settings toggle, preference.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Switch } from "@kilnui/react/glass";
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
      <p aria-live="polite" className="border-t border-line pt-3 text-label text-ink-muted">
        {channels ? `New activity reaches you by ${channels}.` : "You won't hear about new activity until you check in."}
      </p>
    </div>
  );
}
```

## API

### Switch

`Switch(props: SwitchProps)`. Defaults: `defaultChecked = false`, `size = "md"`, `side = "right"`, `value = "on"`, `className = ""`.

```ts
export interface SwitchProps extends Omit<ComponentProps<"button">, "type" | "role" | "value" | "defaultValue"> {
  /** Controlled state. */
  checked?: boolean;
  /** Starting state when uncontrolled; a form reset goes back to it. */
  defaultChecked?: boolean;
  /** Called with the new state. */
  onCheckedChange?: (checked: boolean) => void;
  /** Track 36 × 20 px (md) or 28 × 16 px (sm); either way the target is 24 px high. */
  size?: "md" | "sm";
  /** Which side the label sits on. "left" stretches the row: label left, switch right. */
  side?: "right" | "left";
  /** Text beside the switch that names it. Without one, pass aria-label. */
  label?: ReactNode;
  /** A muted line under the label. */
  description?: ReactNode;
  /** Posts `value` under this name while on, and nothing while off, like a native check box. */
  name?: string;
  /** What posts while on. Default "on", as a native check box. */
  value?: string;
  /** Stops the form from being sent while off, e.g. for "I accept the terms". */
  required?: boolean;
  /** Class for the row that holds the switch and its text. */
  className?: string;
  /** The words it writes itself, to translate them, e.g. `{ toggle: "Umschalten" }`. */
  labels?: Partial<SwitchLabels>;
}
```

### Types

```ts
/** Every word Switch writes itself. */
export interface SwitchLabels {
  /** Names a switch with no `label`: "Toggle". */
  toggle: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/choice/switch. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/choice/switch.tsx`.
