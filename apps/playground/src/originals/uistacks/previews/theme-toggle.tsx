/* The same scene as Kiln's theme-toggle demo, built from the UI Stacks original.
 * Left out, as the original has no equivalent: the repaint effects and the one-button variant. */
import { ThemeToggle, type ThemeMode } from "../components/choice/theme-toggle";
import { useId, useState } from "react";

/* Theme toggle: the icon version in a header and the labelled version in a settings row, sharing one value. The value
   stays in this demo; the playground's own theme is left alone. */
const THEME_HINT: Record<ThemeMode, string> = {
  light: "Bright surfaces with dark text, best in daylight.",
  dark: "Dim surfaces that are easier on the eyes at night.",
};

export default function ThemeToggleDemo() {
  const labelId = useId();
  const hintId = useId();
  const [mode, setMode] = useState<ThemeMode>("light");
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <div className="flex items-center justify-between gap-3 rounded-[14px] bg-subtle py-1.5 pl-3 pr-1.5">
        <span className="truncate text-[14px] font-medium text-fg">Workspace settings</span>
        <ThemeToggle value={mode} onValueChange={setMode} aria-label="Theme" />
      </div>
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p id={labelId} className="text-[14px] font-medium text-fg">
            Appearance
          </p>
          <p id={hintId} className="text-[13px] text-fg-muted">
            {THEME_HINT[mode]}
          </p>
        </div>
        <ThemeToggle
          content="labels"
          value={mode}
          onValueChange={setMode}
          aria-labelledby={labelId}
          aria-describedby={hintId}
        />
      </div>
    </div>
  );
}
