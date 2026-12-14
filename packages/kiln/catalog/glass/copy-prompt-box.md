# Copy prompt box

Liquid Glass theme · Marketing · component · ported from UI Stacks (MIT)

A ready-made prompt for AI assistants with a one-click copy and a short Copied state.

```tsx
import { CopyPromptBox } from "@kiln/ui/glass";
```

Search words: prompt, AI prompt, copy text, instructions box, LLM setup.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
import { CopyPromptBox } from "@kiln/ui/glass";
import { Code, MessageSquare, SquareTerminal } from "lucide-react";

export default function CopyPromptBoxExample() {
  return (
    <CopyPromptBox
      prompt="Add Kiln to this project with the Liquid Glass theme: install @kiln/ui, import @kiln/ui/glass/styles.css right after Tailwind in the root stylesheet, then run pnpm exec kiln search to find components and style new screens with Kiln's tokens such as bg-panel and text-ink instead of hex colours."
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

`CopyPromptBox(props: CopyPromptBoxProps)`. Defaults: `label = "Using an AI assistant? Paste this:"`, `copyLabel = "Copy prompt"`, `copiedLabel = "Copied"`, `resetAfter = 2000`, `className = ""`.

```ts
export interface CopyPromptBoxProps {
  /** The prompt people paste into their assistant. */
  prompt: string;
  /** The line above the prompt. */
  label?: ReactNode;
  /** Small marks on the right of the label, read as "Works with Claude, ChatGPT…". */
  assistants?: PromptAssistant[];
  copyLabel?: string;
  copiedLabel?: string;
  /** How long the Copied state stays, in ms. Default 2000. */
  resetAfter?: number;
  /** Called after the copy, with the prompt (also when the clipboard is blocked; Copied then isn't shown). */
  onCopy?: (prompt: string) => void;
  className?: string;
}
```

### Types

```ts
export interface PromptAssistant {
  name: string;
  /** A 16–20 px mark, e.g. the assistant's logo. */
  icon: ReactNode;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/marketing/copy-prompt-box.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/marketing/copy-prompt-box` in the playground.
