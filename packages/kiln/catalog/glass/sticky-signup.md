# Sticky signup

Liquid Glass theme · Marketing · component · based on UI Stacks (MIT)

A floating email signup that slides up once the hero has scrolled away, tucks back near the footer, and posts like a form.

```tsx
import { StickySignup, stickySignupLabels } from "@kiln/ui/glass";
```

Search words: sticky CTA, floating signup, email capture, scroll-triggered, bottom bar.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Button, StickySignup } from "@kiln/ui/glass";
import { useRef, useState } from "react";

/** Stands in for your server: waits a moment as a real request would. Nothing is sent anywhere. */
const join = () => new Promise<void>((resolve) => setTimeout(resolve, 900));

// A page from the bakery's site, long enough to scroll.
const BREADS = [
  { title: "White sourdough", text: "Two days from starter to oven. A dark crust and an open, chewy crumb." },
  { title: "Dark rye", text: "Stoneground rye and caraway, dense enough to slice thin. Keeps for a week." },
  { title: "Spelt and seeds", text: "Sunflower, pumpkin and linseed, rolled in oats before it bakes." },
  { title: "Cinnamon knots", text: "Saturdays only, until the tray is empty. Usually by ten." },
  { title: "Hot cross buns", text: "From Ash Wednesday to Easter Monday, with our own mixed peel." },
];

export default function StickySignupDemo() {
  const page = useRef<HTMLDivElement>(null);
  const hero = useRef<HTMLDivElement>(null);
  const footer = useRef<HTMLElement>(null);
  const [round, setRound] = useState(0);
  const replay = () => {
    page.current?.scrollTo({ top: 0 });
    setRound((r) => r + 1);
  };
  return (
    // The pill sits on this box (position "absolute"), and watches the page inside it scroll (`root`).
    <div className="relative h-[340px] w-full overflow-hidden rounded-panel bg-page shadow-resting">
      <div
        ref={page}
        role="region"
        aria-label="Sample bakery page"
        tabIndex={0}
        className="h-full overflow-y-auto rounded-panel outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-signal"
      >
        <div ref={hero} className="px-6 pt-8 pb-6">
          <p className="text-label font-medium leading-5 text-ink-muted">The bakery on Mill Lane</p>
          <h3 className="mt-1 text-heading font-medium leading-8 tracking-[-0.02em] text-ink">Bread from the village oven</h3>
          <p className="mt-2 max-w-[460px] text-body leading-5 text-ink-muted">Scroll this page. The signup pill slides up once this block has left the top, and tucks away again near the footer.</p>
        </div>
        <div className="flex flex-col gap-3 px-6 pb-6">
          {BREADS.map((f) => (
            <section key={f.title} className="rounded-control bg-panel p-4 shadow-resting">
              <h4 className="text-body-lg font-medium leading-5 text-ink">{f.title}</h4>
              <p className="mt-1 text-body leading-5 text-ink-muted">{f.text}</p>
            </section>
          ))}
        </div>
        <footer ref={footer} className="flex items-center justify-between gap-3 border-t border-line px-6 py-5">
          <p className="text-label leading-5 text-ink-muted">Mill Lane Bakery, open Tuesday to Saturday</p>
          <Button size="sm" variant="secondary" onClick={replay}>
            Replay demo
          </Button>
        </footer>
      </div>
      <StickySignup
        key={round}
        position="absolute"
        root={page}
        showAfter={hero}
        hideNear={footer}
        title="Hear when holiday orders open"
        description="One email, the day the order form goes up."
        onJoin={join}
      />
    </div>
  );
}
```

## API

### StickySignup

A floating email pill pinned to the bottom of the page. It slides up on a spring once the hero form has scrolled
away, tucks back down near the final sign-up section or footer, and never moves while someone is typing in it.
Join checks the address, shows a busy state, then a joined state that tucks the pill away for good.

`StickySignup(props: StickySignupProps)`. Defaults: `method = "post"`, `name = "email"`, `position = "fixed"`, `joinedFor = 4000`, `className = ""`.

```ts
export interface StickySignupProps extends Omit<ComponentProps<"div">, "title" | "children" | "onSubmit" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd"> {
  /** Bold line on the left, hidden when the pill is narrow, e.g. "Hear when we bake rye". */
  title?: string;
  /** Line under the title, e.g. "One email on Thursday mornings." */
  description?: string;
  /** Runs on the client with the address once it passes the check. The button waits on the promise; a rejection shows
   *  its message. */
  onJoin?: (email: string) => Promise<unknown> | void;
  /** Where the form posts without `onJoin`: a URL the browser posts to, or a React form action that gets the FormData. */
  action?: SignupAction;
  /** How a URL `action` is sent (default "post"). */
  method?: "post" | "get";
  /** The field's name in the posted form (default "email"). */
  name?: string;
  /** A message from the server, shown until the field is edited. */
  error?: ReactNode;
  /** Idle, sending or done, when you track it yourself. */
  status?: SignupStatus;
  /** Where it starts, e.g. "done" on the page a URL `action` answers with. */
  defaultStatus?: SignupStatus;
  /** Called when the status changes. */
  onStatusChange?: (status: SignupStatus) => void;
  /** The pill slides up once this element (your hero form) has scrolled out above the top. Without it the pill
   *  shows from the start. */
  showAfter?: RefObject<Element | null>;
  /** The pill tucks away while this element (a final sign-up section, the footer) is on screen. */
  hideNear?: RefObject<Element | null>;
  /** The scroll container to watch. Default the window. */
  root?: RefObject<Element | null>;
  /** "fixed" to the viewport (default) or "absolute" to the bottom of a positioned parent (previews, app panes). */
  position?: "fixed" | "absolute";
  /** Controlled visibility; overrides the scroll logic. */
  open?: boolean;
  /** How long the joined state stays before the pill tucks away for good, in ms. Default 4000. */
  joinedFor?: number;
  /** Replace any built-in word, e.g. for another language. */
  labels?: Partial<StickySignupLabels>;
}
```

### Also exported

```ts
/** Every word the pill writes itself. */
const stickySignupLabels = {
  /** The field's spoken name. */
  email: "Email address",
  placeholder: "you@example.com",
  submit: "Join",
  sending: "Joining",
  missing: "Enter your email address.",
  invalid: "That address looks incomplete.",
  failed: "We couldn't add you. Try again in a moment.",
  /** The joined state's heading and line. */
  joined: "You're on the list",
  joinedText: "We'll be in touch.",
  /** The joined state's close button. */
  close: "Close",
}
```

### Types

```ts
export type StickySignupLabels = typeof stickySignupLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/marketing/sticky-signup. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/marketing/sticky-signup.tsx`.
