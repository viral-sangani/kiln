# Painted login

Liquid Glass theme · Blocks · block · ported from Panelo UI (MIT)

An editorial login card over a generated painting, with a large serif headline, two quiet fields and an arrow that appears once both are filled.

```tsx
import { PaintedLogin } from "@kiln/ui/glass/blocks";
```

Search words: login page, sign in, editorial, artistic, split login, hero login, auth.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { PaintedLogin } from "@kiln/ui/glass/blocks";
import { Sprout } from "lucide-react";

// Stands in for a network call in these examples. A signal lets a cancelled passkey prompt stop waiting.
const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(new Error("Cancelled"));
      },
      { once: true },
    );
  });

const linkClass =
  "rounded-chip font-medium text-ink underline underline-offset-4 decoration-rail-strong hover:decoration-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal";

// ─── Painted login ──────────────────────────────────────────────────────────────────────────────
export default function PaintedLoginDemo() {
  return (
    <PaintedLogin
      eyebrow="Log in to"
      title="Where your field notes take root"
      backHref="#home"
      brand={
        <>
          <Sprout aria-hidden size={26} strokeWidth={1.75} />
          Fernleaf
        </>
      }
      tagline="Shared notebooks for people who study the outdoors."
      onSubmit={async ({ password }) => {
        await wait(900);
        if (password.length < 8) throw new Error("That email and password don't match. Any password of 8 or more characters works here.");
      }}
      footer={
        <>
          Don't have an account?{" "}
          <a href="#sign-up" className={linkClass}>
            Sign up
          </a>
        </>
      }
    />
  );
}
```

## API

### PaintedLogin

An editorial login: a card over a blurred painting, with a window onto the same painting beside the form, a large
serif headline and two quiet fields. The arrow that logs in slides into the password field once both fields have
something in them; the brand and a tagline sit at the foot of the form.

`PaintedLogin(props: PaintedLoginProps)`. Defaults: `title = "Welcome back"`, `headingLevel = 2`, `backLabel = "Back"`, `backdrop = true`, `defaultEmail = ""`, `submitLabel = "Log in"`, `fullScreen = false`, `className = ""`.

```ts
export interface PaintedLoginProps extends Omit<ComponentProps<"section">, "title" | "children" | "onSubmit"> {
  /** The headline, set large in the serif, e.g. "Where your notes become knowledge" (default "Welcome back"). */
  title?: ReactNode;
  /** A short line above the headline, e.g. "Log in to". */
  eyebrow?: ReactNode;
  /** Heading level for the headline (default 2). */
  headingLevel?: HeadingLevel;
  /** One control at the top right of the form, e.g. a Help link. */
  action?: ReactNode;
  /** Where Back goes, e.g. "/". Without it or `onBack` there is no Back link. */
  backHref?: string;
  /** Called by Back when there is no href. */
  onBack?: () => void;
  /** Back's text (default "Back"). */
  backLabel?: string;
  /** Your mark and name at the bottom of the form, e.g. `<><Logo className="h-8" /> Folia</>`. */
  brand?: ReactNode;
  /** A line or two beside the brand, e.g. "Open notes for a thoughtful team." */
  tagline?: ReactNode;
  /** The window beside the form in a wide column. Defaults to a generated pointillist painting (no image to ship). */
  art?: ReactNode;
  /** The same painting, blurred, behind the card (default true). */
  backdrop?: boolean;
  /**
   * Called with the values once both fields look right. Return a promise to show the pending state until it settles;
   * if it rejects, its message shows as the form error, e.g. "That email and password don't match."
   */
  onSubmit?: (values: PaintedLoginValues) => void | PromiseLike<unknown>;
  /** Shows the pending state, when you track the request yourself. */
  pending?: boolean;
  /** A message for the whole form, e.g. "That email and password don't match." */
  error?: ReactNode;
  /** Fills the email field, e.g. from the last sign-in. */
  defaultEmail?: string;
  /** The arrow button's name (default "Log in"). */
  submitLabel?: string;
  /** Under the form, e.g. "Don't have an account? Sign up". */
  footer?: ReactNode;
  /** Fill the viewport with no frame, for a block that is the whole page. */
  fullScreen?: boolean;
  className?: string;
}
```

### Types

```ts
export interface PaintedLoginValues {
  email: string;
  password: string;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/painted-login.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/blocks/painted-login` in the playground.
