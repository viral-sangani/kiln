import { SegmentedControl } from "@kiln/ui/porcelain";
import { THEMES, themeHref, type ThemeDemos } from "../demos";
import { loadPage } from "./navigate";

/**
 * Which Kiln theme the whole playground shows. Each theme compiles its own stylesheet, so picking another reloads the
 * same page with `?theme=<id>`; a component page's Look control does the same, and also offers the original libraries.
 */
export function ThemeControl({ theme }: { theme: ThemeDemos }) {
  if (THEMES.length < 2) return null;
  return (
    <SegmentedControl
      size="sm"
      aria-label="Theme"
      value={theme.id}
      onValueChange={(id) => {
        if (id !== theme.id) loadPage(themeHref(id));
      }}
      options={THEMES.map((t) => ({ value: t.id, label: t.meta.name }))}
    />
  );
}
