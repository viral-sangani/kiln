# Newsletter signup

Liquid Glass theme · Marketing · component · ported from UI Stacks (MIT)

An email capture card that checks the address, shows a sending state and settles into Check your inbox, optionally under a stack of past issues.

```tsx
import { NewsletterSignup } from "@kiln/ui/glass";
```

Search words: newsletter, email capture, subscribe, mailing list, signup form, issue stack, past issues.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { NewsletterSignup } from "@kiln/ui/glass";
import {
  BookOpen,
  ChartColumn,
  Code,
  Contrast,
  Keyboard,
  MessageSquare,
  MousePointerClick,
  Palette,
  SquareTerminal,
  Type,
} from "lucide-react";

/** Stands in for a network call: resolves after `ms`. Nothing is sent anywhere. */
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// ─── Newsletter signup ──────────────────────────────────────────────────────────────────────────
/** Past issues for the tray, newest first; the upcoming one lands on top when someone subscribes. */
const NEWSLETTER_ISSUES = {
  name: "Kiln Dispatch",
  upcoming: {
    number: 25,
    date: "Thursday, January 7",
    subject: "Tokens that survive a rebrand",
    stories: [
      { title: "Naming colours by role, not by hue", minutes: 5, icon: <Palette size={16} strokeWidth={1.75} /> },
      { title: "A type scale that reads at 12 px", minutes: 4, icon: <Type size={16} strokeWidth={1.75} /> },
      { title: "Checking contrast in both modes", minutes: 6, icon: <Contrast size={16} strokeWidth={1.75} /> },
    ],
  },
  recent: [
    {
      number: 24,
      date: "Thursday, December 3",
      subject: "Charts that follow your theme",
      stories: [
        { title: "Five data colours, one accent", minutes: 4, icon: <ChartColumn size={16} strokeWidth={1.75} /> },
        { title: "Keyboard paths through a scatter plot", minutes: 6, icon: <Keyboard size={16} strokeWidth={1.75} /> },
        { title: "Writing alt text for a sparkline", minutes: 3, icon: <BookOpen size={16} strokeWidth={1.75} /> },
      ],
    },
    {
      number: 23,
      date: "Thursday, November 5",
      subject: "Press states you can feel",
      stories: [
        { title: "How far a button should sink", minutes: 3, icon: <MousePointerClick size={16} strokeWidth={1.75} /> },
        { title: "Motion that finishes in 300 ms", minutes: 5, icon: <Code size={16} strokeWidth={1.75} /> },
        { title: "When to skip the animation", minutes: 4, icon: <SquareTerminal size={16} strokeWidth={1.75} /> },
      ],
    },
    {
      number: 22,
      date: "Thursday, October 1",
      subject: "Empty states worth reading",
      stories: [
        { title: "One sentence, one next step", minutes: 4, icon: <MessageSquare size={16} strokeWidth={1.75} /> },
        { title: "Illustrations without the clip art", minutes: 5, icon: <Palette size={16} strokeWidth={1.75} /> },
        { title: "Search that admits it found nothing", minutes: 3, icon: <BookOpen size={16} strokeWidth={1.75} /> },
      ],
    },
  ],
};

export default function NewsletterSignupExample() {
  return (
    <NewsletterSignup
      title="Get the Kiln changelog by email"
      description="New components, fixes and upgrade notes, once a month."
      onSubscribe={() => wait(900)}
      issues={NEWSLETTER_ISSUES}
    />
  );
}
```

## API

### NewsletterSignup

An email capture card: heading, one line, and the address field with its Subscribe button in one pill. The address
is checked before sending (an inline error line), the button shows a sending state while `onSubscribe` runs, and
the card settles into "Check your inbox" with the address and a way back to the form. With `issues`, a tray at the
top holds a stack of recent issues, and subscribing drops the next one, addressed to the reader, onto the front.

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
  /** A stack of recent issues in a tray at the top of the card. On success the upcoming issue, addressed to the new
   *  reader, lands on the front and the others step back. Leave it out for the plain card. */
  issues?: NewsletterSignupPublication;
  className?: string;
}
```

### Types

```ts
/** One story teased in an issue. */
export interface NewsletterSignupStory {
  /** e.g. "Naming colours by role, not by hue". */
  title: string;
  /** Reading time in minutes, e.g. 5. */
  minutes: number;
  /** A square thumbnail, e.g. "/issues/52/reading-nook.jpg". It is decorative, so it has no alt text. */
  image?: string;
  /** Shown on a neutral tile when there is no image, e.g. <BookOpen size={16} strokeWidth={1.75} />. */
  icon?: ReactNode;
}

/** One issue as it appears on the stack. */
export interface NewsletterSignupIssue {
  /** e.g. 52. */
  number: number;
  /** The send date as it should read, e.g. "Thursday, January 7". */
  date: string;
  /** e.g. "Tokens that survive a rebrand". */
  subject: string;
  /** Up to three stories; any more are left out. */
  stories: NewsletterSignupStory[];
}

/** The newsletter behind the form: its recent issues, and the next one, which joins them when someone subscribes. */
export interface NewsletterSignupPublication {
  /** The masthead, e.g. "Slow Pixels". */
  name: string;
  /** The next issue. On success it lands on the front of the stack, addressed to the new reader. */
  upcoming: NewsletterSignupIssue;
  /** Recent issues, newest first; the first three make the stack. */
  recent: NewsletterSignupIssue[];
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/marketing/newsletter-signup.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/marketing/newsletter-signup` in the playground.
