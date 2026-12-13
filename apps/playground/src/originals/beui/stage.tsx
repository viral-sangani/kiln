/*
 * The stage a beUI preview renders on, as on beui.dev, and the scoped styles it needs. Loaded with the first beUI
 * preview someone picks, so beUI's CSS stays off the page until then.
 *
 * Styles stay inside the stage: every rule of styles.generated.css is nested under .beui-scope, the theme variables
 * live on that element (frame.css), beUI's `dark:` variant reads the stage's own `beui-dark` class, and overlays
 * portal into a .beui-scope root (shims/portal.ts) that follows the stage's mode.
 */
import { useEffect, useLayoutEffect, useMemo, useState, type ComponentType } from "react";
import generatedCss from "./styles.generated.css?raw";
import frameCss from "./frame.css?raw";
import { BeuiThemeContext, type ThemeState } from "./shims/next-themes";
import { setBeuiPortalMode } from "./shims/portal";

/** Adds beUI's scoped styles to the page once. */
function useBeuiStyles() {
  useLayoutEffect(() => {
    if (document.querySelector('style[data-original="beui"]')) return;
    const style = document.createElement("style");
    style.dataset.original = "beui";
    style.textContent = `${generatedCss}\n${frameCss}`;
    document.head.appendChild(style);
  }, []);
}

export function BeuiStage({ Preview, previewKey, dark }: { Preview: ComponentType; previewKey: string; dark: boolean }) {
  useBeuiStyles();
  // beUI's theme toggle switches the page on beui.dev; here it switches this stage, until the page's mode changes.
  const [toggled, setToggled] = useState<boolean | null>(null);
  useEffect(() => setToggled(null), [dark]);
  const isDark = toggled ?? dark;
  useLayoutEffect(() => setBeuiPortalMode(isDark), [isDark]);
  const theme = useMemo<ThemeState>(
    () => ({ theme: isDark ? "dark" : "light", resolvedTheme: isDark ? "dark" : "light", setTheme: (next) => setToggled(next === "dark") }),
    [isDark],
  );
  return (
    <div className={isDark ? "beui-scope beui-stage beui-dark" : "beui-scope beui-stage"} data-original="beui" data-beui-preview={previewKey}>
      <BeuiThemeContext.Provider value={theme}>
        <Preview />
      </BeuiThemeContext.Provider>
    </div>
  );
}
