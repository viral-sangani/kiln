import { SegmentedControl } from "@kilnui/react/porcelain";
import { Moon, Sun } from "lucide-react";
import { useHydrated } from "./hydrated";
import { setMode, useMode, type Mode } from "./mode";

/**
 * Light or Dark for the previews next to it (and, since the mode lives on <html>, the page around them). `compact`
 * shows only the icons, for the header and toolbars.
 */
export function ModeControl({ compact = false, className }: { compact?: boolean; className?: string }) {
  const mode = useMode();
  // The ready-made HTML is the same for everyone and says Light. On a page that opens in Dark the thumb stays away until
  // React knows the mode, then a control of its own shows it in place, instead of sliding over from the wrong side.
  const hydrated = useHydrated();
  return (
    <SegmentedControl
      key={hydrated ? "live" : "built"}
      size="sm"
      aria-label="Mode"
      value={mode}
      onValueChange={(value) => setMode(value as Mode)}
      options={[
        { value: "light", label: "Light", icon: <Sun />, hideLabel: compact },
        { value: "dark", label: "Dark", icon: <Moon />, hideLabel: compact },
      ]}
      className={`${className ?? ""} ${hydrated ? "" : "dark:[&_[aria-checked=true]>.absolute]:invisible"}`}
    />
  );
}
