# Copy field

Liquid Glass theme · Text entry · component · ported from UI Stacks (MIT)

A read-only field for a link or a secret key, with a copy button and an eye that reveals the secret.

```tsx
import { CopyField, maskSecret } from "@kiln/ui/glass";
```

Search words: API key, secret, share link, read-only input, copy field, reveal.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { CopyField } from "@kiln/ui/glass";
import { useId, useState } from "react";

export default function CopyFieldDemo() {
  const linkId = useId();
  const keyId = useId();
  const [revealed, setRevealed] = useState(false);
  const [note, setNote] = useState("The invite link stops working after 7 days.");
  return (
    <div className="flex w-full max-w-[360px] flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor={linkId} className="w-fit text-body font-medium text-ink">
          Invite link
        </label>
        <CopyField
          id={linkId}
          label="invite link"
          value="https://app.example.com/join/q3-planning-7fq2"
          display="app.example.com/join/q3-planning"
          onCopy={() => setNote("Invite link copied. Anyone with it can join as a viewer.")}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={keyId} className="w-fit text-body font-medium text-ink">
          Secret key
        </label>
        <CopyField
          id={keyId}
          content="secret"
          label="secret key"
          value="lsk_live_4fT9xQ2mB7rW1nZ8a9Xq"
          revealed={revealed}
          onRevealedChange={(next) => {
            setRevealed(next);
            setNote(next ? "Secret key shown. Hide it before you share your screen." : "Secret key hidden.");
          }}
          onCopy={() => setNote("Secret key copied. Keep it on your server, never in the browser.")}
        />
      </div>
      <p role="status" className="text-label text-ink-muted">
        {note}
      </p>
    </div>
  );
}
```

## API

### CopyField

`CopyField(props: CopyFieldProps)`. Defaults: `content = "link"`, `label = content === "secret" ? "Secret" : "Link"`, `size = "md"`, `defaultRevealed = false`, `copiedFor = 2000`, `copyLabel = "Copy"`, `copiedLabel = "Copied"`, `disabled = false`, `className = ""`.

```ts
export interface CopyFieldProps {
  /** What gets copied. */
  value: string;
  /** "link" shows the value as it is; "secret" masks it and adds an eye to show it. */
  content?: CopyFieldContent;
  /** What the field shows when it differs from what gets copied, e.g. a shortened link. A hidden secret shows it instead of the default mask. */
  display?: string;
  /** The leading 16 px glyph: a link for links, a key for secrets. `null` hides it. */
  icon?: ReactNode;
  /** Names the field and its buttons for screen readers: “Copy invite link”, “Show API key”. */
  label?: string;
  /** 32 or 36 px tall. */
  size?: CopyFieldSize;
  revealed?: boolean;
  defaultRevealed?: boolean;
  onRevealedChange?: (revealed: boolean) => void;
  /** Called after the clipboard write resolves. */
  onCopy?: (value: string) => void;
  /** How long Copied stays, in ms. */
  copiedFor?: number;
  copyLabel?: string;
  copiedLabel?: string;
  disabled?: boolean;
  id?: string;
  /** Adds a hidden input with the value, for forms. */
  name?: string;
  ref?: Ref<CopyFieldHandle>;
  className?: string;
}
```

### Also exported

```ts
/** “uis_live_••••••••a9Xq”: the prefix up to the last underscore, eight dots, then the last four characters. Eight characters or fewer show dots only. */
function maskSecret(value: string)
```

### Types

```ts
export type CopyFieldContent = "link" | "secret";

export type CopyFieldSize = "sm" | "md";

/** Drive the field from code. */
export interface CopyFieldHandle {
  /** Writes the value to the clipboard; resolves true when it worked (Copied shows then). */
  copy: () => Promise<boolean>;
  /** Shows Copied without touching the clipboard, e.g. in a product tour. */
  flash: () => void;
  focus: () => void;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/text-entry/copy-field.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/text-entry/copy-field` in the playground.
