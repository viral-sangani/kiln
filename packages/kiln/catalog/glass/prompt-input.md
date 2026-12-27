# Prompt input

Liquid Glass theme · AI chat · component · ported from beUI (MIT)

The message box of an AI chat: it grows with the text, sends on Enter, takes files as chips, and turns Send into Stop while a reply streams.

```tsx
import { PromptInput, PromptInputModelPicker } from "@kiln/ui/glass";
```

Search words: chat input, composer, message box, prompt box, AI input, send button, attachments, model picker, PromptInput, chat textarea.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { PromptInput, PromptInputModelPicker, type PromptInputModel, type PromptInputStatus } from "@kiln/ui/glass";
import { useEffect, useRef, useState } from "react";

/* A research assistant's prompt: ask about bees (Enter), attach a file (paperclip, paste or drop), pick a model.
   Sending starts a pretend reply for three seconds, so Send turns into Stop. */
const MODELS: PromptInputModel[] = [
  { value: "swift", label: "Swift", description: "Fast answers for everyday questions" },
  { value: "deep", label: "Deep", description: "Slower; reasons through hard problems" },
  { value: "vision", label: "Vision", description: "Reads photos of frames and specimens", disabled: true },
];

export default function PromptInputDemo() {
  const [status, setStatus] = useState<PromptInputStatus>("ready");
  const [model, setModel] = useState("swift");
  const [sent, setSent] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return (
    <div className="flex w-full max-w-xl flex-col gap-3">
      <PromptInput
        placeholder="Ask about bees, your hive log or a paper…"
        status={status}
        accept="image/*,.pdf,.csv,.txt"
        defaultAttachments={[{ id: "counts", name: "transect-counts-2026.csv", size: 61_400, type: "text/csv" }]}
        hint={(text) => (text ? `≈ ${Math.ceil(text.length / 4)} tokens` : null)}
        toolbar={<PromptInputModelPicker models={MODELS} value={model} onValueChange={setModel} />}
        onSubmit={(text, files) => {
          setSent(`${text || "Files only"}${files.length ? ` · ${files.length} ${files.length === 1 ? "file" : "files"}` : ""}`);
          setStatus("streaming");
          timer.current = window.setTimeout(() => setStatus("ready"), 3000);
        }}
        onStop={() => {
          window.clearTimeout(timer.current);
          setStatus("ready");
        }}
      />
      <p className="min-h-4 truncate px-1 text-caption leading-4 text-ink-muted">{sent ? `Sent to ${MODELS.find((m) => m.value === model)?.label}: ${sent}` : "Enter sends · Shift+Enter adds a line"}</p>
    </div>
  );
}
```

## API

### PromptInput

`PromptInput(props: PromptInputProps)`. Defaults: `defaultValue = ""`, `status = "ready"`, `sendKey = "enter"`, `allowAttachments = true`, `maxAttachments = 10`, `minRows = 1`, `maxRows = 8`, `placeholder = "Ask anything…"`, `disabled = false`, `className = ""`.

```ts
export interface PromptInputProps extends NativeTextarea {
  /** The prompt text, when you control it. */
  value?: string;
  /** The starting text when uncontrolled, e.g. "Summarise this thread". */
  defaultValue?: string;
  /** Called with the text on every edit, and with "" after a send. */
  onValueChange?: (value: string) => void;
  /** Called with the trimmed text and the attachments on Enter or Send. The text and the chips clear after it. */
  onSubmit?: (text: string, attachments: PromptInputAttachment[]) => void;
  /** The chat's state, e.g. straight from `useChat`. While "submitted" or "streaming", Send turns into Stop and the send key does nothing. */
  status?: PromptInputStatus;
  /** Called by the Stop button while a reply is on its way, e.g. the AI SDK's `stop`. */
  onStop?: () => void;
  /** Which keys send. Default "enter": Enter sends, Shift+Enter starts a new line. */
  sendKey?: PromptInputSendKey;
  /** The attached files, when you control them. */
  attachments?: PromptInputAttachment[];
  /** The starting files when uncontrolled. */
  defaultAttachments?: PromptInputAttachment[];
  /** Called with the new list when files are added or removed, and with [] after a send. */
  onAttachmentsChange?: (attachments: PromptInputAttachment[]) => void;
  /** Lets people attach files with the paperclip, by pasting or by dropping. Default true. */
  allowAttachments?: boolean;
  /** File types to take, as for `<input type="file">`, e.g. "image/*,.pdf". Pasted and dropped files are filtered too. */
  accept?: string;
  /** The most files at once (default 10). Files past it are left out, and that is announced. */
  maxAttachments?: number;
  /** Controls in the footer after the paperclip, e.g. a `PromptInputModelPicker` or a mode toggle. */
  toolbar?: ReactNode;
  /** Text by the Send button, e.g. "≈ 120 tokens". A function gets the current text. With `maxLength` and no hint, a used/limit counter shows. */
  hint?: ReactNode | ((text: string) => ReactNode);
  /** An error under the field, e.g. "Couldn't send. Check your connection." It turns the edge red and is announced. */
  error?: ReactNode;
  /** Visible lines when empty. Default 1. */
  minRows?: number;
  /** Lines it grows to before it scrolls. Default 8. */
  maxRows?: number;
  /** Replaces the words it writes and announces itself, e.g. `{ send: "Senden" }`. `{name}` and `{count}` are filled in. */
  labels?: Partial<PromptInputLabels>;
  /** Class for the outer wrapper, which holds the field and its error. */
  className?: string;
}
```

### PromptInputModelPicker

A compact model or mode picker for the Prompt input's `toolbar` (or a chat header): a button with the current
model that opens a listbox. Arrow keys, Home/End and typing a name move through it; Enter or Space picks; Escape closes.

`PromptInputModelPicker(props: PromptInputModelPickerProps)`. Defaults: `defaultOpen = false`, `"aria-label" = "Model"`, `side = "top"`, `className = ""`.

```ts
export interface PromptInputModelPickerProps extends NativeButton {
  /** The models to pick from, in order. */
  models: PromptInputModel[];
  /** The picked model's value, when you control it. */
  value?: string;
  /** The starting model when uncontrolled. Default: the first model. */
  defaultValue?: string;
  /** Called with the model's value when one is picked. */
  onValueChange?: (value: string) => void;
  /** Whether the list is open, when you control it. */
  open?: boolean;
  /** Open at first when uncontrolled. */
  defaultOpen?: boolean;
  /** Called when the list opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** What is being picked; it names the list and prefixes the button's name. Default "Model". */
  "aria-label"?: string;
  /** The side the list opens on; it flips when there is no room. Default "top", for a picker under the text. */
  side?: "top" | "bottom";
}
```

### Also exported

```ts
/** Every word a PromptInput writes or announces itself. `{name}` and `{count}` are filled in. */
const promptInputLabels = {
  /** Names the field when it has no `aria-label`. */
  field: "Message",
  send: "Send message",
  stop: "Stop generating",
  attach: "Attach files",
  attachments: "Attachments",
  remove: "Remove {name}",
  drop: "Drop files to attach",
  attachedOne: "Attached {name}.",
  attachedMany: "Attached {count} files.",
  leftOutOne: "1 file was left out.",
  leftOutMany: "{count} files were left out.",
}
```

### Types

```ts
/** The chat's state, as the AI SDK's `useChat` names it. */
export type PromptInputStatus = "ready" | "submitted" | "streaming" | "error";

