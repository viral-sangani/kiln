# Copy button

Liquid Glass theme · Actions · component · ported from UI Stacks (MIT)

Puts a value on the clipboard and confirms it in place, as a bare icon in a row or as a labelled button.

```tsx
import { CopyButton } from "@kiln/ui/glass";
```

Search words: copy to clipboard, clipboard, copy link, copied state, share.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { CopyButton } from "@kiln/ui/glass";
import { useState } from "react";

const TRANSFER = [
  { label: "Account name", shown: "Fernhill Design Co.", copy: "Fernhill Design Co." },
  { label: "Account number", shown: "4021 7763 9910", copy: "402177639910" },
  { label: "Routing number", shown: "110 492 817", copy: "110492817" },
  { label: "Reference", shown: "INV-2041", copy: "INV-2041" },
];

const ALL_DETAILS = TRANSFER.map((r) => `${r.label}: ${r.copy}`).join("\n");

export default function CopyButtonDemo() {
  const [copied, setCopied] = useState<string | null>(null);
  return (
    <div className="w-full max-w-[340px] rounded-panel bg-panel p-4 shadow-resting">
      <p className="text-body font-medium text-ink">Pay by bank transfer</p>
      <p className="text-label text-ink-muted">$1,240.00 due by December 24</p>
      <dl className="mt-2 flex flex-col">
        {TRANSFER.map((r) => (
          <div key={r.label} className="flex h-9 items-center justify-between gap-3">
            <dt className="text-label text-ink-muted">{r.label}</dt>
            <dd className="flex items-center gap-1 text-label font-medium tabular-nums text-ink">
              {r.shown}
              <CopyButton size="sm" value={r.copy} aria-label={`Copy ${r.label.toLowerCase()}`} onCopy={() => setCopied(r.label)} />
            </dd>
          </div>
        ))}
      </dl>
      <div className="mt-2 flex items-center justify-between gap-3 border-t border-line pt-3">
        <p role="status" className="text-caption text-ink-muted">
          {copied ? `${copied} copied` : "Add the reference so we can match your payment."}
        </p>
        <CopyButton variant="secondary" label="Copy all" value={ALL_DETAILS} onCopy={() => setCopied("All details")} />
      </div>
    </div>
  );
}
```

## API

### CopyButton

`CopyButton(props: CopyButtonProps)`. Defaults: `copiedLabel = "Copied"`, `size = "md"`, `variant = "ghost"`, `copiedFor = 2000`, `disabled = false`, `className = ""`.

```ts
export interface CopyButtonProps {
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
  disabled?: boolean;
  className?: string;
}
```

### Types

```ts
export type CopyButtonSize = "sm" | "md";

export type CopyButtonVariant = "ghost" | "secondary";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/actions/copy-button.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/actions/copy-button` in the playground.
