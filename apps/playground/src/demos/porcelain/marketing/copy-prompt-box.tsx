"use client";

import { CopyPromptBox } from "@kilnui/react/porcelain";
import { Code, MessageSquare, SquareTerminal } from "lucide-react";

export default function CopyPromptBoxExample() {
  return (
    <CopyPromptBox
      prompt="Build a sign-up form using this project's installed Kiln theme. Run pnpm exec kiln search to compare the sign-up blocks and pnpm exec kiln show to check the example and props. Use Kiln's tokens for the rest of the layout and check the form in Light and Dark."
      assistants={[
        { name: "Chat assistants", icon: <MessageSquare size={14} strokeWidth={1.5} aria-hidden /> },
        { name: "Code editors", icon: <Code size={14} strokeWidth={1.5} aria-hidden /> },
        { name: "Terminal agents", icon: <SquareTerminal size={14} strokeWidth={1.5} aria-hidden /> },
      ]}
    />
  );
}
