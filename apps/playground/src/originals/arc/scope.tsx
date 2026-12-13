/*
 * ArcScope: the wrapper every Arc preview renders in. It applies Arc's tokens (foundation.css, scoped to .arc-scope)
 * in Light or Dark, and gives the vendored components a portal host on <body> with the same scope and theme, so
 * menus, dialogs and tooltips keep Arc's look outside the preview box. Remounts on a mode change, the way Arc's
 * components see a theme switch on a page reload, so the few that read colours once (the hero mesh) redraw.
 */
import { useLayoutEffect, useState, type ReactNode } from "react";
import { MotionConfig } from "motion/react";
import { PortalHostContext } from "./shims/portal";
import "./foundation.css";
import "./scope.css";

export function ArcScope({ dark, children }: { dark: boolean; children: ReactNode }) {
  const [host, setHost] = useState<HTMLElement | null>(null);
  const theme = dark ? "dark" : "light";
  useLayoutEffect(() => {
    const el = document.createElement("div");
    el.className = "arc-scope arc-portal-host";
    document.body.appendChild(el);
    setHost(el);
    return () => el.remove();
  }, []);
  useLayoutEffect(() => {
    if (host) host.dataset.arcTheme = theme;
  }, [host, theme]);
  return (
    <div className="arc-scope arc-preview" data-arc-theme={theme} key={theme}>
      <PortalHostContext.Provider value={host}>
        <MotionConfig reducedMotion="user">{children}</MotionConfig>
      </PortalHostContext.Provider>
    </div>
  );
}
