# Newsletter signup

Liquid Glass theme · Marketing · component · based on UI Stacks (MIT)

An email signup that posts like a real form, checks the address, shows server errors and settles into Check your inbox, optionally under a stack of past issues.

```tsx
import { NewsletterSignup, newsletterSignupLabels } from "@kiln/ui/glass";
```

Search words: newsletter, email capture, subscribe, mailing list, signup form, issue stack, past issues, server action.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { NewsletterSignup } from "@kiln/ui/glass";
import { CalendarDays, Croissant, Flame, Leaf, Sprout, Sun, Wheat } from "lucide-react";

/** Stands in for your server: waits a moment as a real request would. Nothing is sent anywhere. */
const subscribe = () => new Promise<void>((resolve) => setTimeout(resolve, 900));

/** Past letters for the stack, newest first; the next one lands on top when someone subscribes. */
const LETTERS = {
  name: "Notes from the bakery",
  upcoming: {
    number: 13,
    date: "Friday, April 2",
    subject: "Hot cross buns, and why they take two days",
    stories: [
      { title: "The spice mix we have used since 1988", minutes: 3, icon: <Flame size={16} strokeWidth={1.75} /> },
      { title: "Easter opening hours", minutes: 1, icon: <CalendarDays size={16} strokeWidth={1.75} /> },
      { title: "Ordering for a crowd", minutes: 2, icon: <Croissant size={16} strokeWidth={1.75} /> },
    ],
  },
  recent: [
    {
      number: 12,
      date: "Friday, March 5",
      subject: "Weekly orders are here",
      stories: [
        { title: "Choose your loaf once", minutes: 2, icon: <CalendarDays size={16} strokeWidth={1.75} /> },
        { title: "Why rye needs a longer rest", minutes: 4, icon: <Wheat size={16} strokeWidth={1.75} /> },
        { title: "The mill we buy our flour from", minutes: 5, icon: <Sprout size={16} strokeWidth={1.75} /> },
      ],
    },
    {
      number: 11,
      date: "Friday, February 5",
      subject: "Baking through the cold snap",
      stories: [
        { title: "What frost does to a starter", minutes: 3, icon: <Leaf size={16} strokeWidth={1.75} /> },
        { title: "Soup loaves are back", minutes: 1, icon: <Croissant size={16} strokeWidth={1.75} /> },
        { title: "A warm corner for proving at home", minutes: 2, icon: <Flame size={16} strokeWidth={1.75} /> },
      ],
    },
    {
      number: 10,
      date: "Friday, January 8",
      subject: "A quiet January",
      stories: [
        { title: "Shorter hours until the 20th", minutes: 1, icon: <CalendarDays size={16} strokeWidth={1.75} /> },
        { title: "Spelt, seeds and a new tin", minutes: 3, icon: <Wheat size={16} strokeWidth={1.75} /> },
        { title: "Morning light in the bakehouse", minutes: 2, icon: <Sun size={16} strokeWidth={1.75} /> },
      ],
    },
  ],
};

export default function NewsletterSignupExample() {
  return (
    <NewsletterSignup
      title="A letter from the bakery, once a month"
      description="What we're baking, when orders open for the holidays, and the odd recipe."
      privacy="One email a month. Leave with one click."
      onSubscribe={subscribe}
      issues={LETTERS}
    />
  );
}
```

## API

### NewsletterSignup

An email capture card: heading, one line, and the address field with its Subscribe button in one pill. The address
is checked before sending (an inline error line), the button shows a sending state, and the card settles into
"Check your inbox" with the address and a way back to the form. It sends through `onSubscribe` on the client, or as a
real form to `action`, a URL or a React form action; a server's message comes back through `error`. With `issues`, a
tray at the top holds a stack of recent issues, and subscribing drops the next one, addressed to the reader, onto the
front.

`NewsletterSignup(props: NewsletterSignupProps)`. Defaults: `title = "Subscribe by email"`, `method = "post"`, `name = "email"`, `defaultValue = ""`, `className = ""`.

```ts
export interface NewsletterSignupProps extends Omit<ComponentProps<"section">, "title" | "children" | "onSubmit"> {
  /** The heading, e.g. "Bread notes, once a month". */
  title?: ReactNode;
  /** One line under the heading, e.g. "What's baking, and when the shop opens for orders." */
  description?: ReactNode;
  /** A small note under the field, e.g. "One email a month. Leave with one click." */
  privacy?: ReactNode;
  /** Runs on the client with the address once it passes the check, e.g. `(email) => api.subscribe(email)`. Return a
   *  promise: the button shows Sending until it settles, and a rejection's message is the error line. */
  onSubscribe?: (email: string) => Promise<unknown> | void;
  /** Where the form posts without `onSubscribe`: a URL ("/subscribe") the browser posts to, or a React form action that
   *  gets the FormData. A thrown error's message is the error line. */
  action?: SignupAction;
  /** How a URL `action` is sent (default "post"). */
  method?: "post" | "get";
  /** The field's name in the posted form (default "email"). */
  name?: string;
  /** A message from the server, e.g. from your action's state or a page it rendered. It shows until the field is edited. */
  error?: ReactNode;
  /** Idle, sending or done, when you track it yourself, e.g. from `useActionState`. */
  status?: SignupStatus;
  /** Where it starts, e.g. "done" on the page a URL `action` answers with. */
  defaultStatus?: SignupStatus;
  /** Called when the status changes. */
  onStatusChange?: (status: SignupStatus) => void;
  /** The address that was sent, for a form that starts done. */
  defaultValue?: string;
  /** A stack of recent issues in a tray at the top of the card. On success the upcoming issue, addressed to the new
   *  reader, lands on the front and the others step back. Leave it out for the plain card. */
  issues?: NewsletterSignupPublication;
  /** Replace any built-in word, e.g. for another language. */
  labels?: Partial<NewsletterSignupLabels>;
}
```

### Also exported

```ts
/** Every word the form writes itself. `{email}` is filled in. */
const newsletterSignupLabels // 15 keys
```

### Types

```ts
/** One story teased in an issue. */
export interface NewsletterSignupStory {
  /** e.g. "Why rye needs a longer rest". */
  title: string;
  /** Reading time in minutes, e.g. 5. */
  minutes: number;
  /** A square thumbnail, e.g. "/letters/12/rye.jpg". It is decorative, so it has no alt text. */
  image?: string;
  /** Shown on a neutral tile when there is no image, e.g. <BookOpen size={16} strokeWidth={1.75} />. */
  icon?: ReactNode;
}

/** One issue as it appears on the stack. */
export interface NewsletterSignupIssue {
  /** The issue number, e.g. 12. */
  number: number;
  /** The send date as it should read, e.g. "Friday, March 6". */
  date: string;
  /** e.g. "The first spring loaves". */
  subject: string;
  /** Up to three stories; any more are left out. */
  stories: NewsletterSignupStory[];
}

/** The newsletter behind the form: its recent issues, and the next one, which joins them when someone subscribes. */
export interface NewsletterSignupPublication {
  /** The masthead, e.g. "Notes from the bakery". */
  name: string;
  /** The next issue. On success it lands on the front of the stack, addressed to the new reader. */
  upcoming: NewsletterSignupIssue;
  /** Recent issues, newest first; the first three make the stack. */
  recent: NewsletterSignupIssue[];
}

export type NewsletterSignupLabels = typeof newsletterSignupLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/marketing/newsletter-signup. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/marketing/newsletter-signup.tsx`.
