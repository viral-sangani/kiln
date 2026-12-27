# Waitlist form

Liquid Glass theme · Marketing · component · based on UI Stacks (MIT)

A waitlist signup that posts like a form and then shows the place in line, with an optional share link to copy.

```tsx
import { WaitlistForm, waitlistFormLabels } from "@kiln/ui/glass";
```

Search words: waitlist, early access, class signup, beta signup, referral, share link, position in line.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { WaitlistForm } from "@kiln/ui/glass";

/** Stands in for your server: waits a moment, then says where the address landed. Nothing is sent anywhere. */
async function join(): Promise<{ position: number }> {
  await new Promise((resolve) => setTimeout(resolve, 900));
  return { position: 39 };
}

export default function WaitlistFormExample() {
  return (
    <WaitlistForm
      title="Sourdough class, Sunday mornings"
      description="Six places a month at the big table in the bakehouse. You go home with a starter and two loaves you shaped yourself."
      count={38}
      joinedNote="We write about two weeks before each class, and you have three days to take the place."
      onJoin={join}
    />
  );
}
```

## API

### WaitlistForm

A waitlist card: heading, one line, the email field with its Join button, and how many people are already waiting.
After a valid address it shows the person's place in line with the number easing into place, and a personal share
link with a Copy button. It sends through `onJoin` on the client, or as a real form to `action`, a URL or a React form
action; a server's message comes back through `error`.

`WaitlistForm(props: WaitlistFormProps)`. Defaults: `title = "Join the waitlist"`, `people = []`, `method = "post"`, `name = "email"`, `defaultValue = ""`, `locale = "en-US"`, `className = ""`.

```ts
export interface WaitlistFormProps extends Omit<ComponentProps<"section">, "title" | "children" | "onSubmit"> {
  /** The heading, e.g. "Order before the shop opens". */
  title?: ReactNode;
  /** One line under the heading. */
  description?: ReactNode;
  /** People already waiting, shown under the field; the next place is this plus one. Leave it out to show no count. */
  count?: number;
  /** Up to three names for the small avatar row next to the count (first letters only), e.g. ["Ines", "Tomasz"]. */
  people?: string[];
  /** Runs on the client with the address once it passes the check. Resolve with a place and link from your backend, or
   *  reject to show its message. */
  onJoin?: (email: string) => Promise<WaitlistResult | void> | WaitlistResult | void;
  /** Where the form posts without `onJoin`: a URL the browser posts to, or a React form action that gets the FormData
   *  and may return a `WaitlistResult`. A thrown error's message is the error line. */
  action?: SignupAction;
  /** How a URL `action` is sent (default "post"). */
  method?: "post" | "get";
  /** The field's name in the posted form (default "email"). */
  name?: string;
  /** A message from the server, shown until the field is edited. */
  error?: ReactNode;
  /** Idle, sending or done ("joined"), when you track it yourself. */
  status?: SignupStatus;
  /** Where it starts, e.g. "done" for a returning visitor, with `defaultValue`. */
  defaultStatus?: SignupStatus;
  /** Called when the status changes. */
  onStatusChange?: (status: SignupStatus) => void;
  /** The address already on the list, for a form that starts done. */
  defaultValue?: string;
  /** The base of everyone's share link, e.g. "https://bakery.example/waitlist". Without it, and without a `link` from
   *  `onJoin`, there is no share link. */
  shareUrl?: string;
  /** One more line under the place number, e.g. "We write about two weeks before each class." */
  joinedNote?: ReactNode;
  /** Formats the numbers, e.g. "de-DE" for 1.283 (default "en-US"). */
  locale?: string;
  /** Replace any built-in word, e.g. for another language. */
  labels?: Partial<WaitlistFormLabels>;
}
```

### Also exported

```ts
/** Every word the form writes itself. `{position}`, `{count}` and `{email}` are filled in. */
const waitlistFormLabels // 18 keys
```

### Types

```ts
export interface WaitlistResult {
  /** Their place in line, e.g. 214. Without it, and without `count`, the joined state leaves the number out. */
  position?: number;
  /** Their personal share link. Defaults to `shareUrl` with a code made from the address. */
  link?: string;
}

export type WaitlistFormLabels = typeof waitlistFormLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/marketing/waitlist-form. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/marketing/waitlist-form.tsx`.
