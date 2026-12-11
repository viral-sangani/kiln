# Newsletter signup

Porcelain theme · Marketing · component · ported from UI Stacks (MIT)

An email capture card that checks the address, shows a sending state and settles into Check your inbox.

```tsx
import { NewsletterSignup } from "@kiln/ui/porcelain";
```

Search words: newsletter, email capture, subscribe, mailing list, signup form.

## Example

```tsx
"use client";

import { NewsletterSignup } from "@kiln/ui/porcelain";

/** Stands in for a network call: resolves after `ms`. Nothing is sent anywhere. */
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export default function NewsletterSignupExample() {
  return (
    <NewsletterSignup
      title="Get the Kiln changelog by email"
      description="New components, fixes and upgrade notes, once a month."
      onSubscribe={() => wait(900)}
    />
  );
}
```

## API

### NewsletterSignup

An email capture card: heading, one line, and the address field with its Subscribe button in one pill. The address
is checked before sending (an inline error line), the button shows a sending state while `onSubscribe` runs, and
the card settles into "Check your inbox" with the address and a way back to the form.

`NewsletterSignup(props: NewsletterSignupProps)`. Defaults: `title = "Get the changelog by email"`, `description = "New components and fixes, once a month."`, `placeholder = "you@company.com"`, `buttonLabel = "Subscribe"`, `privacy = "One email a month. Leave with one click."`, `successTitle = "Check your inbox"`, `resetLabel = "Use another email"`, `errorMessage = "We couldn't sign you up. Try again in a moment."`, `className = ""`.

```ts
export interface NewsletterSignupProps {
  /** The heading. */
  title?: ReactNode;
  /** One line under the heading. */
  description?: ReactNode;
  placeholder?: string;
  buttonLabel?: string;
  /** Called with the address after it passes the format check. Return a promise: while it runs the button shows a
   *  sending state; a rejection shows its message (or `errorMessage`) as the error line. */
  onSubscribe: (email: string) => Promise<unknown> | void;
  /** A small note under the field, e.g. how often you write. `false` hides it. */
  privacy?: ReactNode | false;
  /** The heading of the success state. Default "Check your inbox". */
  successTitle?: ReactNode;
  /** The button that returns to the form with the address kept. Default "Use another email". */
  resetLabel?: string;
  /** Shown when `onSubscribe` rejects without a message. */
  errorMessage?: string;
  className?: string;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/marketing/newsletter-signup.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=porcelain#/marketing/newsletter-signup` in the playground.
