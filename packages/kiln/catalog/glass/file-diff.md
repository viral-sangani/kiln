# File diff

Liquid Glass theme · AI agents · component · ported from beUI (MIT)

An agent's change to one file as a unified diff, with line numbers, folded unchanged lines and accept or reject.

```tsx
import { FileDiff, fileDiffLines } from "@kiln/ui/glass";
```

Search words: code diff, unified diff, code review, patch, changes, git diff, accept changes, edit preview.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Button } from "@kiln/ui/glass";
import { RotateCcw } from "lucide-react";
import { useState } from "react";
import { FileDiff, fileDiffLines, type FileDiffDecision } from "@kiln/ui/glass";
import { useEffect } from "react";

/* File diff: an agent's edit to the shipping rules, waiting for review. Accept or reject it, or replay the edit to
   watch it stream in. The unchanged middle of the file is folded. */
const PRICING_DIFF = `--- a/src/lib/pricing.ts
+++ b/src/lib/pricing.ts
@@ -1,24 +1,26 @@
 import { roundCents } from "./money";
 import type { Cart, Plan } from "./types";

 const TAX_RATE = 0.08;
-const FREE_SHIPPING_OVER = 50;
+const FREE_SHIPPING_OVER = 75;
+const SHIPPING_FLAT = 6.5;

 export function subtotal(cart: Cart) {
   return cart.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
 }

 export function tax(cart: Cart) {
   return roundCents(subtotal(cart) * TAX_RATE);
 }

 export function discount(cart: Cart, plan: Plan) {
   if (plan.tier === "free") return 0;
   return roundCents(subtotal(cart) * plan.discount);
 }

 export function shipping(cart: Cart) {
-  return subtotal(cart) >= FREE_SHIPPING_OVER ? 0 : 5;
+  if (cart.items.length === 0) return 0;
+  return subtotal(cart) >= FREE_SHIPPING_OVER ? 0 : SHIPPING_FLAT;
 }`;

const PRICING_LINES = fileDiffLines(PRICING_DIFF);

export default function FileDiffDemo() {
  const [shown, setShown] = useState(PRICING_LINES.length);
  const [decision, setDecision] = useState<FileDiffDecision>("pending");
  const streaming = shown < PRICING_LINES.length;
  // While replaying, the agent writes a line every 60ms.
  useEffect(() => {
    if (!streaming) return;
    const timer = setTimeout(() => setShown((n) => n + 1), 60);
    return () => clearTimeout(timer);
  }, [streaming, shown]);
  const replay = () => {
    setDecision("pending");
    setShown(1);
  };
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <FileDiff
        file="src/lib/pricing.ts"
        lines={PRICING_LINES.slice(0, shown)}
        status={streaming ? "streaming" : "complete"}
        decision={decision}
        onDecisionChange={setDecision}
        note="Raises the free shipping threshold to $75 and stops charging shipping on an empty cart."
      />
      <Button size="sm" variant="ghost" leadingIcon={<RotateCcw />} onClick={replay}>
        Replay the edit
      </Button>
    </div>
  );
}
```

## API

### FileDiff

`FileDiff(props: FileDiffProps)`. Defaults: `status = "complete"`, `context = 3`, `defaultOpen = true`, `copyable = true`, `maxHeight = 360`, `copyLabel = "Copy diff"`, `acceptLabel = "Accept"`, `rejectLabel = "Reject"`, `acceptedLabel = "Accepted"`, `rejectedLabel = "Rejected"`, `` foldLabel = (n, shown) => `${shown ? "Hide" : "Show"} ${n} unchanged ${n === 1 ? "line" : "lines"}` ``, `` gapLabel = (n) => `${n} unchanged ${n === 1 ? "line" : "lines"} not shown` ``, `className = ""`.

```ts
export interface FileDiffProps extends Omit<ComponentProps<"div">, "children"> {
  /** The file's path, e.g. "src/lib/billing.ts". */
  file: string;
  /** The diff line by line. Leave it out and pass `diff` instead. */
  lines?: FileDiffLine[];
  /** A unified diff, e.g. the output of `git diff`; its hunk headers set the line numbers. Used when `lines` is not set. */
  diff?: string;
  /** Colours the code. Default: worked out from the file's extension, e.g. "ts" for billing.ts. */
  language?: CodeLanguage;
  /** "streaming" while the agent is still writing the edit: new lines fade in and the view follows them. */
  status?: FileDiffStatus;
  /** Unchanged lines kept around each change; longer unchanged runs fold behind a button. */
  context?: number;
  /** Whether the diff is open (controlled). */
  open?: boolean;
  /** Whether the diff starts open (uncontrolled). */
  defaultOpen?: boolean;
  /** Called when the header opens or closes the diff. */
  onOpenChange?: (open: boolean) => void;
  /** The review decision (controlled). Setting it, or any decision handler, shows the Accept and Reject buttons. */
  decision?: FileDiffDecision;
  /** The starting review decision (uncontrolled), e.g. "pending". */
  defaultDecision?: FileDiffDecision;
  /** Called with "accepted" or "rejected" when someone decides. */
  onDecisionChange?: (decision: FileDiffDecision) => void;
  /** Called when Accept is pressed. */
  onAccept?: () => void;
  /** Called when Reject is pressed. */
  onReject?: () => void;
  /** Show a Copy button for the diff, as unified diff text. */
  copyable?: boolean;
  /** Scroll the lines past this height, in px, e.g. 360. */
  maxHeight?: number;
  /** Names the Copy button, e.g. "Copy patch". */
  copyLabel?: string;
  /** The Accept button, e.g. "Apply". */
  acceptLabel?: string;
  /** The Reject button, e.g. "Discard". */
  rejectLabel?: string;
  /** The line once accepted, e.g. "Applied". */
  acceptedLabel?: string;
  /** The line once rejected, e.g. "Discarded". */
  rejectedLabel?: string;
  /** The fold button's text for `n` unchanged lines, folded or shown, e.g. `(n, shown) => (shown ? "Hide" : "Show") + " " + n + " lines"`. */
  foldLabel?: (hidden: number, shown: boolean) => string;
  /** Marks the lines between two hunks, which the diff does not include. */
  gapLabel?: (hidden: number) => string;
  /** Extra content under the header, e.g. the agent's note on the change. */
  note?: ReactNode;
}
```

### Also exported

```ts
/**
 * Lines from a unified diff (`git diff`, `diff -u`): file headers are skipped, each `@@ -a,b +c,d @@` header sets the
 * line numbers, and `\ No newline at end of file` is dropped. Text with no hunk header is read from line 1.
 */
function fileDiffLines(diff: string): FileDiffLine[]
```

### Types

```ts
export type FileDiffLineType = "added" | "removed" | "context";

export type FileDiffStatus = "streaming" | "complete";

export type FileDiffDecision = "pending" | "accepted" | "rejected";

export interface FileDiffLine {
  /** A stable key, so streamed lines keep their place. Defaults to the line's position. */
  id?: string;
  /** Added (+), removed (−) or unchanged. */
  type?: FileDiffLineType;
  /** The line's number in the old file. Counted on from the line before when left out. */
  oldLine?: number;
  /** The line's number in the new file. Counted on from the line before when left out. */
  newLine?: number;
  /** The code, without the + or − marker, e.g. "  return total;". */
  content: string;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/ai-agents/file-diff.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/ai-agents/file-diff` in the playground.
