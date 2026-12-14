import type { ThemeDemos } from "../demos";

/*
 * Preview stages. The playground's shell is Porcelain in every theme; a theme's own look applies only where a preview
 * is. A stage is the box a preview renders in, marked data-kiln-stage="<theme>": the theme's tokens and material are
 * scoped to it (src/styles/scope-css.ts). A Liquid Glass preview stands on solid black in both modes and its tokens
 * follow Light and Dark (src/styles/glass.css). An original library's preview is not a stage.
 *
 * Layers a preview opens (menus, popovers, tooltips, dialogs) mount in <body>, or in the open <dialog> that holds
 * them (core/layer.ts), outside the stage. `markStageLayers` follows them there: a layer that mounts in <body> or a
 * <dialog> right after someone pointed at, focused or typed in a stage gets data-kiln-stage-layer="<theme>", which the
 * scoped CSS reads too, so a Glass menu is glass. A layer that mounts inside a marked one takes its mark. A layer the
 * shell opens (the search palette) carries SHELL_LAYER and is left alone.
 */

/**
 * The attributes that make an element a stage for `theme`. Spread them on the preview's box. `follow` is for a stage
 * that shows the theme's values rather than a demo (the Tokens page): it follows Light and Dark on every theme.
 */
export const stageProps = (theme: ThemeDemos | string, follow?: "follow") => ({
  "data-kiln-stage": typeof theme === "string" ? theme : theme.id,
  ...(follow && { "data-kiln-stage-mode": follow }),
});

const STAGE = "[data-kiln-stage]";
const LAYER = "data-kiln-stage-layer";

/**
 * The class that keeps a layer the shell opens (the search palette) out of every stage, whatever was touched last: "/"
 * pressed with focus on a stage's button still opens a Porcelain palette. Put it on the layer or anything inside it.
 */
export const SHELL_LAYER = "kiln-shell-layer";
const SHELL = `.${SHELL_LAYER}`;

/**
 * Marks layers opened from a stage (see the top of this file). Returns a function that stops it. Call it once, for a
 * theme whose look is scoped to its stages.
 */
export function markStageLayers(doc: Document = document): () => void {
  // The stage someone last pointed at, focused or typed in; null once they move to the shell.
  let last: string | null = null;

  const mark = (node: Node) => {
    if (!(node instanceof HTMLElement) || !node.isConnected) return;
    const parent = node.parentElement;
    if (!parent || !(parent === doc.body || parent.localName === "dialog")) return;
    if (node.id === "root" || node.localName === "script" || node.closest(STAGE)) return;
    // A shell layer, or anything that mounts inside one, stays Porcelain.
    if (node.matches(SHELL) || node.querySelector(SHELL) || parent.closest(SHELL)) return;
    // A layer that mounts inside a marked one (a menu in a Glass dialog) is that layer's, whatever was touched last.
    const theme = parent.closest(`[${LAYER}]`)?.getAttribute(LAYER) ?? last;
    if (theme) node.setAttribute(LAYER, theme);
  };
  /** Shell content that arrived in an already-marked layer takes the mark back off. */
  const unmarkShell = (node: Node) => {
    if (!(node instanceof Element) || !(node.matches(SHELL) || node.querySelector(SHELL))) return;
    for (let el: Element | null = node; el; el = el.parentElement) el.removeAttribute(LAYER);
  };
  const handle = (records: MutationRecord[]) =>
    records.forEach((record) =>
      record.addedNodes.forEach((node) => {
        mark(node);
        unmarkShell(node);
      }),
    );
  const observer = new MutationObserver(handle);
  observer.observe(doc.body, { childList: true, subtree: true });

  const track = (event: Event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    // Layers mounted since the last event belong to the stage that was current then. The observer reports them a
    // microtask late, after a dialog that focuses its first field on open has already fired focusin from inside itself,
    // so settle them first: otherwise that focusin, in a layer not yet marked, would read as the shell and lose the stage.
    handle(observer.takeRecords());
    if (target.closest(SHELL)) {
      last = null;
      return;
    }
    const stage = target.closest(STAGE) ?? target.closest(`[${LAYER}]`);
    if (stage) {
      last = stage.getAttribute("data-kiln-stage") ?? stage.getAttribute(LAYER);
      return;
    }
    // Inside the shell's own page, or a layer nobody marked: the shell's.
    last = null;
  };
  const events = ["pointerdown", "pointerover", "focusin", "keydown"] as const;
  events.forEach((type) => doc.addEventListener(type, track, true));

  let stopped = false;
  return () => {
    if (stopped) return;
    stopped = true;
    events.forEach((type) => doc.removeEventListener(type, track, true));
    observer.takeRecords();
    observer.disconnect();
    last = null;
  };
}
