"use client";

import { ShareButton, type ShareButtonAction } from "@kilnui/react/porcelain";
import { AtSign, Link, Mail } from "lucide-react";

// Stands in for a network call in these examples.
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const SHARE_ACTIONS: ShareButtonAction[] = [
  { id: "copy", label: "Copy link", doneLabel: "Link copied", icon: <Link /> },
  { id: "email", label: "Email", doneLabel: "Email draft opened", icon: <Mail /> },
  { id: "message", label: "Message", doneLabel: "Message drafted", icon: <AtSign /> },
];

export default function ShareButtonDemo() {
  return (
    // Leaves room above the button for the fan of options.
    <div className="flex min-h-56 w-full max-w-xs flex-col justify-between gap-3 rounded-panel bg-panel p-4 shadow-resting">
      <div>
        <p className="text-body font-medium text-ink">Cardamom buns</p>
        <p className="text-caption text-ink-muted">Makes 12 · 3 h, mostly rising</p>
      </div>
      <div className="flex justify-center">
        <ShareButton
          actions={SHARE_ACTIONS}
          label="Share recipe"
          onAction={async (id) => {
            if (id === "copy") await navigator.clipboard.writeText("https://recipes.example/r/cardamom-buns");
            else await wait(400);
          }}
        />
      </div>
    </div>
  );
}
