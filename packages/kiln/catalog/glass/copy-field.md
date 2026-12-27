# Copy field

Liquid Glass theme · Text entry · component · ported from UI Stacks (MIT)

A read-only field for a link or a secret key, with a copy button and an eye that reveals the secret.

```tsx
import { CopyField, maskSecret, copyFieldLabels } from "@kiln/ui/glass";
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
  const [note, setNote] = useState("Send the customer this link to follow their repair.");
  return (
    <div className="flex w-full max-w-[360px] flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor={linkId} className="w-fit text-body font-medium text-ink">
          Repair tracking link
        </label>
        <CopyField
          id={linkId}
          label="repair tracking link"
          value="https://spokeandchain.example/track/R-4821-k7fq2"
          display="spokeandchain.example/track/R-4821"
          onCopy={() => setNote("Link copied. Ines can follow repair R-4821 without signing in.")}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={keyId} className="w-fit text-body font-medium text-ink">
          Parts supplier API key
        </label>
        <CopyField
          id={keyId}
          content="secret"
          label="supplier API key"
          value="sup_live_4fT9xQ2mB7rW1nZ8a9Xq"
          revealed={revealed}
          onRevealedChange={(next) => {
            setRevealed(next);
            setNote(next ? "Key shown. Hide it before a customer looks at the screen." : "Key hidden.");
          }}
          onCopy={() => setNote("Key copied. Paste it into the stock sync settings only.")}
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

`CopyField(props: CopyFieldProps)`. Defaults: `content = "link"`, `label = content === "secret" ? "Secret" : "Link"`, `size = "md"`, `defaultRevealed = false`, `copiedFor = 2000`, `disabled = false`, `className = ""`.

```ts
export interface CopyFieldProps extends Omit<ComponentProps<"div">, "children" | "onCopy" | "ref"> {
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
  /** 32, 36 or 40 px tall. */
  size?: CopyFieldSize;
  /** Whether a secret shows, when you control it. */
  revealed?: boolean;
  /** Whether a secret starts shown. */
  defaultRevealed?: boolean;
  /** Called when the eye shows or hides the secret. */
  onRevealedChange?: (revealed: boolean) => void;
  /** Called after the clipboard write resolves. */
  onCopy?: (value: string) => void;
  /** How long Copied stays, in ms. */
  copiedFor?: number;
  /** The words it shows and announces; see `copyFieldLabels`. */
  labels?: Partial<CopyFieldLabels>;
  /** Greys it out; it copies nothing and posts nothing. */
  disabled?: boolean;
  /** The input's id. */
  id?: string;
  /** Posts the value under this name with its form. */
  name?: string;
  /** The id of its form, when it sits outside it. */
  form?: string;
  /** The read-only input that shows the value. */
  ref?: Ref<HTMLInputElement>;
  /** Copy, flash and focus from code. */
  actionsRef?: Ref<CopyFieldHandle>;
}
```

### Also exported

```ts
/** “uis_live_••••••••a9Xq”: the prefix up to the last underscore, eight dots, then the last four characters. Eight characters or fewer show dots only. */
function maskSecret(value: string)

/** Every word the field shows or says, in English by default. `{label}` is the field's label. */
const copyFieldLabels = {
  copy: "Copy",
  copied: "Copied",
  show: "Show {label}",
  hide: "Hide {label}",
  hidden: "{label}, hidden",
  /** Announced after a copy. */
  done: "{label} copied",
  /** Announced when the clipboard is blocked and the text is selected instead. */
  failed: "Couldn’t copy. The text is selected, press Command C or Control C.",
  /** The same for a hidden secret, which can't be selected. */
  failedHidden: "Couldn’t copy the {label}. Show it and copy it by hand.",
}
```

### Types

```ts
export type CopyFieldContent = "link" | "secret";

export type CopyFieldSize = "sm" | "md" | "lg";

/** Drive the field from code. */
export interface CopyFieldHandle {
  /** Writes the value to the clipboard; resolves true when it worked (Copied shows then). */
  copy: () => Promise<boolean>;
  /** Shows Copied without touching the clipboard, e.g. in a product tour. */
  flash: () => void;
  focus: () => void;
}

export type CopyFieldLabels = typeof copyFieldLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/text-entry/copy-field. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/text-entry/copy-field.tsx`.
