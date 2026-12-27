"use client";

// Modal layers: dialogs, alert dialogs, drawers, bottom sheets and command palettes. Each one is a native <dialog>
// opened with showModal(), so the browser paints it in the top layer and makes the page behind it inert. The <dialog>
// is a full-viewport box that neither clips nor transforms; the scrim and the panel are children that animate. This
// module holds the behaviour they share, so every modal layer in every theme closes, traps focus and hands focus back
// the same way:
//
// - Escape is read on keydown at the window, after the page's own handlers have run, and only by the topmost modal
//   layer. A layer opened inside it (a popover, a menu, a select list) that uses the key first must cancel it with
//   preventDefault (Floating UI layers call claimEscape from layer.ts): stopping it alone keeps it from this listener,
//   but its default still runs, and that is the browser's close request for the <dialog>. The modal prevents the key's
//   default itself, so that request never closes the <dialog> before its exit animation has played. Other close
//   requests (the Android back gesture) arrive as a `cancel` event and are treated like Escape. A non-modal layer
//   open inside the modal that reads Escape on the window too (marked with ESCAPE_LAYER from layer.ts) gets it first.
// - Tab and Shift+Tab wrap around inside the topmost modal, as the WAI-ARIA dialog pattern asks.
// - Page scroll is locked while any modal is open (counted, so nested modals unlock only when the last one closes).
// - Focus moves in on open, and back to whatever opened the layer once it has closed.
// - The open layers are kept in the order they opened, so the one on top is known (`openModals`), whatever their
//   order in the DOM. The Toaster follows it.
// - jsdom has no showModal: the layer then falls back to the `open` attribute, so tests can mount it.
// - Inside a layer container (layer-container.tsx) a modal layer opens with show(), not showModal(): its scrim covers
//   the container, only what is behind it in the container becomes inert, the page keeps scrolling, and it takes focus
//   only when focus was inside the container as it opened. Escape counts only when it is pressed in the container.

import {
  cloneElement,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type HTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactElement,
  type Ref,
  type RefObject,
} from "react";
import { ESCAPE_LAYER, LayerParent, focusIsIn, layerContainer, layerHost, type LayerHost } from "./layer.js";
import { useLayerScope } from "./layer-container.js";
import { useMergedRefs } from "./refs.js";

/* Opening and closing ---------------------------------------------------------------------------------- */

/** Opens the <dialog>: as a modal in the page, or with show() inside a layer container (`modal` false). */
function show(dialog: HTMLDialogElement, modal = true) {
  if (typeof dialog.showModal !== "function") {
    dialog.setAttribute("open", "");
    return;
  }
  if (dialog.open) {
    try {
      if (dialog.matches(":modal") === modal) return;
    } catch {
      // No :modal selector (Safari before 15.6): reopen it to be sure.
    }
    dialog.close();
  }
  if (modal) dialog.showModal();
  else {
    // show() moves focus into the dialog and scrolls the page to it. Inert for that moment, it does neither: the
    // caller moves focus itself, and only when focus was in the container.
    const inert = dialog.inert;
    dialog.inert = true;
    dialog.show();
    dialog.inert = inert;
  }
}

/** How many open container layers made each element inert, so the last one to close gives it back. */
const inertBy = new WeakMap<Element, number>();

/**
 * Makes everything in `container` inert except `dialog` and the elements around it, as showModal does for the page.
 * Returns the undo. Elements that were inert already are left as they were.
 */
function inertAround(dialog: HTMLElement, container: HTMLElement): () => void {
  const mine: Element[] = [];
  for (let node: HTMLElement = dialog; node !== container && node.parentElement; node = node.parentElement) {
    for (const sibling of Array.from(node.parentElement.children)) {
      if (sibling === node) continue;
      const count = inertBy.get(sibling);
      if (count === undefined && sibling.hasAttribute("inert")) continue;
      inertBy.set(sibling, (count ?? 0) + 1);
      sibling.setAttribute("inert", "");
      mine.push(sibling);
    }
  }
  return () => {
    for (const el of mine) {
      const count = (inertBy.get(el) ?? 1) - 1;
      if (count > 0) inertBy.set(el, count);
      else {
        inertBy.delete(el);
        el.removeAttribute("inert");
      }
    }
  };
}

