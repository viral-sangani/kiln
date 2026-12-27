"use client";

import { Button } from "@kiln/ui/porcelain";
import { useState } from "react";
import { CommandPalette, type CommandPaletteItem } from "@kiln/ui/porcelain";
import {
  Archive,
  Copy,
  Keyboard,
  LayoutDashboard,
  LifeBuoy,
  Monitor,
  Moon,
  Palette,
  Plus,
  Search,
  Settings,
  Sun,
  UserPlus,
} from "lucide-react";

/* Command palette: ⌘K (or Ctrl K) anywhere on the page, or the button. "Change theme" opens a page of its own. */
const COMMANDS: CommandPaletteItem[] = [
  { id: "new-project", label: "New project", group: "Projects", icon: <Plus />, shortcut: ["⌘", "N"], keywords: ["create", "add"] },
  { id: "duplicate", label: "Duplicate project", description: "Copies settings and members", group: "Projects", icon: <Copy />, shortcut: ["⌘", "D"], keywords: ["copy", "clone"] },
  { id: "archive", label: "Archive project", description: "Owners only", group: "Projects", icon: <Archive />, disabled: true },
  { id: "dashboard", label: "Go to dashboard", group: "Navigation", icon: <LayoutDashboard />, shortcut: ["G", "D"], keywords: ["home"] },
  { id: "settings", label: "Open settings", group: "Navigation", icon: <Settings />, shortcut: ["⌘", ","], keywords: ["preferences"] },
  { id: "invite", label: "Invite people", group: "Navigation", icon: <UserPlus />, keywords: ["team", "members"] },
  {
    id: "theme",
    label: "Change theme",
    group: "Preferences",
    icon: <Palette />,
    keywords: ["dark mode", "appearance"],
    items: [
      { id: "theme-light", label: "Light", icon: <Sun /> },
      { id: "theme-dark", label: "Dark", icon: <Moon /> },
      { id: "theme-system", label: "Match system", icon: <Monitor /> },
    ],
  },
  { id: "shortcuts", label: "Keyboard shortcuts", group: "Help", icon: <Keyboard />, shortcut: ["?"] },
  { id: "support", label: "Contact support", group: "Help", icon: <LifeBuoy />, keywords: ["help", "chat"] },
];

export default function CommandPaletteDemo() {
  const [ran, setRan] = useState("");
  return (
    <div className="flex flex-col items-center gap-3">
      <CommandPalette
        items={COMMANDS}
        defaultRecent={["settings"]}
        onSelect={(item) => setRan(item.label)}
        trigger={
          <Button variant="secondary" leadingIcon={<Search />} shortcut={["⌘", "K"]}>
            Search commands
          </Button>
        }
      />
      <p aria-live="polite" className="text-label text-ink-muted">
        {ran ? `Ran “${ran}”` : "Nothing run yet"}
      </p>
    </div>
  );
}
