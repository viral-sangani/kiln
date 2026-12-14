# Waitlist form

Liquid Glass theme · Marketing · component · ported from UI Stacks (MIT)

A waitlist card that shows the place in line after joining, with a personal share link to copy.

```tsx
import { WaitlistForm } from "@kiln/ui/glass";
```

Search words: waitlist, early access, beta signup, referral, share link, position in line.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { WaitlistForm } from "@kiln/ui/glass";

/** Stands in for a network call: resolves after `ms`. Nothing is sent anywhere. */
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export default function WaitlistFormExample() {
  return (
    <WaitlistForm
      title="Get early access to Kiln Studio"
      description="We open the visual token editor to small groups each week. Leave your email and we'll write when your turn comes."
      count={2417}
      people={["Odile Brandt", "Kenji Varga", "Sela Moreau"]}
      shareUrl="https://kiln.example/studio"
      joinedNote="Every friend who joins with your link moves you up five places."
      onJoin={() => wait(900)}
    />
  );
}
```

## API

### WaitlistForm

A waitlist card: heading, one line, the email field with its Join button, and how many people are already waiting.
After a valid address it shows the person's place in line with the number easing into place, and a personal share
link with a Copy button.

`WaitlistForm(props: WaitlistFormProps)`. Defaults: `title = "Save your seat"`, `description = "We open the beta to small groups each week. Leave your email and we'll write when your turn comes."`, `placeholder = "you@company.com"`, `buttonLabel = "Join waitlist"`, `count = 1283`, `people = ["Maya Collins", "Ethan Brooks", "Ava Thompson"]`, `shareUrl = "https://example.com/waitlist"`, `joinedNote = "Every friend who joins with your link moves you up five places."`, `defaultStatus = "idle"`, `defaultEmail = ""`, `className = ""`.

```ts
export interface WaitlistFormProps {
  title?: ReactNode;
  description?: ReactNode;
  placeholder?: string;
  buttonLabel?: string;
  /** People already waiting; shown under the field, and the next person's place is this plus one. Default 1,283. */
  count?: number;
  /** Up to three names for the small avatar row next to the count (first letters only). */
  people?: string[];
  /** Called with the address once it passes the format check. The button waits on whatever promise this returns:
   *  resolve with a position and link from your backend, or reject to show its message. Without it the form waits a moment. */
  onJoin?: (email: string) => Promise<WaitlistResult | void> | WaitlistResult | void;
  /** The base of the share link: set it to your own waitlist page. The default is a placeholder, "https://example.com/waitlist". */
  shareUrl?: string;
  /** The line under the place number. */
  joinedNote?: ReactNode;
  /** Start in the joined state (with `defaultEmail`), e.g. for a returning visitor. */
  defaultStatus?: "idle" | "joined";
  defaultEmail?: string;
  className?: string;
}
```

### Types

```ts
export interface WaitlistResult {
  /** Their place in line. Defaults to `count + 1`. */
  position?: number;
  /** Their personal share link. Defaults to `shareUrl` with a code made from the address. */
  link?: string;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/marketing/waitlist-form.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/marketing/waitlist-form` in the playground.