function hide(dialog: HTMLDialogElement) {
  if (typeof dialog.close === "function") dialog.close();
  else dialog.removeAttribute("open");
}

/* Focus ------------------------------------------------------------------------------------------------- */

const FOCUSABLE =
  'a[href], area[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), iframe, summary, audio[controls], video[controls], [contenteditable]:not([contenteditable="false"]), [tabindex]';

/** The controls inside `root` that Tab reaches, in document order. */
export function tabbables(root: Element): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (el) =>
      el.tabIndex >= 0 &&
      !el.closest("[inert], [hidden]") &&
      // Skips controls that are not rendered (display: none, a closed <details>). jsdom has no layout: keep them all.
      (typeof el.checkVisibility !== "function" || el.checkVisibility({ visibilityProperty: true })),
  );
}

/* The stack of open modal layers, and the keys they share ------------------------------------------------ */

interface Entry {
  dialog: HTMLDialogElement;
  /** The layer container it opened in, or null for a modal over the whole page. */
  container: HTMLElement | null;
  /** Escape or another close request reached this layer. */
  escape: () => void;
}

const stack: Entry[] = [];
/** The topmost layer an event at `target` reaches: a layer in a container only hears events inside that container. */
const topFor = (target: EventTarget | null) => {
  for (let i = stack.length - 1; i >= 0; i--) {
    const entry = stack[i]!;
    if (!entry.container || (target instanceof Node && entry.container.contains(target))) return entry;
  }
  return undefined;
};
/** The topmost layer in the same place as `entry`: the page, or its container. */
const topBeside = (entry: Entry | undefined) => {
  for (let i = stack.length - 1; i >= 0; i--) if (stack[i]!.container === entry?.container) return stack[i];
  return undefined;
};

/**
 * The <dialog> of every open modal layer, from the bottom one to the one on top, which is the one opened last. A
 * layer that closes leaves this list as its <dialog> closes; one playing its exit is still in it.
 */
export function openModals(): HTMLDialogElement[] {
  return stack.map((entry) => entry.dialog);
}

/** Where each open modal hands focus back to, so a layer opened from one that is closing can take its opener. */
const openers = new WeakMap<HTMLDialogElement, () => HTMLElement | null>();
/** What had focus just before each open dialog took it. */
const focusedBefore = new WeakMap<HTMLDialogElement, HTMLElement | null>();
/** An Escape key is down: a `cancel` event now is that key's close request, which the keydown path already owns. */
let escapeHeld = false;
let escapeTimer: ReturnType<typeof setTimeout> | undefined;

function onKeyCapture(e: KeyboardEvent) {
  if (e.key !== "Escape") return;
  escapeHeld = true;
  clearTimeout(escapeTimer);
  escapeTimer = setTimeout(() => (escapeHeld = false), 1000);
}
function onKeyUpCapture(e: KeyboardEvent) {
  if (e.key !== "Escape") return;
  clearTimeout(escapeTimer);
  escapeTimer = setTimeout(() => (escapeHeld = false), 0);
}
function onKey(e: KeyboardEvent) {
  // An IME is composing: Escape drops the composition, not the layer.
  if (e.key !== "Escape" || e.defaultPrevented || e.isComposing || e.keyCode === 229) return;
  const entry = topFor(e.target);
  if (!entry) return;
  // Its own listener runs after this one, which is older: leave the key to it, and it cancels the key itself.
  if (entry.dialog.querySelector(`[${ESCAPE_LAYER}]`)) return;
  e.preventDefault();
  entry.escape();
}

function listen(on: boolean) {
  if (on) {
    window.addEventListener("keydown", onKeyCapture, true);
    window.addEventListener("keyup", onKeyUpCapture, true);
    window.addEventListener("keydown", onKey);
  } else {
    window.removeEventListener("keydown", onKeyCapture, true);
    window.removeEventListener("keyup", onKeyUpCapture, true);
    window.removeEventListener("keydown", onKey);
  }
}

/* Scroll lock -------------------------------------------------------------------------------------------- */

let locks = 0;
let unlock: (() => void) | null = null;

