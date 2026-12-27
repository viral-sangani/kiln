import type { Hand } from "./engine";

/*
 * Self-playing previews. A demo whose point only shows when someone hovers, presses, drags or scrolls has a short
 * script here, play/<category>/<slug>.ts, whose default export acts it out with a drawn hand (engine.ts). The demo
 * itself stays clean: it is the code people copy. A theme that wears Porcelain's demos (Liquid Glass) plays the same
 * scripts. SelfPlay.tsx decides when a script runs.
 *
 * A script ends on the state worth seeing, within five seconds; the hand hides when it ends. It never presses links,
 * copy buttons or anything that makes a sound.
 */

/**
 * Previews that open a layer (a dialog, a sheet, a menu, a list) need room for it: its preview box is at least this
 * tall, in px, on a page of tiles; a component's own page gives it half as much again. Their layers stay inside the
 * box (LayerContainer in Live.tsx).
 */
const ROOM: Record<string, number> = {
  "overlays/dialog": 340,
  "overlays/alert-dialog": 300,
  "overlays/drawer": 340,
  "overlays/bottom-sheet": 360,
  "overlays/command-palette": 360,
  "overlays/lightbox": 340,
  "overlays/morph-dialog": 340,
  "overlays/dropdown-menu": 300,
  "overlays/context-menu": 300,
  "overlays/bloom-menu": 280,
  "overlays/popover": 280,
  "overlays/morph-popover": 280,
  "overlays/hover-card": 240,
  "overlays/tooltip": 160,
  "choice/select": 300,
  "choice/combobox": 320,
  "choice/multi-select": 320,
  "choice/morph-select": 300,
  "choice/color-picker": 340,
  "date-time/date-picker": 400,
  "date-time/date-range-picker": 400,
  "date-time/time-picker": 320,
  "feedback/toast": 260,
};

/** How tall a demo's preview box must be for the layer it opens, or 0 for a demo that opens none. */
export const roomFor = (category: string, slug: string, place: "page" | "tile") => {
  const room = ROOM[`${category}/${slug}`] ?? 0;
  return place === "page" ? Math.round(room * 1.5) : room;
};

/** A demo's script: acts out what a visitor would do, then returns. */
export type Script = (hand: Hand) => Promise<void>;

const SCRIPTS = import.meta.glob<{ default: Script }>("./*/*.ts");

/** Whether a demo has a script, without loading it. */
export const hasScript = (category: string, slug: string) => `./${category}/${slug}.ts` in SCRIPTS;

/** Loads a demo's script, or null for a demo that shows itself. */
export async function loadScript(category: string, slug: string): Promise<Script | null> {
  const load = SCRIPTS[`./${category}/${slug}.ts`];
  return load ? (await load()).default : null;
}

/*
 * Tiles take turns: of the tiles waiting in view, the first in the page plays, then the next, with a breath between,
 * so a page of previews never moves all at once. A page's own preview doesn't wait.
 */
interface Turn {
  el: Element;
  start: () => void;
}
const queue: Turn[] = [];
let playing: Turn | null = null;
let gap: ReturnType<typeof setTimeout> | undefined;

function next() {
  if (playing || gap || queue.length === 0) return;
  queue.sort((a, b) => (a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
  playing = queue.shift()!;
  playing.start();
}

/**
 * Waits for a turn to play. `start` runs when it comes; call the returned `done` when the play ends (or to leave the
 * queue before it starts).
 */
export function takeTurn(el: Element, start: () => void): () => void {
  const turn: Turn = { el, start };
  queue.push(turn);
  next();
  return () => {
    const at = queue.indexOf(turn);
    if (at >= 0) queue.splice(at, 1);
    if (playing === turn) {
      playing = null;
      gap = setTimeout(() => {
        gap = undefined;
        next();
      }, 600);
    }
  };
}
