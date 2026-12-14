# Inline edit

Liquid Glass theme · Text entry · component · ported from UI Stacks (MIT)

Text that becomes an input when clicked and saves on Enter or blur, with Saving and Saved feedback.

```tsx
import { InlineEdit } from "@kiln/ui/glass";
```

Search words: editable text, click to edit, rename, in-place editing, contenteditable.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { InlineEdit } from "@kiln/ui/glass";
import { useState } from "react";

const EMAIL = /^[^\s@,;<>]+@[^\s@,;<>]+\.[a-z]{2,}$/i;

const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export default function InlineEditDemo() {
  const [activity, setActivity] = useState("Last edited by Priya Raman on December 3");
  // A pretend server round trip, so the row shows Saving and then Saved.
  const saveAs = (field: string) => () => pause(700).then(() => setActivity(`You changed the ${field} just now`));
  return (
    <div className="w-full max-w-[360px] rounded-panel bg-panel p-4 shadow-resting">
      <InlineEdit
        variant="title"
        aria-label="Project name"
        defaultValue="Q3 launch plan"
        validate={(v) => (v ? null : "Give the project a name.")}
        onSave={saveAs("project name")}
      />
      <div className="mt-3 flex flex-col gap-1">
        <InlineEdit label="Owner" defaultValue="Priya Raman" onSave={saveAs("owner")} />
        <InlineEdit
          label="Contact email"
          type="email"
          defaultValue="priya.raman@example.com"
          validate={(v) => (EMAIL.test(v) ? null : "Enter an email like name@company.com.")}
          onSave={saveAs("contact email")}
        />
        <InlineEdit label="Budget code" placeholder="Add a code" maxLength={12} onSave={saveAs("budget code")} />
      </div>
      <p role="status" className="mt-3 text-caption text-ink-muted">
        {activity}
      </p>
    </div>
  );
}
```

## API

### InlineEdit

`InlineEdit(props: InlineEditProps)`. Defaults: `defaultValue = ""`, `variant = "field"`, `placeholder = "Empty"`, `saveOnBlur = true`, `type = "text"`, `disabled = false`, `className = ""`.

```ts
export interface InlineEditProps {
  value?: string;
  defaultValue?: string;
  /** Called with the saved text (not on every keystroke). */
  onValueChange?: (value: string) => void;
  /** Return a promise to show "Saving" until it settles. A rejection reopens the input with its message. */
  onSave?: (value: string) => void | Promise<unknown>;
  /** Return a message to block the save and show it under the input. */
  validate?: (value: string) => string | null | undefined;
  /** title: large text that edits in place. field: a "Label: value" row. */
  variant?: InlineEditVariant;
  /** The row's label (field variant), also used to name the button and the input. */
  label?: string;
  /** Shown when the value is empty. */
  placeholder?: string;
  /** Blurring the input saves it (on) or drops the draft (off). */
  saveOnBlur?: boolean;
  /** Input type and keyboard hints for phones. */
  type?: "text" | "email" | "url" | "tel";
  inputMode?: HTMLAttributes<HTMLInputElement>["inputMode"];
  maxLength?: number;
  disabled?: boolean;
  /** Imperative edit / save / cancel / setDraft. */
  ref?: Ref<InlineEditHandle>;
  /** Names the control when there is no label (title variant). */
  "aria-label"?: string;
  className?: string;
}
```

### Types

```ts
export type InlineEditVariant = "title" | "field";

export interface InlineEditHandle {
  /** Turns the text into the input. `focus: false` leaves focus where it is (for a scripted tour). */
  edit: (options?: { focus?: boolean }) => void;
  /** Saves the current draft, as Enter does. */
  save: () => void;
  /** Drops the draft, as Escape does. */
  cancel: () => void;
  /** Replaces the draft while editing. */
  setDraft: (text: string) => void;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/text-entry/inline-edit.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/text-entry/inline-edit` in the playground.