/** Locks page scroll until the returned function runs. Counted, so nested modals unlock only with the last one. */
export function lockScroll(): () => void {
  if (locks++ === 0) {
    const html = document.documentElement;
    const was = { overflow: html.style.overflow, paddingRight: html.style.paddingRight };
    // Hiding the scrollbar would widen the page: pad it by the scrollbar's width, unless the page keeps a gutter.
    const gap = html.clientWidth > 0 ? window.innerWidth - html.clientWidth : 0; // 0 wide: no layout, as in jsdom
    const style = getComputedStyle(html);
    const stable = (style.getPropertyValue("scrollbar-gutter") || "").includes("stable");
    html.style.overflow = "hidden";
    if (gap > 0 && !stable) html.style.paddingRight = `calc(${style.paddingRight || "0px"} + ${gap}px)`;
    unlock = () => {
      html.style.overflow = was.overflow;
      html.style.paddingRight = was.paddingRight;
    };
  }
  let done = false;
  return () => {
    if (done) return;
    done = true;
    if (--locks === 0) {
      unlock?.();
      unlock = null;
    }
  };
}

/* useModal: the behaviour of one open <dialog> ------------------------------------------------------------ */

export interface ModalOptions {
  /** False while the layer plays its exit: Escape and close requests are swallowed, so nothing closes twice. */
  active: boolean;
  /** Escape, or another close request such as the Android back gesture. Close the layer here, or ignore it. */
  onEscape: () => void;
  /** Where focus goes when it opens. Defaults to the first control Tab reaches, else the <dialog> itself. */
  initialFocus?: () => HTMLElement | null | undefined;
  /** Where focus goes once it has closed. Defaults to whatever had focus when it opened. */
  returnFocus?: () => HTMLElement | null | undefined;
}

/**
 * Opens the <dialog> in `dialog` with showModal() when the calling component mounts, and closes it when it unmounts,
 * so render the component only while the layer is open or playing its exit (inside AnimatePresence). Spread the
 * returned `onKeyDown` on the <dialog>: it keeps Tab inside.
 */
