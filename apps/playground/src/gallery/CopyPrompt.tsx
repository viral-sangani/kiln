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
 * Copies text, and reports "copied" or "failed" for two seconds before going back to "idle". `text` may be a promise,
 * for text that needs something loaded first.
 */
export function useCopy() {
  const [state, setState] = useState<CopyState>("idle");
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async (text: string | Promise<string>) => {
    const ok = await writeClipboard(await text);
    setState(ok ? "copied" : "failed");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState("idle"), 2000);
  };
  return { state, copy };
}

/** Copies the agent prompt for a theme: the home page's main button. */
export function useCopyPrompt(theme: ThemeDemos) {
  const { state, copy } = useCopy();
  return { state, copy: () => copy(kilnPrompt(theme)) };
}

/** The site's public address, where the catalog's pages are served too. */
export const SITE = "https://kiln.sidemaxx.ing";

/**
 * The short prompt a component page's "Copy for your agent" gives: which component, its import line, and the page that
 * has its example, props and types.
 */
export function componentPrompt({ theme, name, summary, importLine, slug, home }: { theme: ThemeDemos; name: string; summary: string; importLine: string; slug: string; home: string }) {
  return `Use the ${name} from Kiln (@kiln/ui), ${theme.meta.name} theme, in this project. ${summary}

${importLine}

Before writing code, read its page for the example, every prop and the types:
${SITE}/catalog/${theme.id}/${slug}.md

If the project doesn't have @kiln/ui yet, the steps to add it are at ${SITE}${home === "/" ? "" : home}`;
}
