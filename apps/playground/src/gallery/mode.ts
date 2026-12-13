import { useSyncExternalStore } from "react";
import { store } from "./store";

/*
 * Light or Dark. Porcelain's `dark:` utilities and portalled layers (menus, dialogs) read a `dark` class on an ancestor,
 * so a Light preview can't sit inside a Dark page: the mode lives on <html> and every preview control shares it. The
 * choice is remembered under "kiln-theme", which index.html reads before first paint.
 */

export type Mode = "light" | "dark";

const listeners = new Set<() => void>();
const read = (): Mode => (document.documentElement.classList.contains("dark") ? "dark" : "light");

export function setMode(next: Mode) {
  document.documentElement.classList.toggle("dark", next === "dark");
  store.set("kiln-theme", next);
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function useMode(): Mode {
  return useSyncExternalStore(subscribe, read, () => "light");
}
