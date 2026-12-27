/*
 * The self-playing preview's hand: a drawn pointer that moves over a preview and sends the events a real mouse would
 * (pointer and mouse events, enter and leave included), so the demo's own code runs unchanged. A script (play/<category>/
 * <slug>.ts) tells it where to go: hover this, press that, drag from here to there, scroll this box.
 *
 * It never moves focus or scrolls the page: events it sends are untrusted, so the browser takes no default action for
 * them, and if a demo's own handler moves either, the hand puts them back. It sends no clicks to links, and scripts never
 * press anything that copies or plays sound.
 */

/** The pointer id the hand uses, so its events never pass for the visitor's mouse (id 1). */
export const PLAY_POINTER = 7357;

/** Raised inside a script when the play has to stop: the visitor arrived, or the preview left the screen. */
export class Stopped extends Error {
  constructor() {
    super("The play stopped.");
  }
}

/** Something to point at: a CSS selector, an element, or the text a control shows (`text("Deal 4")`). */
export type Target = string | Element | { text: string | RegExp; selector?: string } | (() => Element | null | undefined);

/** A spot on an element, as fractions of its box: 0, 0 is the top start corner, 0.5, 0.5 its middle. */
export interface Spot {
  target: Target;
  x?: number;
  y?: number;
}

export interface MoveOptions {
  /** How long the move takes, in milliseconds, before the place's pace is applied. */
  duration?: number;
}

/** What a script gets. Every method waits for its step to finish, and throws `Stopped` once the play has to stop. */
export interface Hand {
  /** The preview's own element: everything a script looks for is inside it. */
  readonly root: HTMLElement;
  /** "page": the one preview of a component's own page. "tile": one of many, which plays calmer. */
  readonly place: "page" | "tile";
  /** Reduced motion: nothing moves. Steps happen at once and the hand is not drawn, so the preview shows its end state. */
  readonly instant: boolean;
  /** Waits for an element in the preview or a layer it opened, up to two seconds. */
  find(target: Target): Promise<Element>;
  /** Every element in the preview (and the layers it opened) that matches, now. */
  all(selector: string): Element[];
  /** Moves the hand to the middle of an element, or to a spot on it, hovering whatever it passes over. */
  move(to: Target | Spot, options?: MoveOptions): Promise<void>;
  /** Moves there and stays a moment. */
  hover(to: Target | Spot, ms?: number): Promise<void>;
  /** Moves there and presses: down, up, click. */
  press(to: Target | Spot, options?: MoveOptions): Promise<void>;
  /** Moves there and presses the secondary button, which opens a context menu. */
  context(to: Target | Spot): Promise<void>;
  /** Presses at `from`, moves to `to` with the button held, and lets go. */
  drag(from: Target | Spot, to: Target | Spot, options?: MoveOptions): Promise<void>;
  /** Scrolls a box inside the preview (never the page) to `top` pixels, or to its end. */
  scroll(box: Target, top: number | "end", options?: MoveOptions): Promise<void>;
  /** Types into a text field without focusing it, as input events the field's own code reads. */
  type(field: Target, text: string, options?: { perKey?: number }): Promise<void>;
  /** Waits, in milliseconds, before the place's pace is applied. */
  wait(ms: number): Promise<void>;
  /** Moves the hand off the preview, so whatever it hovered lets go. */
  leave(): Promise<void>;
  /** Rests where the hand is when the script ends: what it hovers stays hovered (a tooltip stays up) as the hand hides. */
  stay(): void;
}

/** Shorthand for a target found by the text it shows, such as a button's label. */
export const text = (value: string | RegExp, selector?: string): Target => ({ text: value, selector });

const CLICKABLE = "button, a, [role='button'], [role='tab'], [role='menuitem'], [role='option'], [role='switch'], [role='checkbox'], [role='radio'], label, summary, input, [tabindex]";

function matches(el: Element, value: string | RegExp) {
  const content = (el.textContent ?? "").replace(/\s+/g, " ").trim();
  const label = el.getAttribute("aria-label") ?? "";
  return typeof value === "string" ? content === value || label === value : value.test(content) || value.test(label);
}

