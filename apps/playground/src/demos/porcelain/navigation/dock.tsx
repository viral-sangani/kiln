"use client";

import { useState } from "react";
import { Dock, DockItem, DockSeparator } from "@kiln/ui/porcelain";
import { Calendar, Home, Image, Inbox, Music2, Settings, Trash2 } from "lucide-react";

/* Dock: app icons with tooltips and a highlight that glides to the open one. Hover it slowly to see it magnify. */
const APPS = [
  { id: "home", label: "Home", icon: <Home /> },
  { id: "inbox", label: "Inbox", icon: <Inbox /> },
  { id: "calendar", label: "Calendar", icon: <Calendar /> },
  { id: "photos", label: "Photos", icon: <Image /> },
  { id: "music", label: "Music", icon: <Music2 /> },
];

export default function DockDemo() {
  const [open, setOpen] = useState("home");
  return (
    <div className="flex min-h-40 w-full min-w-0 items-end justify-center pb-2">
      <Dock aria-label="Apps" magnify>
        {APPS.map((app) => (
          <DockItem key={app.id} label={app.label} active={open === app.id} onClick={() => setOpen(app.id)}>
            {app.icon}
          </DockItem>
        ))}
        <DockSeparator />
        <DockItem label="Settings" active={open === "settings"} onClick={() => setOpen("settings")}>
          <Settings />
        </DockItem>
        <DockItem label="Trash" disabled>
          <Trash2 />
        </DockItem>
      </Dock>
    </div>
  );
}
