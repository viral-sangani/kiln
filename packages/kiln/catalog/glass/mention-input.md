# Mention input

Liquid Glass theme · Text entry · component · ported from Arc (MIT)

A comment box where @ suggests people and # suggests channels, turning picks into tokens with a structured value.

```tsx
import { MentionInput, mentionInputSerialize, mentionInputParse } from "@kiln/ui/glass";
```

Search words: @mention, tag people, autocomplete textarea, comment composer, hashtag, user picker.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { IconButton } from "@kiln/ui/glass";
import { useRef, useState } from "react";
import {
  MentionInput,
  mentionInputSerialize,
  type MentionInputActions,
  type MentionInputChannel,
  type MentionInputPerson,
  type MentionInputValue,
} from "@kiln/ui/glass";
import { AtSign } from "lucide-react";

const PEOPLE: MentionInputPerson[] = [
  { id: "u-maya", name: "Maya Ortiz", role: "Design lead" },
  { id: "u-dana", name: "Dana Whitfield", role: "Product manager" },
  { id: "u-marco", name: "Marco Ruiz", role: "Frontend engineer" },
  { id: "u-priya", name: "Priya Raman", role: "User research" },
  { id: "u-lena", name: "Lena Okafor", role: "Support lead" },
];

const CHANNELS: MentionInputChannel[] = [
  { id: "c-launch", name: "launch", description: "Release planning", members: 24 },
  { id: "c-design", name: "design-crit", description: "Weekly critique", members: 12 },
  { id: "c-support", name: "support", description: "Customer questions", members: 41 },
];

const NO_TEXT: MentionInputValue = { text: "", mentions: [] };

export default function MentionInputDemo() {
  const [comment, setComment] = useState<MentionInputValue>(NO_TEXT);
  const [sent, setSent] = useState<string | null>(null);
  const actions = useRef<MentionInputActions>(null);
  const names = comment.mentions.filter((m) => m.kind === "person").map((m) => m.label);
  return (
    <div className="flex w-full max-w-md flex-col gap-2">
      <MentionInput
        label="Comment"
        placeholder="Reply, @mention a teammate or #channel"
        people={PEOPLE}
        channels={CHANNELS}
        value={comment}
        onValueChange={setComment}
        submitOnEnter
        onSubmit={(value) => {
          setSent(mentionInputSerialize(value));
          setComment(NO_TEXT);
        }}
        actionsRef={actions}
        hint="Enter sends, Shift+Enter adds a line."
      />
      <div className="flex items-center gap-2">
        <IconButton size="sm" aria-label="Mention a teammate" onClick={() => actions.current?.openSuggestions("person")}>
          <AtSign />
        </IconButton>
        <p role="status" className="min-w-0 truncate text-label text-ink-muted">
          {sent ? `Sent as ${sent}` : names.length ? `Notifies ${names.join(", ")}` : "No one mentioned yet"}
        </p>
      </div>
    </div>
  );
}
```

## API

### MentionInput

`MentionInput(props: MentionInputProps)`. Defaults: `submitOnEnter = false`, `minRows = 2`, `maxRows = 8`, `placement = "auto"`, `maxSuggestions = 6`, `className = ""`.

```ts
export interface MentionInputProps extends NativeTextarea {
  /** The visible label, e.g. "Comment". Without one, pass `aria-label`. */
  label?: ReactNode;
  /** Helper text under the field, e.g. "Type @ to mention a teammate." */
  hint?: ReactNode;
  /** The text and its mentions. */
  value?: MentionInputValue;
  /** The starting text when uncontrolled, e.g. { text: "", mentions: [] }. */
  defaultValue?: MentionInputValue;
  /** Called on every edit with the text and the mentions it holds. */
  onValueChange?: (value: MentionInputValue) => void;
  /** People offered after `@`. Leave it out to turn person mentions off. */
  people?: MentionInputPerson[];
  /** Channels offered after `#`. Leave it out to turn channel mentions off. */
  channels?: MentionInputChannel[];
  /** Called when a suggestion becomes a mention, e.g. to notify that person. */
  onMentionAdd?: (mention: MentionInputMention) => void;
  /** With `submitOnEnter`, Enter calls this and Shift+Enter adds a line. */
  onSubmit?: (value: MentionInputValue) => void;
  /** Enter submits instead of adding a line, as in a chat composer. */
  submitOnEnter?: boolean;
  /** Rows shown when empty. 2 by default. */
  minRows?: number;
  /** The field grows to this many rows, then scrolls. 8 by default. */
  maxRows?: number;
  /** Where suggestions open. `auto` flips above the caret when there is no room below. */
  placement?: "auto" | "top" | "bottom";
  /** The longest suggestion list, e.g. 6. */
  maxSuggestions?: number;
  /** Imperative actions: focus, insert, openSuggestions and clear, e.g. for an "@" button in a toolbar. */
  actionsRef?: Ref<MentionInputActions>;
  /** Classes for the wrapper. */
  className?: string;
}
```

### Also exported

```ts
/** Turns a value into storage-friendly text: `<@id>` for people and `<#id>` for channels by default. */
function mentionInputSerialize(value: MentionInputValue, format: (mention: MentionInputMention) => string = (m) => `<${SYMBOL[m.kind]}${m.id}>`)

/** Reads text stored by `mentionInputSerialize` back into a value. Ids it cannot find stay as written. */
function mentionInputParse(stored: string, sources: { people?: MentionInputPerson[]; channels?: MentionInputChannel[] }): MentionInputValue
```

### Types

```ts
export type MentionInputKind = "person" | "channel";

export interface MentionInputPerson {
  id: string;
  name: string;
  /** One short line under the name, e.g. "Design lead". */
  role?: string;
  /** Portrait URL. Initials show when it is missing. */
  avatar?: string;
}

export interface MentionInputChannel {
  id: string;
  name: string;
  /** One short line under the name, e.g. "Release planning". */
  description?: string;
  /** Member count shown at the end of the row, e.g. 42. */
  members?: number;
}

/** A mention inside `text`. `start` and `end` are character offsets; the text between them is `@label` or `#label`. */
export interface MentionInputMention {
  kind: MentionInputKind;
  id: string;
  label: string;
  start: number;
  end: number;
}

export interface MentionInputValue {
  text: string;
  mentions: MentionInputMention[];
}

export interface MentionInputActions {
  focus: () => void;
  /** Inserts text at the caret, as if typed. */
  insert: (text: string) => void;
  /** Types `@` or `#` at the caret so the suggestions open, adding a space first when needed. */
  openSuggestions: (kind: MentionInputKind) => void;
  clear: () => void;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/text-entry/mention-input.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/text-entry/mention-input` in the playground.
