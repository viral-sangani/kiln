"use client";

import { ShareButton, type ShareButtonAction } from "@kiln/ui/porcelain";
import { AtSign, Link, Mail } from "lucide-react";

// Stands in for a network call in these examples.
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const SHARE_ACTIONS: ShareButtonAction[] = [
  { id: "copy", label: "Copy link", doneLabel: "Link copied", icon: <Link /> },
  { id: "email", label: "Email", doneLabel: "Email draft opened", icon: <Mail /> },
  { id: "post", label: "Message", doneLabel: "Message drafted", icon: <AtSign /> },
];

export default function ShareButtonDemo() {
  return (
    // Leaves room above for the fan of options.
    <div className="flex min-h-44 w-full items-end justify-center pb-2">
      <ShareButton
        actions={SHARE_ACTIONS}
        label="Share recipe"
        onAction={async (id) => {
          if (id === "copy") await navigator.clipboard.writeText("https://recipes.example/r/cardamom-buns");
          else await wait(400);
        }}
      />
    </div>
  );
}
