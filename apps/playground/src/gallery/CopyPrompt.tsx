import { useEffect, useRef, useState } from "react";
import type { ThemeDemos } from "../demos";
import { kilnPrompt } from "../prompt";

export type CopyState = "idle" | "copied" | "failed";

/** What the status line says after a copy; the button's own label says "Copied" too. */
export const FAILED_MESSAGE = "Couldn’t copy. Check clipboard permissions.";

/** Puts text on the clipboard, falling back to a hidden text area. True when it worked. */
async function writeClipboard(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // No clipboard API or no permission: fall back to a hidden text area.
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.append(area);
    area.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    area.remove();
    return ok;
  }
}

/**
 * Copies the agent prompt for a theme, and reports "copied" or "failed" for two seconds before going back to "idle".
 * The home page's hero uses it.
 */
export function useCopyPrompt(theme: ThemeDemos) {
  const [state, setState] = useState<CopyState>("idle");
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    const ok = await writeClipboard(kilnPrompt(theme));
    setState(ok ? "copied" : "failed");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState("idle"), 2000);
  };
  return { state, copy };
}
