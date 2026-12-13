import { SegmentedControl } from "@kiln/ui/porcelain";
import { Moon, Sun } from "lucide-react";
import { setMode, useMode, type Mode } from "./mode";

/** Light or Dark for the previews next to it (and, since the mode lives on <html>, the page around them). */
export function ModeControl() {
  const mode = useMode();
  return (
    <SegmentedControl
      size="sm"
      aria-label="Mode"
      value={mode}
      onValueChange={(value) => setMode(value as Mode)}
      options={[
        { value: "light", label: "Light", icon: <Sun /> },
        { value: "dark", label: "Dark", icon: <Moon /> },
      ]}
    />
  );
}
