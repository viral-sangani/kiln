# Mention input

Liquid Glass theme · Text entry · component · ported from Arc (MIT)

A comment box where @ suggests people and # suggests channels, turning picks into tokens with a structured value.

```tsx
import { MentionInput, mentionInputSerialize } from "@kilnui/react/glass";
```

Search words: @mention, tag people, autocomplete textarea, comment composer, hashtag, user picker.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { IconButton, MentionInput, mentionInputSerialize, type MentionInputActions, type MentionInputChannel, type MentionInputPerson, type MentionInputValue } from "@kilnui/react/glass";
import { useRef, useState } from "react";
import { AtSign } from "lucide-react";

const PEOPLE: MentionInputPerson[] = [
  { id: "u-theo", name: "Theo Marchetti", role: "Head mechanic" },
  { id: "u-amara", name: "Amara Obi", role: "Wheel builder" },
  { id: "u-yuki", name: "Yuki Sato", role: "E-bike technician" },
  { id: "u-noor", name: "Noor Haddad", role: "Front counter" },
  { id: "u-oskar", name: "Oskar Lind", role: "Parts and orders" },
];

const CHANNELS: MentionInputChannel[] = [
  { id: "c-workshop", name: "workshop", description: "Bikes on the stands", members: 6 },
  { id: "c-parts", name: "parts-orders", description: "Supplier orders and stock", members: 4 },
  { id: "c-counter", name: "front-counter", description: "Drop-offs and pickups", members: 5 },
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

`MentionInput(props: MentionInputProps)`. Defaults: `submitOnEnter = false`, `minRows = 2`, `maxRows = 8`, `side = "bottom"`, `maxSuggestions = 6`, `locale = "en-US"`, `className = ""`.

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
  /** Preferred side of the caret for the suggestions; they flip to the other side when there is no room there. */
  side?: "top" | "bottom";
  /** The longest suggestion list, e.g. 6. */
  maxSuggestions?: number;
  /** Imperative actions: focus, insert, openSuggestions and clear, e.g. for an "@" button in a toolbar. */
  actionsRef?: Ref<MentionInputActions>;
  /** Every word the field writes itself, e.g. `{ people: "Personnes", noMatches: "Aucun résultat" }`. */
  labels?: Partial<MentionInputLabels>;
  /** The language channel member counts are written in, e.g. "ar-EG" (default "en-US"). */
  locale?: string;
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

/** Every word MentionInput writes itself. `{query}` is filled in. */
export interface MentionInputLabels {
  /** "People": the list of people. */
  people: string;
  /** "Channels": the list of channels. */
  channels: string;
  /** "3 people. Up and down to choose, Enter to insert.": announced while people are suggested. */
  peopleFound: (count: number) => string;
  /** "3 channels. Up and down to choose, Enter to insert.": announced while channels are suggested. */
  channelsFound: (count: number) => string;
  /** "No matches": announced when nothing matches. */
  noMatches: string;
  /** "No people match “{query}”": shown when no person matches. */
  noPeople: string;
  /** "No channels match “{query}”": shown when no channel matches. */
  noChannels: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/text-entry/mention-input. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/text-entry/mention-input.tsx`.