/** "enter": Enter sends and Shift+Enter starts a line. "mod-enter": ⌘ or Ctrl+Enter sends and Enter starts a line. */
export type PromptInputSendKey = "enter" | "mod-enter";

export interface PromptInputAttachment {
  /** Unique key, e.g. "att-1". */
  id: string;
  /** The file name on the chip, e.g. "q3-report.pdf". */
  name: string;
  /** Size in bytes, shown as "1.2 MB". */
  size?: number;
  /** MIME type, e.g. "image/png". Images show a thumbnail. */
  type?: string;
  /** A preview URL for an image: an object URL for a picked file, or your upload's URL. */
  url?: string;
  /** The picked, pasted or dropped file, for your upload. */
  file?: File;
}

export type PromptInputLabels = typeof promptInputLabels;

export interface PromptInputModel {
  /** Unique key, passed to `onValueChange`, e.g. "swift". */
  value: string;
  /** The name on the button and in the list, e.g. "Swift". */
  label: string;
  /** A muted line under the name in the list, e.g. "Fast answers for everyday questions". */
  description?: string;
  /** A 16 px glyph before the name. */
  icon?: ReactNode;
  /** Shown but can't be picked, e.g. a model the plan doesn't include. */
  disabled?: boolean;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/ai-chat/prompt-input. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/ai-chat/prompt-input.tsx`.
