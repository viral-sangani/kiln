"use client";

import { IconButton, IconMorph, type IconMorphName } from "@kilnui/react/porcelain";
import { useState } from "react";

/* Icon morph: the controls of the dome camera's night time-lapse. Each icon turns into its other state. */
const CONTROLS: { name: IconMorphName; off: string; on: string }[] = [
  { name: "play", off: "Play the time-lapse", on: "Pause the time-lapse" },
  { name: "bell", off: "Alert me when the sky clears", on: "Stop clear-sky alerts" },
  { name: "plus", off: "Add to my nights", on: "Remove from my nights" },
  { name: "heart", off: "Save this night", on: "Unsave this night" },
  { name: "theme", off: "Use red night mode", on: "Use day mode" },
  { name: "chevron", off: "Show camera details", on: "Hide camera details" },
];

export default function IconMorphDemo() {
  const [on, setOn] = useState<Record<string, boolean>>({ bell: true });
  return (
    <div role="toolbar" aria-label="Time-lapse" className="flex flex-wrap gap-1.5 rounded-panel bg-panel p-1.5 shadow-resting">
      {CONTROLS.map(({ name, off, on: onLabel }) => (
        <IconButton key={name} variant="ghost" aria-label={on[name] ? onLabel : off} onClick={() => setOn((s) => ({ ...s, [name]: !s[name] }))}>
          <IconMorph name={name} state={!!on[name]} />
        </IconButton>
      ))}
    </div>
  );
}
