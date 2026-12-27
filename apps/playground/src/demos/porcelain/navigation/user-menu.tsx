"use client";

import { UserMenu, type UserMenuItem } from "@kilnui/react/porcelain";
import { Keyboard, Settings, UserRound } from "lucide-react";
import { useState } from "react";

// Stands in for a network call in these examples.
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// ─── User menu ──────────────────────────────────────────────────────────────────────────────────
const ACCOUNT_ITEMS: UserMenuItem[] = [
  { label: "Profile", icon: <UserRound />, keys: ["⌘", "P"] },
  { label: "Settings", icon: <Settings />, keys: ["⌘", ","] },
  { label: "Keyboard shortcuts", icon: <Keyboard />, keys: ["?"] },
];

export default function UserMenuDemo() {
  const [status, setStatus] = useState<"available" | "busy" | "away">("available");
  return (
    <div className="flex w-full items-center justify-between rounded-panel bg-panel py-2 pl-4 pr-2 shadow-resting">
      <span className="text-body font-medium leading-5 text-ink">Northwind</span>
      <UserMenu
        user={{ name: "Ana Ruiz", email: "ana@northwind.app", plan: "Team" }}
        status={status}
        onStatusChange={setStatus}
        items={ACCOUNT_ITEMS}
        onSignOut={() => wait(1200)}
        signOutKeys={["⇧", "⌘", "Q"]}
        showName
      />
    </div>
  );
}
