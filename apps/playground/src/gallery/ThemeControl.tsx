import { SegmentedControl } from "@kilnui/react/porcelain";
import { THEMES, themeOf, type ThemeDemos } from "../demos";
import { navigate } from "./navigate";
import { hrefOf, type Route } from "./route";

/**
 * Which Kiln theme the previews wear. The shell is Porcelain in every theme; the theme applies only inside preview stages
 * (gallery/stage.ts). Each theme has its own address for a page, so picking another goes to the same page there.
 */
export function ThemeControl({ theme, route, fullWidth = false, className }: { theme: ThemeDemos; route: Route; fullWidth?: boolean; className?: string }) {
  if (THEMES.length < 2) return null;
  return (
    <SegmentedControl
      size="sm"
      aria-label="Theme"
      value={theme.id}
      fullWidth={fullWidth}
      onValueChange={(id) => navigate(`${hrefOf(route, themeOf(id))}${location.search}`)}
      options={THEMES.map((t) => ({ value: t.id, label: t.meta.name }))}
      className={className}
    />
  );
}
