"use client";

import { IconButton, IconMorph, type IconMorphName } from "@kiln/ui/porcelain";
import { useState } from "react";

const MORPHS: { name: IconMorphName; off: string; on: string }[] = [
  { name: "menu", off: "Open menu", on: "Close menu" },
  { name: "play", off: "Play", on: "Pause" },
  { name: "plus", off: "Add to list", on: "Added to list" },
  { name: "copy", off: "Copy code", on: "Code copied" },
  { name: "theme", off: "Dark theme", on: "Light theme" },
  { name: "chevron", off: "Show details", on: "Hide details" },
  { name: "bell", off: "Turn on alerts", on: "Turn off alerts" },
  { name: "heart", off: "Like", on: "Unlike" },
];

export default function IconMorphDemo() {
  const [on, setOn] = useState<Record<string, boolean>>({ bell: true });
  return (
    <div className="grid grid-cols-4 gap-2">
      {MORPHS.map(({ name, off, on: onLabel }) => (
        <IconButton key={name} variant="outline" aria-label={on[name] ? onLabel : off} onClick={() => setOn((s) => ({ ...s, [name]: !s[name] }))}>
          <IconMorph name={name} state={!!on[name]} />
        </IconButton>
      ))}
    </div>
  );
}