export function useModal(dialog: RefObject<HTMLDialogElement | null>, options: ModalOptions) {
  const latest = useRef(options);
  useLayoutEffect(() => {
    latest.current = options;
  });

  useLayoutEffect(() => {
    const el = dialog.current;
    if (!el) return;
    const before = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const container = layerContainer(el.parentElement);
    // In a container it takes focus only if focus was in there; otherwise whoever has it keeps it.
    const takeFocus = !container || focusIsIn(container);
    let closing = false;
    const entry: Entry = {
      dialog: el,
      container,
      escape: () => {
        if (latest.current.active) latest.current.onEscape();
      },
    };
    stack.push(entry);
    openers.set(el, () => latest.current.returnFocus?.() ?? before);
    focusedBefore.set(el, before === document.body ? null : before);
    if (stack.length === 1) listen(true);
    const release = container ? inertAround(el, container) : lockScroll();
    // Inside a container the <dialog> is not in the top layer: lift it above the container's own positioned content.
    // The page around it stays usable, so it is not modal to assistive tech either.
    // It also clips what reaches past its edges (a sheet's overscroll strip), which would let a container that scrolls
    // scroll it into view.
    const { zIndex, overflow } = el.style;
    const ariaModal = el.getAttribute("aria-modal");
    if (container) {
      el.style.zIndex = "50";
      el.style.overflow = "clip";
      el.removeAttribute("aria-modal");
    }
    show(el, !container);
    if (takeFocus) {
      const target = latest.current.initialFocus?.() ?? tabbables(el)[0] ?? el;
      target.focus({ preventScroll: true });
    }

    // A close request that is not the Escape key (the keydown path owns that one).
    const onCancel = (e: Event) => {
      e.preventDefault();
      if (!escapeHeld && topBeside(entry) === entry) entry.escape();
    };
    // The browser closed it anyway (a close request it would not let us cancel): open it again, and let the layer
    // decide, so it still plays its exit or stays open.
    // The event is queued, so it can arrive after the dialog was opened again (React's StrictMode runs this effect,
    // its cleanup, and the effect again): a close that left it open is stale.
    const onClose = () => {
      if (closing || !el.isConnected || el.open) return;
      show(el, !container);
      entry.escape();
    };
    el.addEventListener("cancel", onCancel);
    el.addEventListener("close", onClose);
    return () => {
      closing = true;
      el.removeEventListener("cancel", onCancel);
      el.removeEventListener("close", onClose);
      stack.splice(stack.indexOf(entry), 1);
      if (stack.length === 0) listen(false);
      // Hand focus back only if it is still ours: a command that opened another dialog keeps that one focused.
      const holder = document.activeElement;
      const ours = !holder || holder === document.body || el.contains(holder);
      hide(el);
      release();
      if (container) {
        el.style.zIndex = zIndex;
        el.style.overflow = overflow;
        if (ariaModal !== null) el.setAttribute("aria-modal", ariaModal);
      }
      const back = latest.current.returnFocus?.() ?? before;
      if (takeFocus && ours && back?.isConnected) back.focus({ preventScroll: true });
    };
  }, [dialog]);

  // The layer it was opened from (a Popover, a menu) knows it is open until it starts to leave.
  const parent = useContext(LayerParent);
  const { active } = options;
  useLayoutEffect(() => {
    const el = dialog.current;
    return el && parent && active ? parent(el) : undefined;
  }, [dialog, parent, active]);

  // A React handler, so a layer inside (a popover that moves Tab into its panel) handles the key first.
  const onKeyDown = useCallback(
    (e: ReactKeyboardEvent<HTMLElement>) => {
      const el = dialog.current;
      if (e.key !== "Tab" || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || !el) return;
      if (topBeside(stack.find((entry) => entry.dialog === el))?.dialog !== el) return;
      const items = tabbables(el);
      if (items.length === 0) {
        e.preventDefault();
        return;
      }
      const at = document.activeElement;
      // By position, so focus on something outside the Tab order (the panel, tabindex -1) still finds the edge.
      const side = e.shiftKey ? Node.DOCUMENT_POSITION_PRECEDING : Node.DOCUMENT_POSITION_FOLLOWING;
      const edge = !at || !el.contains(at) || !items.some((item) => item !== at && at.compareDocumentPosition(item) & side);
      if (!edge) return;
      e.preventDefault();
      (e.shiftKey ? items[items.length - 1] : items[0])?.focus();
    },
    [dialog],
  );

  return { onKeyDown };
}

/* useModalState: the open state, the trigger and where the layer mounts ------------------------------------ */

const noSubscribe = () => () => {};

export type ModalTrigger = ReactElement<HTMLAttributes<HTMLElement> & { ref?: Ref<HTMLElement> }>;

export interface ModalStateOptions {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** An element that opens the layer on click. It gets aria-haspopup, aria-expanded and aria-controls. */
  trigger?: ModalTrigger;
}

export interface ModalState {
  /** The id for the <dialog>; the trigger's aria-controls points at it while it is open. */
  id: string;
  open: boolean;
  setOpen: (open: boolean) => void;
  /** The trigger, wired up, to render where it was given. */
  trigger: ReactElement | null;
  /** Where to portal the <dialog>, and whether it needs `dark`. `root` is null until the first open on the client. */
  host: LayerHost;
  /** What opened the layer (the trigger, or the focused element), for focus to return to. */
  opener: () => HTMLElement | null;
}

/**
 * The open / defaultOpen / onOpenChange pair of a modal layer, its trigger, and its host: the open dialog that holds
 * whatever opened it (so a layer opened from inside a modal stacks on it), else `document.body`.
 */
