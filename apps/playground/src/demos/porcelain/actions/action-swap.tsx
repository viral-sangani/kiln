"use client";

import { ActionSwap, type ActionSwapState } from "@kilnui/react/porcelain";
import { CalendarCheck, CalendarPlus, Check, Link, UserCheck, UserPlus } from "lucide-react";
import { useState } from "react";

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const FOLLOW: ActionSwapState[] = [
  { id: "follow", label: "Follow", icon: <UserPlus /> },
  { id: "following", label: "Following", icon: <UserCheck />, tone: "accent" },
];

const PLAN: ActionSwapState[] = [
  { id: "plan", label: "Add to week", icon: <CalendarPlus /> },
  { id: "planned", label: "On Thursday", icon: <CalendarCheck />, tone: "success", pendingLabel: "Adding" },
];

const COPY: ActionSwapState[] = [
  { id: "copy", label: "Copy link", icon: <Link /> },
  { id: "copied", label: "Copied", icon: <Check />, tone: "success", holdFor: 1400 },
];

export default function ActionSwapDemo() {
  const [following, setFollowing] = useState(false);
  return (
    <div className="flex w-full max-w-sm flex-col gap-3 rounded-panel bg-panel p-4 shadow-resting">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-body font-medium text-ink">Kemi Adeyemi</p>
          <p className="text-caption text-ink-muted">{following ? "Her new recipes will show in your feed" : "West African home cooking · 84 recipes"}</p>
        </div>
        <ActionSwap size="sm" variant="secondary" states={FOLLOW} value={following ? "following" : "follow"} onValueChange={(id) => setFollowing(id === "following")} />
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
        <ActionSwap size="sm" states={PLAN} effect="roll" onAction={() => wait(800)} />
        <ActionSwap size="sm" variant="secondary" states={COPY} effect="blur" />
      </div>
    </div>
  );
}
