/* The same scene as Kiln's copy-prompt-box demo, built from the UI Stacks original. */
import { CopyPromptBox } from "../components/marketing/copy-prompt-box";
import { Code, MessageSquare, SquareTerminal } from "lucide-react";

export default function CopyPromptBoxExample() {
  return (
    <CopyPromptBox
      prompt="Add Kiln to this project with the Porcelain theme: install @kilnui/react, import @kilnui/react/porcelain/styles.css right after Tailwind in the root stylesheet, then run pnpm exec kiln search to find components and style new screens with Kiln's tokens such as bg-panel and text-ink instead of hex colours."
      assistants={[
        { name: "Chat assistants", icon: <MessageSquare size={14} strokeWidth={1.5} aria-hidden /> },
        { name: "Code editors", icon: <Code size={14} strokeWidth={1.5} aria-hidden /> },
        { name: "Terminal agents", icon: <SquareTerminal size={14} strokeWidth={1.5} aria-hidden /> },
      ]}
    />
  );
}
