# Content resolve

Liquid Glass theme · Effects · component · ported from UI Stacks (MIT)

Shows content as skeleton bars in their real places while it is made, then wipes each piece in under a soft light.

```tsx
import { ContentResolve } from "@kiln/ui/glass";
```

Search words: loading reveal, skeleton, AI generating, shimmer, content placeholder, streaming reveal.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Button, ContentResolve, type ResolveOrder } from "@kiln/ui/glass";
import { RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";

// ─── Content resolve ────────────────────────────────────────────────────────────────────────────
const SUMMARIES = [
  {
    title: "Revenue up 12% on last week",
    body: "Card payments drove most of the lift, led by the new annual plan. Refunds held steady at 0.8% of orders.",
    tags: ["Payments", "Annual plan", "Refunds"],
  },
  {
    title: "Signups are back above target",
    body: "Trial starts rose to 1,140 after the pricing page change. Most new teams came from the docs and search.",
    tags: ["Signups", "Pricing", "Search"],
  },
  {
    title: "Support load fell by a fifth",
    body: "Median first reply is down to 38 minutes. Billing questions dropped most after the invoice redesign.",
    tags: ["Support", "Billing", "Invoices"],
  },
];

// Each regenerate reveals the next summary in the next order, so all three can be compared.
const ORDERS: { order: ResolveOrder; text: string }[] = [
  { order: "flow", text: "in reading order" },
  { order: "random", text: "in a random order" },
  { order: "together", text: "all at once" },
];

export default function ContentResolveDemo() {
  const [round, setRound] = useState(0);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("Summary is up to date.");
  const summary = SUMMARIES[round % SUMMARIES.length];
  const order = ORDERS[round % ORDERS.length];

  // A pretend model call: the new summary is "written" for a moment, then resolves in.
  useEffect(() => {
    if (!loading) return;
    const t = setTimeout(() => {
      setLoading(false);
      setStatus(`Revealing ${order.text}…`);
    }, 1600);
    return () => clearTimeout(t);
  }, [loading, order.text]);

  const regenerate = () => {
    setRound((r) => r + 1);
    setLoading(true);
    setStatus("Writing a new summary…");
  };

  return (
    <div className="flex w-full flex-col gap-3">
      <ContentResolve loading={loading} order={order.order} onResolved={() => setStatus("Summary is up to date.")}>
        <article className="rounded-panel bg-panel p-5 shadow-resting">
          <p className="text-caption leading-4 text-ink-muted">Weekly summary · Nov 30 – Dec 6</p>
          <h3 className="mt-1 text-title-sm font-medium leading-6 tracking-[-0.01em] text-ink">{summary.title}</h3>
          <p className="mt-2 text-body leading-5 text-ink-muted">{summary.body}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {summary.tags.map((tag) => (
              <span key={tag} className="rounded-chip bg-tint px-2.5 py-0.5 text-caption font-medium leading-4 text-ink-muted">
                {tag}
              </span>
            ))}
          </div>
        </article>
      </ContentResolve>
      <div className="flex flex-wrap items-center gap-3">
        <Button size="sm" variant="secondary" leadingIcon={<RefreshCw />} loading={loading} onClick={regenerate}>
          Regenerate
        </Button>
        <p className="text-label leading-5 text-ink-muted">{status}</p>
      </div>
    </div>
  );
}
```

## API

### ContentResolve

Shows any content being generated: while `loading`, each line of text, image and pill is a skeleton bar in its
real place under a slow shimmer. When it turns false, a soft violet light sweeps across each bar and the real
piece wipes in behind it, in reading order, all together or at random.

`ContentResolve(props: ContentResolveProps)`. Defaults: `order = "flow"`, `speed = 1`, `seed = 7`, `label = "Generating"`, `className = ""`.

```ts
export interface ContentResolveProps {
  /**
   * True while the content is still being made: its text, images and pills show as skeleton bars in their real
   * places. Turning it false resolves the real content in, piece by piece, under a soft light. Turning it true
   * again folds back to the skeleton.
   */
  loading: boolean;
  /**
   * The real content. It has to be rendered while loading too (with placeholder or final values): the skeleton
   * is measured from it, so the bars sit exactly where the content lands.
   */
  children: ReactNode;
  /** "flow" (reading order, the default), "together" (all at once) or "random". */
  order?: ResolveOrder;
  /** 1 is the default pace, 2 twice as fast, 0.5 half as fast. */
  speed?: number;
  /** Seed for the "random" order, so it is the same on the server and the client. */
  seed?: number;
  /** Read out while loading. Default "Generating". */
  label?: string;
  /** Called once the last piece has resolved. */
  onResolved?: () => void;
  className?: string;
}
```

### Types

```ts
export type ResolveOrder = "flow" | "together" | "random";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/effects/content-resolve.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/effects/content-resolve` in the playground.
