"use client";

import { ThemeToggle, type ThemeMode, type ThemeToggleTransition } from "@kiln/ui/porcelain";
import { useId, useState } from "react";
import { SegmentedControl, type SegmentedControlOption } from "@kiln/ui/porcelain";

/* Theme toggle: the icon version in a header, the labelled version in a settings row, and the one-button version in
   a toolbar, sharing one value. Each repaints with the picked effect where the browser has view transitions. The
   value stays in this demo; the playground's own theme is left alone. */
const THEME_HINT: Record<ThemeMode, string> = {
  light: "Bright surfaces with dark text, best in daylight.",
  dark: "Dim surfaces that are easier on the eyes at night.",
};

const THEME_EFFECTS: SegmentedControlOption[] = [
  { value: "reveal", label: "Reveal" },
  { value: "eclipse", label: "Eclipse" },
  { value: "split", label: "Split" },
  { value: "rise", label: "Rise" },
];

export default function ThemeToggleDemo() {
  const labelId = useId();
  const hintId = useId();
  const [mode, setMode] = useState<ThemeMode>("light");
  const [effect, setEffect] = useState<ThemeToggleTransition>("reveal");
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <div className="flex items-center justify-between gap-3 rounded-control bg-inset py-1.5 pl-3 pr-1.5">
        <span className="truncate text-body font-medium text-ink">Workspace settings</span>
        <ThemeToggle value={mode} onValueChange={setMode} transition={effect} aria-label="Theme" />
      </div>
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p id={labelId} className="text-body font-medium text-ink">
            Appearance
          </p>
          <p id={hintId} className="text-label text-ink-muted">
            {THEME_HINT[mode]}
          </p>
        </div>
        <ThemeToggle
          content="labels"
          value={mode}
          onValueChange={setMode}
          transition={effect}
          aria-labelledby={labelId}
          aria-describedby={hintId}
        />
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
        <SegmentedControl
          aria-label="Repaint effect"
          size="sm"
          options={THEME_EFFECTS}
          value={effect}
          onValueChange={(next) => setEffect(next as ThemeToggleTransition)}
        />
        <ThemeToggle variant="button" value={mode} onValueChange={setMode} transition={effect} />
      </div>
    </div>
  );
}
