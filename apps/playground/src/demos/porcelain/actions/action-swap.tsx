"use client";

import { ActionSwap, type ActionSwapState } from "@kiln/ui/porcelain";
import { Check, Link, Send, UserCheck, UserPlus } from "lucide-react";
import { useState } from "react";

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const FOLLOW: ActionSwapState[] = [
  { id: "follow", label: "Follow", icon: <UserPlus /> },
  { id: "following", label: "Following", icon: <UserCheck />, tone: "accent" },
];

const SEND: ActionSwapState[] = [
  { id: "send", label: "Send report", icon: <Send /> },
  { id: "sent", label: "Sent", icon: <Check />, tone: "success", pendingLabel: "Sending", holdFor: 1600 },
];

const COPY: ActionSwapState[] = [
  { id: "copy", label: "Copy link", icon: <Link /> },
  { id: "copied", label: "Copied", icon: <Check />, tone: "success", holdFor: 1400 },
];

export default function ActionSwapDemo() {
  const [following, setFollowing] = useState(false);
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex flex-wrap items-center justify-center gap-3">
        <ActionSwap variant="secondary" states={FOLLOW} value={following ? "following" : "follow"} onValueChange={(id) => setFollowing(id === "following")} />
        <ActionSwap states={SEND} effect="roll" onAction={() => wait(900)} />
        <ActionSwap variant="secondary" states={COPY} effect="blur" />
      </div>
      <p className="text-caption text-ink-muted">{following ? "You’ll see Maple Studio’s posts in your feed." : "Not following Maple Studio yet."}</p>
    </div>
  );
}
