# Back to top

Liquid Glass theme · Actions · component · ported from beUI (MIT)

A round scroll-to-top button with a progress ring that shows once the reader is partway down.

```tsx
import { BackToTop } from "@kiln/ui/glass";
```

Search words: scroll to top, go to top, scroll progress, reading progress, jump to top, floating button.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { BackToTop } from "@kiln/ui/glass";
import { useRef } from "react";

// ─── Back to top ────────────────────────────────────────────────────────────────────────────────
const CHANGELOG = [
  { version: "4.2", text: "Invoices can now be split into instalments, each with its own due date and reminder." },
  { version: "4.1", text: "The customer list loads twice as fast, and search now matches email addresses and notes." },
  { version: "4.0", text: "A new editor for quotes, with line-item templates, tax presets and a live preview." },
  { version: "3.9", text: "Payment links can be shared by QR code, and paid links close themselves automatically." },
  { version: "3.8", text: "Reports gained a cash-flow view, with exports to CSV and a weekly email digest." },
  { version: "3.7", text: "Two-factor sign-in, recovery codes and a list of active sessions you can sign out of." },
];

export default function BackToTopDemo() {
  const log = useRef<HTMLDivElement>(null);
  return (
    <div className="relative w-full max-w-sm">
      {/* A scroll box needs a name and a tab stop so keyboard users can scroll it. */}
      <div ref={log} tabIndex={0} role="region" aria-label="Changelog" className="h-64 overflow-y-auto rounded-panel bg-panel p-4 pb-12 shadow-resting outline-none focus-visible:ring-2 focus-visible:ring-signal">
        <p className="mb-3 text-caption text-ink-muted">Scroll down the changelog</p>
        {CHANGELOG.map((entry) => (
          <section key={entry.version} className="mb-6">
            <h3 className="text-body font-medium leading-5 text-ink">Version {entry.version}</h3>
            <p className="mt-1 text-body leading-6 text-ink-muted">{entry.text}</p>
          </section>
        ))}
      </div>
      {/* Not fixed: place it over its scroll box, or with `fixed right-6 bottom-6` for the page. */}
      <BackToTop target={log} threshold={120} className="absolute right-3 bottom-3" />
    </div>
  );
}
```

## API

### BackToTop

A round back-to-top button whose ring fills as the page, or a scroll box, is read. It rises in once the reader is
`threshold` px down and sinks away above that. Pressing it launches the arrow up and scrolls smoothly to the top; at
the very end the ring closes and the arrow turns to the accent and hops. It is not fixed: place it with `className`,
which goes on a wrapper around the button, e.g. `fixed right-6 bottom-6`.

`BackToTop(props: BackToTopProps)`. Defaults: `threshold = 300`, `className = ""`.

```ts
export interface BackToTopProps extends NativeButton {
  /** The scroll box to watch and scroll back, e.g. a chat log's ref. Leave it out for the page itself. */
  target?: RefObject<HTMLElement | null>;
  /** How far down, in px, the reader must be before the button shows, e.g. 600. */
  threshold?: number;
  /** The button's name and its tooltip, e.g. "Back to the latest messages". */
  label?: string;
  /** Where the tooltip opens, or false for none, e.g. "top" for a button in a page's footer. */
  tooltip?: TooltipPlacement | false;
  /** 32, 36 or 40 px across. */
  size?: BackToTopSize;
  /** Places it: the classes go on the wrapper around the button and its tooltip, e.g. "fixed right-6 bottom-6". */
  className?: string;
}
```

### Types

```ts
export type BackToTopSize = "sm" | "md" | "lg";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/actions/back-to-top.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/actions/back-to-top` in the playground.