export function useModalState({ open: openProp, defaultOpen = false, onOpenChange, trigger }: ModalStateOptions): ModalState {
  const id = useId();
  const [inner, setInner] = useState(defaultOpen);
  const open = openProp ?? inner;
  const setOpen = useCallback(
    (next: boolean) => {
      if (openProp === undefined) setInner(next);
      onOpenChange?.(next);
    },
    [openProp, onOpenChange],
  );
  const hydrated = useSyncExternalStore(
    noSubscribe,
    () => true,
    () => false,
  );
  const triggerEl = useRef<HTMLElement | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const [host, setHost] = useState<LayerHost>({ root: null, dark: false });
  // Rendered in a layer container, it opens there even when something outside it has focus.
  const scope = useLayerScope();

  // Each time it opens: remember the opener and mount next to it.
  useLayoutEffect(() => {
    // In a container that is still mounting: wait for its element.
    if (!open || scope === null) return;
    let focused = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null;
    // Once it has a host, the layer mounts and takes focus in this same commit, before this effect runs: look at what
    // had focus before it. (Also when it reopens while still leaving.)
    const own = document.getElementById(id);
    if (own instanceof HTMLDialogElement && focused && own.contains(focused)) focused = focusedBefore.get(own) ?? null;
    // Opened from a modal layer that is closing (a command palette running "New project"): stand in for that layer,
    // so this one mounts beside it, not inside it, and focus goes back to what opened it.
    const leaving = focused?.closest<HTMLDialogElement>("dialog[data-closing]");
    if (leaving) focused = openers.get(leaving)?.() ?? null;
    opener.current = triggerEl.current ?? focused;
    if (scope && !(opener.current && scope.contains(opener.current))) opener.current = null;
    let anchor: Element = opener.current ?? scope ?? document.body;
    // Rendered in the page, it opens over the page even when focus is inside a container: a search palette whose
    // shortcut is pressed in a preview.
    if (scope === undefined) for (let box = layerContainer(anchor); box; box = layerContainer(anchor)) anchor = box.parentElement ?? document.body;
    const next = layerHost(anchor);
    setHost((was) => (was.root === next.root && was.dark === next.dark ? was : next));
  }, [open, id, scope]);

  const theirRef = trigger?.props.ref;
  const triggerRef = useMergedRefs(triggerEl, theirRef);
  const theirClick = trigger?.props.onClick;
  const wired = trigger
    ? cloneElement(trigger, {
        ref: triggerRef,
        "aria-haspopup": "dialog",
        "aria-expanded": open,
        "aria-controls": open ? id : undefined,
        onClick: (e: ReactMouseEvent<HTMLElement>) => {
          theirClick?.(e);
          if (!e.defaultPrevented) setOpen(true);
        },
      })
    : null;

  return {
    id,
    open,
    setOpen,
    trigger: wired,
    host: hydrated ? host : { root: null, dark: false },
    opener: () => opener.current,
  };
}

/* useCloseRequest: a gesture that asks to close, and takes no for an answer ------------------------------------- */

/**
 * For a gesture that closes a layer itself (a drag that flings a drawer or a sheet away): call the returned function
 * right after asking the parent to close. If the layer is still present once React has rendered the answer (a parent
 * that keeps `open` true), `onDeclined` runs, so the panel can spring back instead of staying gone over an inert page.
 */
export function useCloseRequest(present: boolean, onDeclined: () => void): () => void {
  const [asked, setAsked] = useState(0);
  const pending = useRef(false);
  const latest = useRef(onDeclined);
  useLayoutEffect(() => {
    latest.current = onDeclined;
  });
  useEffect(() => {
    if (!pending.current) return;
    pending.current = false;
    if (present) latest.current();
  }, [asked, present]);
  return useCallback(() => {
    pending.current = true;
    setAsked((n) => n + 1);
  }, []);
}

/* useScrollEdges: hairlines that appear only while content scrolls under them -------------------------------- */

/**
 * Sets `data-scrolled` (the content has scrolled under the top edge) and `data-more` (more content below) on `marker`
 * from the scroll position of `scroller`, on the elements themselves, so scrolling never re-renders. Style a header's
 * and footer's dividers from them, e.g. `group-data-[scrolled]/panel:border-line-faint`.
 */
export function useScrollEdges(scroller: RefObject<HTMLElement | null>, marker: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const s = scroller.current;
    const m = marker.current;
    if (!s || !m) return;
    const update = () => {
      m.toggleAttribute("data-scrolled", s.scrollTop > 1);
      m.toggleAttribute("data-more", s.scrollTop + s.clientHeight < s.scrollHeight - 1);
    };
    update();
    s.addEventListener("scroll", update, { passive: true });
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    ro?.observe(s);
    if (s.firstElementChild) ro?.observe(s.firstElementChild);
    return () => {
      s.removeEventListener("scroll", update);
      ro?.disconnect();
    };
  }, [scroller, marker]);
}
