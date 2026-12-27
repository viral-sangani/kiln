# Inline edit

Liquid Glass theme · Text entry · component · ported from UI Stacks (MIT)

Text that becomes an input when clicked and saves on Enter or blur, with Saving and Saved feedback.

```tsx
import { InlineEdit, inlineEditLabels } from "@kiln/ui/glass";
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
  const [activity, setActivity] = useState("Checked in by Theo at the counter");
  // A pretend server round trip, so the row shows Saving and then Saved.
  const saveAs = (field: string) => () => pause(700).then(() => setActivity(`You changed the ${field} just now`));
  return (
    <div className="w-full max-w-[360px] rounded-panel bg-panel p-4 shadow-resting">
      <InlineEdit
        variant="title"
        aria-label="Repair title"
        defaultValue="Full service, Surly Long Haul Trucker"
        validate={(v) => (v ? null : "Give the repair a title.")}
        onSave={saveAs("title")}
      />
      <div className="mt-3 flex flex-col gap-1">
        <InlineEdit label="Customer" defaultValue="Ines Duarte" onSave={saveAs("customer")} />
        <InlineEdit
          label="Email"
          type="email"
          defaultValue="ines.duarte@example.com"
          validate={(v) => (EMAIL.test(v) ? null : "Enter an email like ines@example.com.")}
          onSave={saveAs("email")}
        />
        <InlineEdit label="Frame number" placeholder="Add the number" maxLength={14} onSave={saveAs("frame number")} />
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

`InlineEdit(props: InlineEditProps)`. Defaults: `defaultValue = ""`, `variant = "field"`, `saveOnBlur = true`, `type = "text"`, `disabled = false`, `className = ""`.

```ts
export interface InlineEditProps extends Omit<ComponentProps<"div">, "defaultValue" | "onChange" | "children" | "ref"> {
  /** The saved text, when you control it. */
  value?: string;
  /** The text it starts with, when it keeps its own. */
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
  /** Shown when the value is empty; defaults to `labels.placeholder`. */
  placeholder?: string;
  /** Blurring the input saves it (on) or drops the draft (off). */
  saveOnBlur?: boolean;
  /** Input type and keyboard hints for phones. */
  type?: "text" | "email" | "url" | "tel";
  /** The phone keyboard to show. */
  inputMode?: HTMLAttributes<HTMLInputElement>["inputMode"];
  /** The most characters the input takes. */
  maxLength?: number;
  /** Greys it out; it can't be edited and posts nothing. */
  disabled?: boolean;
  /** Posts the saved text under this name with its form. */
  name?: string;
  /** The id of its form, when it sits outside it. */
  form?: string;
  /** The words it shows and announces; see `inlineEditLabels`. */
  labels?: Partial<InlineEditLabels>;
  /** The root element. */
  ref?: Ref<HTMLDivElement>;
  /** Edit, save, cancel and setDraft from code. */
  actionsRef?: Ref<InlineEditHandle>;
}
```

### Also exported

```ts
/** Every word it shows or says, in English by default. `{name}` is the label, `{value}` the saved text. */
const inlineEditLabels = {
  placeholder: "Empty",
  /** The read-only text's name for screen readers. */
  edit: "{name}: {value}. Edit",
  /** Read out for `{value}` while the value is empty. */
  empty: "empty",
  saving: "Saving",
  saved: "Saved",
  /** Shown when `onSave` rejects without a message. */
  failed: "Couldn't save. Try again.",
  /** The name when there is neither a label nor an aria-label. */
  value: "Value",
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

export type InlineEditLabels = typeof inlineEditLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/text-entry/inline-edit. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/text-entry/inline-edit.tsx`.
