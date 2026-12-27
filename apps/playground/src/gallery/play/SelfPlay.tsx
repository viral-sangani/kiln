import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { takeTurn } from "./index";

/** The longest a play may run, in milliseconds: then what is left of it happens at once, so a slow device rests too. */
export const PLAY_LIMIT = 5000;
/** How long the visitor's pointer has to stay still over a resting preview before it plays again. */
const HOVER_REPLAY = 800;

export interface SelfPlayProps {
  category: string;
  slug: string;
  place: "page" | "tile";
  children: ReactNode;
}

/** A demo's script and the engine that runs it, or null for a demo that shows itself. */
async function loadPlay(category: string, slug: string) {
  const { loadScript } = await import("./scripts");
  const script = await loadScript(category, slug);
  return script && { script, ...(await import("./engine")) };
}

/**
 * Plays a preview by itself, if its demo has a script (play/index.ts): when the preview comes into view, the script
 * loads, and a drawn hand acts out what a visitor would do. It gives way the moment the visitor's own pointer moves,
 * presses, touches, scrolls or types in the preview, and rests after five seconds at most, on the state worth seeing. A
 * visitor who then holds the pointer still over the preview sees it again; the page's Replay remounts it. With reduced
 * motion nothing moves: the script runs at once, unseen, and the preview shows where it ends. Never in a still copy (an
 * inert cover), and never with ?play=off in the address, for screenshots of the untouched demo.
 */
