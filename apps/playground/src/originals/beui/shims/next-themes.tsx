/*
 * Stands in for next-themes' useTheme, which beUI's theme toggle drives. On beui.dev it switches the whole site; here
 * it switches the preview it sits in (../../beui.tsx provides the value), so the toggle animates and the preview
 * repaints without touching the playground's own mode.
 */
import { createContext, useContext } from "react";

export interface ThemeState {
  theme: "light" | "dark";
  resolvedTheme: "light" | "dark";
  setTheme: (theme: string) => void;
}

export const BeuiThemeContext = createContext<ThemeState>({ theme: "light", resolvedTheme: "light", setTheme: () => {} });

export function useTheme(): ThemeState {
  return useContext(BeuiThemeContext);
}
