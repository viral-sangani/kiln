import type { Hand } from "./engine";

/*
 * Self-playing previews. A demo whose point only shows when someone hovers, presses, drags or scrolls has a short
 * script here, play/<category>/<slug>.ts, whose default export acts it out with a drawn hand (engine.ts). The demo
 * itself stays clean: it is the code people copy. A theme that wears Porcelain's demos (Liquid Glass) plays the same
 * scripts. SelfPlay.tsx decides when a script runs, and loads it (scripts.ts) and the engine only then.
 *
 * A script ends on the state worth seeing, within five seconds; the hand hides when it ends. It never presses links,
 * copy buttons or anything that makes a sound.
 */

/**
 * Previews that open a layer (a dialog, a sheet, a menu) need room for it: its preview box is at least this tall, in
 * px, on a page of tiles; a component's own page gives it half as much again. Their layers stay inside the box
 * (LayerContainer in Live.tsx).
 */
const ROOM: Record<string, number> = {
  "overlays/dialog": 400,
  "overlays/alert-dialog": 300,
  "overlays/drawer": 440,
  "overlays/bottom-sheet": 360,
  "overlays/command-palette": 420,
  "overlays/lightbox": 340,
  "overlays/context-menu": 300,
  "overlays/bloom-menu": 280,
  "overlays/hover-card": 320,
  "overlays/tooltip": 160,
  "feedback/toast": 350,
};

/**
 * Layers that hang below what opens them: how much room the demo and its open layer take together, the same wherever it
 * shows. These demos stand at the top of the box, not in the middle, so all of the room is where the layer goes.
 */
const HANGS: Record<string, number> = {
  "actions/bell-button": 460,
  "actions/split-button": 340,
  "text-entry/currency-input": 410,
  "text-entry/phone-input": 430,
  "text-entry/chip-input": 395,
  "text-entry/mention-input": 460,
  "text-entry/morphing-search": 450,
  "overlays/dropdown-menu": 340,
  "overlays/popover": 340,
  "choice/select": 430,
  "choice/combobox": 445,
  "choice/multi-select": 490,
  "choice/color-picker": 475,
  "date-time/date-picker": 435,
  "date-time/date-range-picker": 490,
  "date-time/time-picker": 420,
  "navigation/user-menu": 435,
  "feedback/notification-center": 520,
};

/** Whether a demo's layer hangs below what opens it. */
export const hangs = (category: string, slug: string) => `${category}/${slug}` in HANGS;

/** How tall a demo's preview box must be for the layer it opens, or 0 for a demo that opens none. */
export const roomFor = (category: string, slug: string, place: "page" | "tile") => {
  const id = `${category}/${slug}`;
  if (HANGS[id]) return HANGS[id];
  const room = ROOM[id] ?? 0;
  return place === "page" ? Math.round(room * 1.5) : room;
};

/** A demo's script: acts out what a visitor would do, then returns. */
export type Script = (hand: Hand) => Promise<void>;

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
