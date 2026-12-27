# Copy prompt box

Liquid Glass theme · Marketing · component · based on UI Stacks (MIT)

A ready-made prompt for AI assistants with a one-click copy and a short Copied state.

```tsx
import { CopyPromptBox } from "@kilnui/react/glass";
```

Search words: prompt, AI prompt, copy text, instructions box, LLM setup.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
import { CopyPromptBox } from "@kilnui/react/glass";
import { Code, MessageSquare, SquareTerminal } from "lucide-react";

export default function CopyPromptBoxExample() {
  return (
    <CopyPromptBox
      prompt="Add Kiln to this project with the Liquid Glass theme: install @kilnui/react, import @kilnui/react/glass/styles.css right after Tailwind in the root stylesheet, then run pnpm exec kiln search to find components and style new screens with Kiln's tokens such as bg-panel and text-ink instead of hex colours."
      assistants={[
        { name: "Chat assistants", icon: <MessageSquare size={14} strokeWidth={1.5} aria-hidden /> },
        { name: "Code editors", icon: <Code size={14} strokeWidth={1.5} aria-hidden /> },
        { name: "Terminal agents", icon: <SquareTerminal size={14} strokeWidth={1.5} aria-hidden /> },
      ]}
    />
  );
}
```

## API

### CopyPromptBox

`CopyPromptBox(props: CopyPromptBoxProps)`. Defaults: `resetAfter = 2000`, `className = ""`.

```ts
export interface CopyPromptBoxProps extends Omit<ComponentProps<"div">, "children" | "onCopy"> {
  /** The prompt people paste into their assistant. */
  prompt: string;
  /** The line above the prompt. Default `labels.label`. */
  label?: ReactNode;
  /** Small marks on the right of the label, read as "Works with Claude, ChatGPT…". */
  assistants?: PromptAssistant[];
  /** How long the Copied state stays, in ms. Default 2000. */
  resetAfter?: number;
  /** Called after the copy, with the prompt (also when the clipboard is blocked; Copied then isn't shown). */
  onCopy?: (prompt: string) => void;
  /** Replace any built-in word. */
  labels?: Partial<CopyPromptBoxLabels>;
}
```

### Also exported

```ts
/** Every word the box writes itself. `{names}` is the assistants' names. */
const copyPromptBoxLabels = {
  /** The line above the prompt, unless `label` says. */
  label: "Using an AI assistant? Paste this:",
  copy: "Copy prompt",
  copied: "Copied",
  worksWith: "Works with {names}",
  /** Announced after copying. */
  copiedStatus: "Prompt copied to the clipboard",
  failedStatus: "Couldn't copy. Select the prompt to copy it.",
}
```

### Types

```ts
export interface PromptAssistant {
  /** Read out and shown on hover. */
  name: string;
  /** A 16–20 px mark, e.g. the assistant's logo. */
  icon: ReactNode;
}

export type CopyPromptBoxLabels = typeof copyPromptBoxLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/marketing/copy-prompt-box. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/marketing/copy-prompt-box.tsx`.
