# Switch

Liquid Glass theme · Choice · component · ported from UI Stacks (MIT)

A setting that turns on or off the moment it is flipped, with a label and a hint.

```tsx
import { Switch } from "@kiln/ui/glass";
```

Search words: toggle, switch, on off, settings toggle, preference.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Switch } from "@kiln/ui/glass";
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

`Switch(props: SwitchProps)`. Defaults: `defaultChecked = false`, `size = "md"`, `side = "right"`, `className = ""`.

```ts
export interface SwitchProps extends Omit<ComponentProps<"button">, "type" | "role" | "value" | "defaultValue"> {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  size?: "md" | "sm";
  /** Which side the label sits on. "left" stretches the row: label left, switch right. */
  side?: "right" | "left";
  label?: ReactNode;
  description?: ReactNode;
  /** Class for the row that holds the switch and its text. */
  className?: string;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/choice/switch.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/choice/switch` in the playground.
