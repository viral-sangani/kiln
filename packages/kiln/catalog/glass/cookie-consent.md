# Cookie consent

Liquid Glass theme · Feedback · component · ported from Arc (MIT)

A cookie banner that opens into a preferences panel and folds into a small button that reopens it, with refusing as easy as accepting and an optional server action for each choice.

```tsx
import { CookieConsent, cookieConsentRead, cookieConsentClear, COOKIE_CONSENT_CATEGORIES } from "@kiln/ui/glass";
```

Search words: cookie banner, gdpr, consent manager, privacy preferences, cmp, onetrust, tracking consent.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Button, CookieConsent, type CookieConsentValue } from "@kiln/ui/glass";
import { useState } from "react";

/* Cookie consent: a bar at the foot of a preview page; the choice shows above it. */
export default function CookieConsentDemo() {
  const [choice, setChoice] = useState<CookieConsentValue | null>(null);
  const [settings, setSettings] = useState(false);
  const allowed = choice ? Object.entries(choice).filter(([, on]) => on).map(([id]) => id) : [];
  return (
    <div className="grid w-full gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="secondary" onClick={() => setSettings(true)}>
          Cookie settings
        </Button>
        <Button size="sm" variant="ghost" disabled={!choice} onClick={() => setChoice(null)}>
          Ask again
        </Button>
        <span className="text-label text-ink-muted">{choice ? `Allowed: ${allowed.join(", ")}` : "No choice yet"}</span>
      </div>
      <div className="relative h-[34rem] w-full overflow-hidden rounded-panel bg-inset">
        <CookieConsent
          strategy="absolute"
          value={choice}
          onValueChange={(next) => setChoice(next)}
          preferencesOpen={settings}
          onPreferencesOpenChange={setSettings}
          policy={{ label: "Cookie policy", onClick: () => setSettings(true) }}
        />
      </div>
    </div>
  );
}
```

## API

### CookieConsent

A cookie consent bar that morphs into a preferences panel and, once a choice is saved, folds into a small floating
button that reopens it. One surface springs between the three shapes. Optional categories start off, refusing is as
easy as accepting, and the choice is reported through `onValueChange` and can be kept in localStorage.

`CookieConsent(props: CookieConsentProps)`. Defaults: `categories = COOKIE_CONSENT_CATEGORIES`, `defaultValue = null`, `version = "1"`, `defaultPreferencesOpen = false`, `position = "bottom"`, `strategy = "fixed"`, `showReopenButton = true`, `name = "consent"`, `className = ""`.

```ts
export interface CookieConsentProps extends Omit<ComponentProps<"div">, "children" | "defaultValue" | "onChange"> {
  /** The groups a visitor chooses between, in order. Defaults to necessary, preferences, analytics and marketing. */
  categories?: CookieConsentCategory[];
  /** The saved choice (controlled). `null` means the visitor has not decided, so the bar shows. */
  value?: CookieConsentValue | null;
  /** The saved choice on first render (uncontrolled). With `storageKey`, a stored choice wins once the page hydrates. */
  defaultValue?: CookieConsentValue | null;
  /** Called with each new choice and how it was made, e.g. (value, { action: "reject-all", updatedAt }). */
  onValueChange?: (value: CookieConsentValue | null, detail: { action: CookieConsentAction; updatedAt: Date }) => void;
  /** Remembers the choice in localStorage under this key, e.g. "shop-consent". Read it elsewhere with `cookieConsentRead`. */
  storageKey?: string;
  /** Change it when the categories or the policy change, to ask again, e.g. "2". */
  version?: string;
  /** Whether the preferences panel is open (controlled), e.g. from a "Cookie settings" link in the footer. */
  preferencesOpen?: boolean;
  /** The panel is open on first render (uncontrolled). */
  defaultPreferencesOpen?: boolean;
  /** Called when the panel opens or closes. */
  onPreferencesOpenChange?: (open: boolean) => void;
  /** A link to the full policy, shown in the bar and the panel, e.g. { label: "Cookie policy", href: "/cookies" }. */
  policy?: { label: string; href?: string; onClick?: () => void };
  /** Where the bar sits. */
  position?: "bottom" | "bottom-left" | "bottom-right";
  /** Fixed pins it to the viewport; Absolute fills the nearest positioned ancestor, for previews. */
  strategy?: "fixed" | "absolute";
  /** After a choice, keep a small button that reopens the panel. */
  showReopenButton?: boolean;
  /** The reopen button's corner. Defaults to the bar's side, or left when the bar is centred. */
  reopenSide?: "left" | "right";
  /** Replace any of the words, e.g. { acceptAll: "Allow all" }. */
  labels?: Partial<CookieConsentLabels>;
  /**
   * Sends each choice to your server before it is kept, e.g. a server action that sets a cookie. It gets a FormData
   * with `choice` ("accept-all", "reject-all" or "save") and one `name` entry per allowed category. While it runs
   * the buttons wait; if it throws, the bar stays open with the error's message and nothing is saved.
   */
  action?: (formData: FormData) => unknown;
  /** The field name for the allowed categories in `action`'s FormData. Default "consent". */
  name?: string;
  /** A message from the server, shown in the bar and the panel, e.g. from your action's state. */
  error?: ReactNode;
}
```

### Also exported

```ts
/** The saved choice, or `null` when there is none or it was saved under another version. Safe on the server. */
function cookieConsentRead(storageKey: string, version = "1"): CookieConsentStored | null

