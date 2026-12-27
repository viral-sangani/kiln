import { SegmentedControl } from "@kiln/ui/porcelain";
import { Moon, Sun } from "lucide-react";
import { setMode, useMode, type Mode } from "./mode";

/**
 * Light or Dark for the previews next to it (and, since the mode lives on <html>, the page around them). `compact`
 * shows only the icons, for the header and toolbars.
 */
export function ModeControl({ compact = false, className }: { compact?: boolean; className?: string }) {
  const mode = useMode();
  return (
    <SegmentedControl
      size="sm"
      aria-label="Mode"
      value={mode}
      onValueChange={(value) => setMode(value as Mode)}
      options={[
        { value: "light", label: "Light", icon: <Sun />, hideLabel: compact },
        { value: "dark", label: "Dark", icon: <Moon />, hideLabel: compact },
      ]}
      className={className}
    />
  );
}