/** The element a target names inside `root`, or null while it isn't there. */
export function resolve(root: Element, target: Target): Element | null {
  if (typeof target === "function") return target() ?? null;
  if (typeof target === "string") return root.querySelector(target);
  if (target instanceof Element) return target;
  // By text: the innermost clickable thing that shows it, else the innermost element of any kind.
  const pool = [...root.querySelectorAll(target.selector ?? CLICKABLE)].filter((el) => matches(el, target.text));
  const pick = (list: Element[]) => list.find((el) => !list.some((other) => other !== el && el.contains(other))) ?? null;
  if (pool.length) return pick(pool);
  if (target.selector) return null;
  return pick([...root.querySelectorAll("*")].filter((el) => matches(el, target.text)));
}

export interface HandOptions {
  root: HTMLElement;
  /** The box the hand may roam: the preview's stage. Layers the preview opens count as inside it. */
  stage: HTMLElement;
  place: "page" | "tile";
  instant: boolean;
  signal: AbortSignal;
  /** Called with the hand's place in viewport pixels, or null when it hides, and whether the button is down. */
  draw: (at: { x: number; y: number; down: boolean } | null) => void;
}

interface Capture {
  get(): Element | null;
  set(el: Element | null): void;
}
/** The hands playing now. Each keeps its own pointer capture. */
const hands = new Set<Capture>();
let installed = false;

/**
 * Pointer capture for the hand's pointer id is kept by the hand: the browser refuses an id it doesn't know. Installed
 * once; every other pointer id goes to the browser as before.
 */
function installCapture() {
  if (installed || typeof Element === "undefined") return;
  installed = true;
  const proto = Element.prototype;
  const native = { set: proto.setPointerCapture, release: proto.releasePointerCapture, has: proto.hasPointerCapture };
  const current = () => [...hands].at(-1);
  proto.setPointerCapture = function (this: Element, id: number) {
    if (id === PLAY_POINTER) current()?.set(this);
    else native.set.call(this, id);
  };
  proto.releasePointerCapture = function (this: Element, id: number) {
    if (id !== PLAY_POINTER) return native.release.call(this, id);
    const hand = current();
    if (hand?.get() === this) hand.set(null);
  };
  proto.hasPointerCapture = function (this: Element, id: number) {
    return id === PLAY_POINTER ? current()?.get() === this : native.has.call(this, id);
  };
}

/** A spot, not a target. (An <a> has a `target` property of its own, so test for elements first.) */
const isSpot = (to: Target | Spot): to is Spot => typeof to === "object" && to !== null && !(to instanceof Element) && "target" in to;

/** Where a drag goes when it happens at once: a control tells a drag from a press by its first moves, so it needs a few. */
const AT_ONCE = [0.15, 0.5, 1];

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

export interface PlayingHand extends Hand {
  /** Does the rest of the script at once: time is up, and the preview still ends on the state worth seeing. */
  finish(): void;
  /** Lets go of anything still pressed or hovered. */
  release(): void;
}

/**
 * Makes the hand for one play. Call `release()` when the play ends, however it ends: it lets go of anything still
 * pressed or hovered, so the visitor's own pointer takes over cleanly.
 */
