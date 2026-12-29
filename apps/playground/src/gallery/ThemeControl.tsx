import { ChevronDown } from "lucide-react";
import { THEMES, themeOf, type Demo, type ThemeDemos } from "../demos";
import { navigate } from "./navigate";
import { hrefOf, type Route } from "./route";

/**
 * Which Kiln theme the previews wear. The shell is Porcelain in every theme; the theme applies only inside preview stages
 * (gallery/stage.ts). Each theme has its own address for a page, so picking another goes to the same page there.
 */
export function ThemeControl({ theme, route, fullWidth = false, className = "" }: { theme: ThemeDemos; route: Route; fullWidth?: boolean; className?: string }) {
  return (
    <ThemePicker
      theme={theme}
      label="Theme"
      demo={route.page === "component" ? route : undefined}
      onThemeChange={(next) => navigate(`${hrefOf(route, next)}${location.search}`)}
      className={`${fullWidth ? "w-full" : ""} ${className}`}
    />
  );
}

/** Also used for changing only the examples in an open variation explorer, without losing the draft. */
export function ThemePicker({ theme, demo, label, onThemeChange, className = "" }: {
  theme: ThemeDemos;
  demo?: Pick<Demo, "category" | "slug">;
  label: string;
  onThemeChange: (next: ThemeDemos) => void;
  className?: string;
}) {
  const themes = demo
    ? THEMES.filter((t) => t.demos.some((d) => d.category === demo.category && d.slug === demo.slug))
    : THEMES;
  if (themes.length < 2) return null;
  return (
    <span className={`relative inline-flex max-w-full ${className}`}>
      <select
        aria-label={label}
        value={theme.id}
        onChange={(event) => onThemeChange(themeOf(event.currentTarget.value))}
        className="h-8 w-full min-w-32 cursor-pointer appearance-none rounded-control-sm bg-panel ps-3 pe-8 text-label font-medium text-ink shadow-control outline-none focus-visible:ring-2 focus-visible:ring-signal"
      >
        {themes.map((t) => <option key={t.id} value={t.id}>{t.meta.name}</option>)}
      </select>
      <ChevronDown aria-hidden strokeWidth={1.75} className="pointer-events-none absolute end-2 top-2 size-4 text-ink-muted" />
    </span>
  );
}
