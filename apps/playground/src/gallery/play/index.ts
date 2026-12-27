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