/** Forgets the saved choice, so the bar asks again. A mounted CookieConsent with this `storageKey` shows its bar at once. */
function cookieConsentClear(storageKey: string): void

/** Four common groups; replace them with the ones the site really uses. */
const COOKIE_CONSENT_CATEGORIES: CookieConsentCategory[] = [
  { id: "necessary", label: "Strictly necessary", description: "Sign-in, security and your basket. The site can’t work without these.", required: true },
  { id: "preferences", label: "Preferences", description: "Remember your language, region and display settings." },
  { id: "analytics", label: "Analytics", description: "Count visits and see which pages help, only in aggregate." },
  { id: "marketing", label: "Marketing", description: "Measure campaigns and show relevant ads on other sites." },
]
```

### Types

```ts
/** One group of cookies a visitor can allow or refuse. */
export interface CookieConsentCategory {
  /** Stable key in the saved value, e.g. "analytics". */
  id: string;
  /** The category's name, e.g. "Analytics". */
  label: string;
  /** What it is for, in a sentence, e.g. "Count visits and see which pages help, only in aggregate." */
  description?: string;
  /** Needed for the site to work: always on, with no switch. */
  required?: boolean;
  /** The switch's position before a choice is saved. Optional categories start off unless this is true. */
  defaultEnabled?: boolean;
}

/** Category id to allowed, e.g. { necessary: true, analytics: false }. */
export type CookieConsentValue = Record<string, boolean>;

/** What changed the value: one of the three buttons, or `cookieConsentClear`. */
export type CookieConsentAction = "accept-all" | "reject-all" | "save" | "reset";

/** What is written to localStorage under `storageKey`. */
export interface CookieConsentStored {
  /** The saved choice. */
  value: CookieConsentValue;
  /** The `version` it was saved under. */
  version: string;
  /** When it was saved, as an ISO string. */
  updatedAt: string;
}

export interface CookieConsentLabels {
  /** The bar's sentence. */
  message: ReactNode;
  /** The bar's spoken name. */
  bar: string;
  customize: string;
  acceptAll: string;
  rejectAll: string;
  save: string;
  preferencesTitle: string;
  preferencesDescription: ReactNode;
  /** The spoken name of the button that reopens the panel after a choice. */
  reopen: string;
  /** Shown instead of a switch on required categories. */
  alwaysOn: string;
  /** The spoken name of the panel's close button. */
  close: string;
  /** Read with Save, e.g. "2 of 3 optional categories allowed". `{allowed}` and `{total}` are filled in. */
  allowed: string;
  /** Announced once a choice is saved. */
  saved: string;
  /** Shown when `action` fails without a message of its own. */
  failed: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/feedback/cookie-consent. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/feedback/cookie-consent.tsx`.
