# Access request

Liquid Glass theme · AI agents · recipe · original Kiln work

Choose which permissions to grant an assistant and how long access lasts.

```tsx
import { AccessRequest } from "@kilnui/react/glass";
```

Search words: permissions, oauth consent, scopes, app permissions, connect app, grant access, permission sheet, agent permissions, authorize.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { AccessRequest, Button, type AccessRequestGrant } from "@kilnui/react/glass";
import { Banknote, Eye, Leaf, Receipt, ShieldAlert } from "lucide-react";
import { useState } from "react";

/* A plant shop's assistant asks for the till. Seeing sales is needed; paying suppliers is on but limited; changing bank
   details is left off for the owner to decide. */
const SCOPES = [
  { id: "see-sales", label: "See sales and payouts", description: "Read only", icon: <Eye />, required: true },
  { id: "pay-suppliers", label: "Pay saved suppliers", description: "Up to $400 a day", icon: <Banknote /> },
  { id: "bank-details", label: "Change bank details", description: "Asks you every time", icon: <ShieldAlert /> },
];
const DURATIONS = [
  { value: "hour", label: "1 hour" },
  { value: "today", label: "Today" },
  { value: "always", label: "Always" },
];

export default function AccessRequestDemo() {
  const [answer, setAnswer] = useState<AccessRequestGrant | "denied" | null>(null);
  if (answer) {
    return (
      <div className="flex max-w-xs flex-col items-center gap-3 text-center">
        <p role="status" className="text-body leading-5 text-ink">
          {answer === "denied" ? "Juniper can't use Till." : `Juniper has ${answer.scopes.length} of ${SCOPES.length} permissions. Access lasts ${answer.duration === "hour" ? "one hour" : answer.duration === "today" ? "until tonight" : "until you revoke it"}.`}
        </p>
        <Button size="sm" variant="secondary" onClick={() => setAnswer(null)}>
          Ask again
        </Button>
      </div>
    );
  }
  return (
    <AccessRequest
      headingLevel={3}
      title="Let Juniper use Till?"
      description="You can change this any time in Apps."
      requester={
        <span className="grid size-14 place-items-center rounded-full bg-contrast text-on-contrast">
          <Leaf size={24} />
        </span>
      }
      resource={
        <span className="grid size-14 place-items-center rounded-nested text-spotlight" style={{ background: "oklch(0.72 0.18 42)" }}>
          <Receipt size={24} />
        </span>
      }
      scopes={SCOPES}
      defaultValue={["pay-suppliers"]}
      durations={DURATIONS}
      defaultDuration="today"
      onAllow={setAnswer}
      onDeny={() => setAnswer("denied")}
    />
  );
}
```

## API

### AccessRequest

The moment an assistant asks for an app: who asks, for what, which powers it gets and how long they last. Every power
is a switch the person can turn off before allowing, so yes never means everything.

`AccessRequest(props: AccessRequestProps)`. Defaults: `defaultValue = []`, `variant = "card"`, `headingLevel = 2`, `className = ""`.

```ts
export interface AccessRequestProps extends Omit<ComponentProps<"section">, "title" | "children" | "defaultValue" | "onChange" | "onDurationChange" | "resource"> {
  /** The question, e.g. "Let Juniper use Till?". */
  title: string;
  /** A line under it, e.g. "You can change this any time in Apps". */
  description?: string;
  /** Who asks, as a 56 px visual, e.g. an Avatar or the assistant's mark. */
  requester?: ReactNode;
  /** What it asks for, as a 56 px visual, e.g. the app's icon on its colour. */
  resource?: ReactNode;
  /** What it could do, one switch each, mildest first. */
  scopes: AccessRequestScope[];
  /** The ids of the allowed scopes, when you control them. */
  value?: string[];
  /** The ids on at first, uncontrolled. Leave the risky ones out. Default: only the required ones. */
  defaultValue?: string[];
  /** Called with the allowed ids when a switch turns. */
  onValueChange?: (allowed: string[]) => void;
  /** How long access can last, two to four choices, e.g. an hour, today, always. Leave it out for no limit. */
  durations?: AccessRequestDuration[];
  /** The chosen duration, when you control it. */
  duration?: string;
  /** The duration chosen at first, uncontrolled. Defaults to the first, which should be the shortest. */
  defaultDuration?: string;
  /** Called with the new duration. */
  onDurationChange?: (duration: string) => void;
  /** Called with what was allowed, e.g. ({ scopes, duration }) => grant(scopes, duration). */
  onAllow?: (grant: AccessRequestGrant) => void;
  /** Called when the person says no. */
  onDeny?: () => void;
  /** "card" has its own surface; "plain" has none, for inside a Bottom sheet or a Dialog. Default "card". */
  variant?: "card" | "plain";
  /** The title's heading level (default 2). */
  headingLevel?: 2 | 3 | 4;
  /** Replaces its words, e.g. `{ allow: "Erlauben", deny: "Nicht jetzt" }`. */
  labels?: Partial<AccessRequestLabels>;
}
```

### Also exported

```ts
/** Every word Access request writes itself. */
const accessRequestLabels = {
  allow: "Allow",
  deny: "Not now",
  /** Names the durations. */
  duration: "For how long",
  /** Shown in place of the description while everything is off. */
  none: "Turn on at least one to allow access.",
}
```

### Types

```ts
export interface AccessRequestScope {
  /** Unique key, and what `value` holds while it is allowed, e.g. "pay-suppliers". */
  id: string;
  /** What it lets the assistant do, in plain words, e.g. "Pay saved suppliers". */
  label: string;
  /** Its limit, e.g. "Up to $400 a day". */
  description?: string;
  /** A 20 px glyph, e.g. `<Eye />`. */
  icon?: ReactNode;
  /** The app can't work without it: it stays on and can't be switched off. */
  required?: boolean;
}

export interface AccessRequestDuration {
  /** The value reported, e.g. "today". */
  value: string;
  /** What the segment says, e.g. "Today". */
  label: string;
}

/** What the person allowed. */
export interface AccessRequestGrant {
  /** The ids of the scopes left on, in the order of `scopes`. */
  scopes: string[];
  /** The chosen duration's value; undefined when no durations were offered. */
  duration?: string;
}

export type AccessRequestLabels = typeof accessRequestLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/ai-agents/access-request. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/ai-agents/access-request.tsx`.