export function SelfPlay({ category, slug, place, children }: SelfPlayProps) {
  const root = useRef<HTMLDivElement>(null);
  const cursor = useRef<HTMLSpanElement>(null);
  // A new run remounts the demo, so every play starts from the demo's own first state.
  const [run, setRun] = useState(0);
  // The hand is drawn only for a demo with a script.
  const [acts, setActs] = useState(false);
  // Whether the visitor's pointer, held still, has already replayed it on this visit; kept across remounts.
  const replayedThisVisit = useRef(false);

  useEffect(() => {
    const el = root.current;
    const stage = el?.closest<HTMLElement>("[data-kiln-stage]") ?? el?.parentElement;
    if (!el || !stage || typeof IntersectionObserver === "undefined") return;
    if (el.closest("[inert]") || new URLSearchParams(location.search).get("play") === "off") return;
    const instant = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    let played = false; // a play has run to its end
    let dirty = false; // a play has started here, so the demo is no longer in its first state
    let owned = false; // the visitor pressed, touched, scrolled or typed here: it is theirs now
    let visible = false;
    let disposed = false;
    let ready: Awaited<ReturnType<typeof loadPlay>> | undefined; // undefined until looked for, null for a demo without a script
    let controller: AbortController | null = null;
    let turn: (() => void) | null = null; // our place in the tiles' queue, or our turn while we play

    const draw = (at: { x: number; y: number; down: boolean } | null) => {
      const hand = cursor.current;
      const box = hand?.offsetParent?.getBoundingClientRect();
      if (!hand) return;
      if (!at || !box || instant) {
        hand.style.opacity = "0";
        return;
      }
      hand.style.opacity = "1";
      hand.style.transform = `translate(${at.x - box.left}px, ${at.y - box.top}px) scale(${at.down ? 0.86 : 1})`;
      hand.toggleAttribute("data-down", at.down);
    };

    const endTurn = () => {
      turn?.();
      turn = null;
    };

    /** Stops a play, or leaves the queue before it starts. */
    const stop = () => {
      if (controller) controller.abort();
      else endTurn();
    };

    const play = async () => {
      // The demo's own code may still be on its way, and the hand is in the page after the next render.
      for (let i = 0; i < 60 && !disposed && (el.querySelector("[data-loading]") || el.childElementCount < 2); i++) await new Promise((r) => setTimeout(r, 50));
      if (!ready || disposed || owned || !visible) return endTurn();
      const { script, createHand, Stopped } = ready;
      const own = new AbortController();
      controller = own;
      dirty = true;
      const hand = createHand({ root: el, stage, place, instant, signal: own.signal, draw });
      const limits = [window.setTimeout(() => hand.finish(), PLAY_LIMIT), window.setTimeout(() => own.abort(), PLAY_LIMIT + 1000)];
      el.setAttribute("data-playing", "");
      try {
        await script(hand);
        played = !own.signal.aborted;
      } catch (error) {
        if (!(error instanceof Stopped)) console.error(error);
      } finally {
        limits.forEach((id) => window.clearTimeout(id));
        hand.release();
        el.removeAttribute("data-playing");
        controller = null;
        endTurn();
      }
    };

    /** Plays now on a page, or when its turn comes on a page of tiles. */
    const begin = async () => {
      if (ready === undefined) {
        ready = await loadPlay(category, slug).catch(() => null);
        if (ready && !disposed) setActs(true);
      }
      if (!ready || !visible || controller || turn || owned || disposed || played) return;
      // A play that was cut short left the demo half way: start again from its first state.
      if (dirty) return setRun((n) => n + 1);
      if (place === "page" || instant) {
        turn = () => {};
        void play();
      } else turn = takeTurn(el, () => void play());
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = !!entry?.isIntersecting;
        if (visible) void begin();
        else stop();
      },
      { threshold: place === "page" ? 0.35 : 0.6 },
    );
    io.observe(stage);

    // The visitor arrives: the hand gives way at once. A press, touch, scroll or key makes the preview theirs.
    let last: { x: number; y: number } | null = null;
    let still: ReturnType<typeof setTimeout> | undefined;
    const take = (event: Event) => {
      if (!event.isTrusted) return;
      owned = true;
      clearTimeout(still);
      stop();
    };
    const moved = (event: PointerEvent) => {
      if (!event.isTrusted) return; // The drawn hand's own moves are not trusted.
      if (event.pointerType !== "mouse") return take(event);
      const was = last;
      last = { x: event.clientX, y: event.clientY };
      // Browsers send a move without movement when the page changes under a still pointer: that is not the visitor.
      if (was && Math.hypot(was.x - last.x, was.y - last.y) < 3) return;
      stop();
      clearTimeout(still);
      // A pointer held still over a preview that has rested plays it again, once a visit.
      if ((played || dirty) && !owned && !replayedThisVisit.current && !instant)
        still = setTimeout(() => {
          replayedThisVisit.current = true;
          setRun((n) => n + 1);
        }, HOVER_REPLAY);
    };
    const left = (event: PointerEvent) => {
      if (!event.isTrusted) return;
      clearTimeout(still);
      last = null;
      replayedThisVisit.current = false;
    };
    const presses = ["pointerdown", "touchstart", "wheel", "keydown"] as const;
    presses.forEach((type) => stage.addEventListener(type, take, { capture: true, passive: true }));
    stage.addEventListener("pointermove", moved, { capture: true, passive: true });
    stage.addEventListener("pointerleave", left);

    return () => {
      disposed = true;
      stop();
      clearTimeout(still);
      io.disconnect();
      presses.forEach((type) => stage.removeEventListener(type, take, { capture: true }));
      stage.removeEventListener("pointermove", moved, { capture: true });
      stage.removeEventListener("pointerleave", left);
    };
    // A replay remounts the demo and starts again from here.
  }, [category, slug, place, run]);

  return (
    <div ref={root} className="contents" data-kiln-play="">
      <Fragment key={run}>{children}</Fragment>
      {acts && (
        <span
          ref={cursor}
          aria-hidden
          className="group/hand pointer-events-none absolute top-0 left-0 z-50 opacity-0 transition-opacity duration-200 ease-out will-change-transform"
          style={{ transformOrigin: "0 0" }}
        >
          <span className="absolute -top-3 -left-3 size-6 scale-50 rounded-full bg-signal/25 opacity-0 transition duration-150 group-data-down/hand:scale-100 group-data-down/hand:opacity-100" />
          {/* The outline keeps the arrow apart from what is under it. No shadow filter: redrawn every frame, it costs a
              software renderer most of its frame rate. */}
          <svg viewBox="0 0 24 24" className={`relative ${place === "tile" ? "size-5" : "size-6"}`}>
            <path d="M4.5 2.8 19 13.2l-6.6 1.1 3.9 6.9-2.9 1.6-3.9-6.9L4.8 20.4Z" className="fill-contrast stroke-on-contrast" strokeWidth={1.4} strokeLinejoin="round" />
          </svg>
        </span>
      )}
    </div>
  );
}
