import { SegmentedControl } from "@kiln/ui/porcelain";
import { THEMES, themeOf, type ThemeDemos } from "../demos";
import { navigate } from "./navigate";
import { hrefOf, type Route } from "./route";

/**
 * Which Kiln theme the previews wear. The shell is Porcelain in every theme; the theme applies only inside preview stages
 * (gallery/stage.ts). Each theme has its own address for a page, so picking another goes to the same page there. It sits
 * with the previews it changes: on a category's tiles and in the Blocks toolbar. A component page's Look control does the
 * same, and also offers the original libraries.
 */
export function ThemeControl({ theme, route }: { theme: ThemeDemos; route: Route }) {
  if (THEMES.length < 2) return null;
  return (
    <SegmentedControl
      size="sm"
      aria-label="Theme"
      value={theme.id}
      onValueChange={(id) => navigate(`${hrefOf(route, themeOf(id))}${location.search}`)}
      options={THEMES.map((t) => ({ value: t.id, label: t.meta.name }))}
    />
  );
}