export function createHand(options: HandOptions): PlayingHand {
  const { root, stage, place, instant, signal, draw } = options;
  // Where a script looks: the preview's box, which holds the layers its demo opens too (LayerContainer in Live.tsx).
  const scope = root.closest<HTMLElement>("[data-kiln-layer-container]") ?? root;
  const pace = place === "tile" ? 1.2 : 1;
  const view = root.ownerDocument.defaultView ?? window;
  const doc = root.ownerDocument;
  let at: { x: number; y: number } | null = null;
  let over: Element | null = null;
  let down = false;
  let captured: Element | null = null;
  let staying = false;
  // Every step happens at once: with reduced motion from the start, else once the play runs out of time.
  let quick = instant;
  let wake: (() => void) | null = null;

  const check = () => {
    if (signal.aborted) throw new Stopped();
  };

  const frame = () =>
    new Promise<void>((done, fail) => {
      if (signal.aborted) return fail(new Stopped());
      view.requestAnimationFrame(() => (signal.aborted ? fail(new Stopped()) : done()));
    });

  /** Waits, or only until the next frame once every step happens at once. `real` time passes all the same. */
  const sleep = (ms: number, real = false) =>
    quick && !real
      ? frame()
      : new Promise<void>((done, fail) => {
          if (signal.aborted) return fail(new Stopped());
          const end = (then: () => void) => {
            view.clearTimeout(id);
            signal.removeEventListener("abort", stop);
            wake = null;
            then();
          };
          const stop = () => end(() => fail(new Stopped()));
          wake = () => end(done);
          const id = view.setTimeout(wake, ms);
          signal.addEventListener("abort", stop, { once: true });
        });

  /** Inside the stage, or in a layer the preview opened (one marked for a stage, or inside a container). */
  const inPreview = (el: Element | null): el is Element => !!el && (stage.contains(el) || !!el.closest("[data-kiln-stage-layer], [data-kiln-layer-container]"));

  const spotOf = (to: Target | Spot, el: Element) => {
    const box = el.getBoundingClientRect();
    const spot = isSpot(to) ? to : { target: to };
    // Fractions run from the start edge, so a script reads the same in right to left.
    const rtl = view.getComputedStyle(el).direction === "rtl";
    const fx = spot.x ?? 0.5;
    return { x: box.left + box.width * (rtl ? 1 - fx : fx), y: box.top + box.height * (spot.y ?? 0.5) };
  };

  const find = async (target: Target) => {
    const until = performance.now() + 2000;
    for (;;) {
      check();
      const el = resolve(scope, target);
      if (el && el.isConnected) return el;
      if (performance.now() > until) throw new Stopped();
      await sleep(50);
    }
  };

  const targetOf = (to: Target | Spot) => (isSpot(to) ? to.target : to);

  const pointerInit = (x: number, y: number, buttons: number, related: Element | null = null): PointerEventInit => ({
    bubbles: true,
    cancelable: true,
    composed: true,
    clientX: x,
    clientY: y,
    screenX: x + view.screenX,
    screenY: y + view.screenY,
    button: 0,
    buttons,
    relatedTarget: related,
    pointerId: PLAY_POINTER,
    pointerType: "mouse",
    isPrimary: true,
    width: 1,
    height: 1,
    pressure: buttons ? 0.5 : 0,
  });

  const send = (el: Element, type: string, x: number, y: number, extra: { bubbles?: boolean; related?: Element | null; detail?: number } = {}) => {
    const buttons = down ? 1 : 0;
    const init = { ...pointerInit(x, y, buttons, extra.related ?? null), bubbles: extra.bubbles ?? true };
    const event = type.startsWith("pointer") ? new PointerEvent(type, init) : new MouseEvent(type, { ...init, detail: extra.detail ?? 0 });
    return el.dispatchEvent(event);
  };

  /** Leaves `from` for `to` the way a browser does: out and leave on the old, over and enter on the new. */
  const cross = (from: Element | null, to: Element | null, x: number, y: number) => {
    if (from === to) return;
    const chain = (el: Element | null) => {
      const list: Element[] = [];
      for (let n = el; n && n !== stage.parentElement; n = n.parentElement) list.push(n);
      return list;
    };
    const left = chain(from).filter((el) => !to || !el.contains(to));
    const entered = chain(to).filter((el) => !from || !el.contains(from));
    if (from && from.isConnected) {
      send(from, "pointerout", x, y, { related: to });
      send(from, "mouseout", x, y, { related: to });
      for (const el of left) {
        send(el, "pointerleave", x, y, { bubbles: false, related: to });
        send(el, "mouseleave", x, y, { bubbles: false, related: to });
      }
    }
    if (to) {
      send(to, "pointerover", x, y, { related: from });
      send(to, "mouseover", x, y, { related: from });
      for (const el of entered.reverse()) {
        send(el, "pointerenter", x, y, { bubbles: false, related: from });
        send(el, "mouseenter", x, y, { bubbles: false, related: from });
      }
    }
    over = to;
  };

  /** What is under a point: the topmost element there, if it belongs to the preview, else the element aimed at. */
  const under = (x: number, y: number, aimed: Element) => {
    const hit = doc.elementFromPoint?.(x, y) ?? null;
    return inPreview(hit) ? hit : aimed;
  };

  /** Puts the hand at a point and tells whatever is under it. */
  const place_ = (x: number, y: number, aimed: Element) => {
    at = { x, y };
    const target = captured ?? under(x, y, aimed);
    if (!captured) cross(over, target, x, y);
    send(target, "pointermove", x, y);
    send(target, "mousemove", x, y);
    draw({ x, y, down });
  };

  /** Keeps focus and the page's scroll where they were while a demo's own code runs. */
  const steady = <T>(run: () => T): T => {
    const focused = doc.activeElement;
    const scroll = { x: view.scrollX, y: view.scrollY };
    try {
      return run();
    } finally {
      if (doc.activeElement !== focused) {
        if (focused instanceof HTMLElement && focused !== doc.body) focused.focus({ preventScroll: true });
        else if (doc.activeElement instanceof HTMLElement) doc.activeElement.blur();
      }
      if (view.scrollX !== scroll.x || view.scrollY !== scroll.y) view.scrollTo({ left: scroll.x, top: scroll.y, behavior: "instant" });
    }
  };

  // `held` is a drag: it runs straight, since a curve would start out mostly up or down and read as a scroll.
  const move = async (to: Target | Spot, opts: MoveOptions = {}, held = false) => {
    const el = await find(targetOf(to));
    const end = spotOf(to, el);
    if (!at) {
      if (quick) return steady(() => place_(end.x, end.y, el));
      // The first move starts from the stage's lower end corner, off the content, so the hand is seen arriving.
      const box = stage.getBoundingClientRect();
      at = { x: box.right - 24, y: box.bottom - 16 };
      draw({ ...at, down });
    }
    const start = at;
    const distance = Math.hypot(end.x - start.x, end.y - start.y);
    const duration = (opts.duration ?? Math.min(900, 260 + distance * 1.4)) * pace;
    const steps = held ? [...AT_ONCE] : [1];
    const t0 = performance.now();
    for (let k = 0; k < 1; ) {
      await frame();
      const t = Math.min(1, (performance.now() - t0) / duration);
      k = quick ? Math.max(k, steps.shift() ?? 1) : ease(t);
      // A slight arc, as a hand moves, rather than a ruler-straight line.
      const lift = held || quick ? 0 : Math.sin(Math.PI * t) * Math.min(24, distance * 0.08);
      // Re-read the target each frame: it may move (a magnetic button, a card that lifts).
      const live = spotOf(to, el.isConnected ? el : await find(targetOf(to)));
      steady(() => place_(start.x + (live.x - start.x) * k, start.y + (live.y - start.y) * k - lift, el));
    }
  };

  const wait = (ms: number) => sleep(ms * pace);

  const press = async (to: Target | Spot, opts?: MoveOptions) => {
    await move(to, opts);
    await wait(90);
    const el = await find(targetOf(to));
    const { x, y } = at!;
    const target = under(x, y, el);
    steady(() => {
      down = true;
      draw({ x, y, down });
      send(target, "pointerdown", x, y);
      send(target, "mousedown", x, y, { detail: 1 });
    });
    await sleep(110);
    steady(() => {
      const up = captured ?? under(x, y, el);
      down = false;
      send(up, "pointerup", x, y);
      send(up, "mouseup", x, y, { detail: 1 });
      captured = null;
      // A click goes to what was pressed, if the release is still on it, as in a browser.
      if (target.isConnected && (up === target || target.contains(up) || up.contains(target))) send(target, "click", x, y, { detail: 1 });
      draw({ x, y, down });
    });
    await frame();
  };

  const context = async (to: Target | Spot) => {
    await move(to);
    await wait(90);
    const el = await find(targetOf(to));
    const { x, y } = at!;
    const target = under(x, y, el);
    steady(() => {
      const init = { ...pointerInit(x, y, 2), button: 2 };
      target.dispatchEvent(new PointerEvent("pointerdown", init));
      target.dispatchEvent(new MouseEvent("mousedown", { ...init, detail: 1 }));
      target.dispatchEvent(new MouseEvent("contextmenu", { ...init, detail: 1 }));
      target.dispatchEvent(new PointerEvent("pointerup", { ...init, buttons: 0 }));
      target.dispatchEvent(new MouseEvent("mouseup", { ...init, buttons: 0, detail: 1 }));
    });
    await frame();
  };

  const drag = async (from: Target | Spot, to: Target | Spot, opts?: MoveOptions) => {
    await move(from);
    const el = await find(targetOf(from));
    const start = at!;
    const target = under(start.x, start.y, el);
    steady(() => {
      down = true;
      send(target, "pointerdown", start.x, start.y);
      send(target, "mousedown", start.x, start.y, { detail: 1 });
      draw({ ...start, down });
    });
    try {
      await wait(120);
      await move(to, { duration: opts?.duration ?? 700 }, true);
      // Held still before it lets go, even when all the rest happens at once: else the drag would read as a flick.
      await sleep(120, true);
    } finally {
      if (down) letGo();
    }
  };

  const letGo = () => {
    if (!down || !at) return;
    const { x, y } = at;
    const up = captured ?? over ?? root;
    steady(() => {
      down = false;
      send(up, "pointerup", x, y);
      send(up, "mouseup", x, y, { detail: 1 });
    });
    captured = null;
    draw({ x, y, down });
  };

  const scroll = async (box: Target, top: number | "end", opts: MoveOptions = {}) => {
    const el = await find(box);
    const goal = top === "end" ? el.scrollHeight - el.clientHeight : top;
    const from = el.scrollTop;
    const duration = (opts.duration ?? 1400) * pace;
    const t0 = performance.now();
    for (;;) {
      await frame();
      const t = quick ? 1 : Math.min(1, (performance.now() - t0) / duration);
      el.scrollTo({ top: from + (goal - from) * ease(t), behavior: "instant" });
      if (t >= 1) break;
    }
  };

  const type = async (field: Target, value: string, opts: { perKey?: number } = {}) => {
    const el = await find(field);
    if (!(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)) return;
    const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value")?.set;
    const write = (next: string) => {
      setter?.call(el, next);
      el.dispatchEvent(new Event("input", { bubbles: true }));
    };
    for (let i = 0; i < value.length; ) {
      const next = quick ? value.slice(i) : value[i]!;
      steady(() => write(el.value + next));
      i += next.length;
      await wait(opts.perKey ?? 70);
    }
  };

  const leave = async () => {
    if (!at) return;
    const box = stage.getBoundingClientRect();
    if (!quick) {
      // Out through the nearest side of the stage.
      const start = at;
      const end = { x: box.right + 12, y: start.y };
      const t0 = performance.now();
      const duration = 420 * pace;
      for (;;) {
        await frame();
        const t = quick ? 1 : Math.min(1, (performance.now() - t0) / duration);
        const x = start.x + (end.x - start.x) * ease(t);
        if (x < box.right - 2) steady(() => place_(x, start.y, over ?? root));
        else draw({ x, y: start.y, down });
        if (t >= 1) break;
      }
    }
    release();
  };

  /** Lets go of everything, then hides the hand. Safe to call more than once. */
  const release = () => {
    letGo();
    if (over && at && !(staying && !signal.aborted)) {
      const { x, y } = at;
      steady(() => cross(over, null, x, y));
    }
    over = null;
    at = null;
    draw(null);
  };

  const capture: Capture = {
    get: () => captured,
    set: (el) => {
      captured = el;
    },
  };
  hands.add(capture);
  installCapture();

  return {
    root,
    place,
    instant,
    find,
    all: (selector) => [...scope.querySelectorAll(selector)],
    context,
    move,
    hover: async (to, ms = 700) => {
      await move(to);
      await wait(ms);
    },
    press,
    drag,
    scroll,
    type,
    wait,
    leave,
    stay: () => {
      staying = true;
    },
    finish: () => {
      quick = true;
      wake?.();
    },
    release: () => {
      release();
      hands.delete(capture);
    },
  };
}
