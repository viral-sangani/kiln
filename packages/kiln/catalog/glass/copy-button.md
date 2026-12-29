# Copy button

Liquid Glass theme · Actions · primitive · ported from UI Stacks (MIT)

Puts a value on the clipboard and confirms it in place, as a bare icon in a row or as a labelled button.

```tsx
import { CopyButton } from "@kilnui/react/glass";
```

Search words: copy to clipboard, clipboard, copy link, copied state, share.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { CopyButton } from "@kilnui/react/glass";
import { useState } from "react";

const SHOPPING = [
  { item: "Potatoes, floury", amount: "800 g" },
  { item: "Tipo 00 flour", amount: "200 g" },
  { item: "Unsalted butter", amount: "90 g" },
  { item: "Sage", amount: "1 bunch" },
  { item: "Parmesan", amount: "40 g" },
];

const LINK = "https://recipes.example/r/brown-butter-gnocchi";
const LIST = SHOPPING.map((s) => `${s.amount} ${s.item}`).join("\n");

export default function CopyButtonDemo() {
  const [copied, setCopied] = useState<string | null>(null);
  return (
    <div className="w-full max-w-[360px] rounded-panel bg-panel p-4 shadow-resting">
      <p className="text-body font-medium text-ink">Share this recipe</p>
      <div className="mt-2 flex h-9 items-center gap-1 rounded-control bg-inset ps-3 pe-1">
        <span className="min-w-0 flex-1 truncate font-mono text-caption text-ink-muted">{LINK}</span>
        <CopyButton size="sm" value={LINK} aria-label="Copy recipe link" onCopy={() => setCopied("Link")} />
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <p className="text-label font-medium text-ink">Shopping list</p>
        <CopyButton variant="secondary" label="Copy list" copiedLabel="Copied" value={LIST} onCopy={() => setCopied("Shopping list")} />
      </div>
      <ul className="mt-1 flex flex-col">
        {SHOPPING.map((s) => (
          <li key={s.item} className="flex h-8 items-center justify-between text-label">
            <span className="text-ink">{s.item}</span>
            <span className="tabular-nums text-ink-muted">{s.amount}</span>
          </li>
        ))}
      </ul>
      <p role="status" className="mt-2 min-h-4 text-caption text-ink-muted">
        {copied ? `${copied} copied` : ""}
      </p>
    </div>
  );
}
```

## API

### CopyButton

`CopyButton(props: CopyButtonProps)`. Defaults: `copiedLabel = "Copied"`, `size = "md"`, `variant = "ghost"`, `copiedFor = 2000`, `disabled = false`, `className = ""`.

```ts
/** Native button props (`ref`, `id`, `data-*`, handlers) go to the button; `className` and `style` to its wrapper. */
export interface CopyButtonProps extends NativeButton {
  /** What gets copied. */
  value: string;
  /** A visible label, e.g. "Copy". Leave it out for an icon-only button. */
  label?: string;
  /** Names the button for screen readers, e.g. "Copy install command". Defaults to the label or "Copy". */
  "aria-label"?: string;
  /** The label while Copied shows. */
  copiedLabel?: string;
  /** 28 or 36 px tall. */
  size?: CopyButtonSize;
  /** Ghost for rows and code blocks, secondary for a button on its own. */
  variant?: CopyButtonVariant;
  /** How long Copied stays (ms). */
  copiedFor?: number;
  /** Called after the text is on the clipboard. */
  onCopy?: (value: string) => void;
  /** Called when the clipboard refused; the text is selected so ⌘C / Ctrl+C still works. */
  onCopyError?: (error: unknown) => void;
  /** Dims the button and ignores presses. */
  disabled?: boolean;
  /** Replaces the words the button says itself, e.g. `{ pressMac: "⌘C drücken" }`. */
  labels?: CopyButtonLabels;
}
```

### Types

```ts
export type CopyButtonSize = "sm" | "md";

export type CopyButtonVariant = "ghost" | "secondary";

/** Words the button says itself, for another language. */
export interface CopyButtonLabels {
  /** The name of an icon-only button with no `aria-label` or `label`. Default "Copy". */
  copy?: string;
  /** The hint above the button when the clipboard refused, on a Mac. Default "Press ⌘C". */
  pressMac?: string;
  /** The same hint elsewhere. Default "Press Ctrl+C". */
  pressOther?: string;
  /** Spoken when the clipboard refused, on a Mac. Default "Couldn’t copy. The text is selected, press Command C." */
  failedMac?: string;
  /** The same elsewhere. Default "Couldn’t copy. The text is selected, press Control C." */
  failedOther?: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/actions/copy-button. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/actions/copy-button.tsx`.
