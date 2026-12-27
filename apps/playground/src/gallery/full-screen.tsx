import { useCallback, useLayoutEffect, useMemo, useRef, type KeyboardEvent as ReactKeyboardEvent, type RefObject } from "react";
import { useHydrated } from "./hydrated";

/*
 * The Blocks page's full screen: a native modal <dialog>, opened with showModal() while it is mounted. That puts it in
 * the browser's top layer and makes the page behind it inert, and a block's own layers find it: Kiln mounts a menu,
 * select list, sheet or dialog opened inside an open <dialog> in that dialog (core/layer.ts), so they stay visible,
 * clickable and inside the focus loop. The preview isn't re-rendered to get there: it lives in a holder element
 * (`useMovable`) that moves between the inline section and this dialog, so what someone typed or opened survives.
 *
 * Keys, the same contract as Kiln's modal layers (core/modal.ts), which this page can't import:
 * - Escape exits, unless something inside used it first: a Floating UI layer cancels the key (claimEscape), a block's
 *   modal (an open <dialog> inside this one) closes itself, and a non-modal layer marked data-kiln-escape-layer (the
 *   App shell's nav drawer) reads it after us. The Android back gesture arrives as `cancel` and is treated the same.
 * - Tab and Shift+Tab wrap around inside, unless a block's modal is open (it keeps its own loop).
 * - Focus moves in on open, and back to the full-screen button after.
 */

/** Kiln's mark for a non-modal layer that reads Escape on the window (ESCAPE_LAYER in core/layer.ts). */
const ESCAPE_LAYER = "data-kiln-escape-layer";

const FOCUSABLE =
  'a[href], area[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), iframe, summary, audio[controls], video[controls], [contenteditable]:not([contenteditable="false"]), [tabindex]';

/** The controls inside `root` that Tab reaches, in document order. */
function tabbables(root: Element): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (el) =>
      el.tabIndex >= 0 &&
      !el.closest("[inert], [hidden]") &&
      // Leaves out controls that aren't rendered. jsdom has no layout: keep them all.
      (typeof el.checkVisibility !== "function" || el.checkVisibility({ visibilityProperty: true })),
  );
}

/** A modal or an Escape-reading layer of the block's own is open inside: it owns Escape and Tab. */
const layerInside = (dialog: HTMLElement) => !!dialog.querySelector(`dialog[open], [${ESCAPE_LAYER}]`);

/**
 * A holder element for content that moves between places without re-rendering: portal the content into `holder`,
 * and pass `attach` as the ref of each place it can sit. The holder is `display: contents`, so its children lay out
 * as the place's own. Render the place before the portal, so the content's layout effects measure it in position.
 * There is no holder yet on the server and while its HTML is taken over: React can't put a portal in either.
 */
export function useMovable() {
  const hydrated = useHydrated();
  const holder = useMemo(() => {
    if (!hydrated) return null;
    const el = document.createElement("div");
    el.className = "contents";
    return el;
  }, [hydrated]);
  const attach = useCallback(
    (place: HTMLElement | null) => {
      if (place && holder && holder.parentElement !== place) place.appendChild(holder);
    },
    [holder],
  );
  return { holder, attach };
}

/**
 * Keeps Tab inside the open full screen. A React handler, so put it on an element around the content (inside the
 * portal): a layer in the block that moves Tab itself (a popover into its panel) handles the key first.
 */
export function trapTab(event: ReactKeyboardEvent<HTMLElement>, dialog: HTMLDialogElement | null) {
  if (event.key !== "Tab" || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || !dialog?.open || layerInside(dialog)) return;
  const items = tabbables(dialog);
  if (items.length === 0) {
    event.preventDefault();
    return;
  }
  const at = document.activeElement;
  // By position, so focus on something outside the Tab order (the dialog itself) still finds the edge.
  const side = event.shiftKey ? Node.DOCUMENT_POSITION_PRECEDING : Node.DOCUMENT_POSITION_FOLLOWING;
  const edge = !at || !dialog.contains(at) || !items.some((item) => item !== at && at.compareDocumentPosition(item) & side);
  if (!edge) return;
  event.preventDefault();
  (event.shiftKey ? items[items.length - 1] : items[0])?.focus();
}

export interface FullScreenProps {
  /** The ref for the <dialog>, for `trapTab`. */
  dialogRef: RefObject<HTMLDialogElement | null>;
  /** Where the moving content sits: `attach` from `useMovable`. */
  place: (node: HTMLElement | null) => void;
  /** The id of the element that names it. */
  labelledBy: string;
  /** Escape, or another close request. */
  onExit: () => void;
  /** What takes focus once it is open; the dialog itself if it returns nothing. */
  initialFocus: () => HTMLElement | null | undefined;
  className?: string;
}

/** The open full screen. Render it only while full screen is on; unmounting closes it. */
export function FullScreen({ dialogRef, place, labelledBy, onExit, initialFocus, className = "" }: FullScreenProps) {
  const latest = useRef({ onExit, initialFocus });
  useLayoutEffect(() => {
    latest.current = { onExit, initialFocus };
  });

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    let closing = false;
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", ""); // jsdom
    (latest.current.initialFocus() ?? dialog).focus({ preventScroll: true });

    const html = document.documentElement;
    const overflow = html.style.overflow;
    html.style.overflow = "hidden";

    // On the window, so it runs after the page's own handlers (and a layer's claimEscape) have had the key.
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented || event.isComposing || layerInside(dialog)) return;
      // Cancelling the key also stops the browser's own close request, which would shut the dialog under React.
      event.preventDefault();
      latest.current.onExit();
    };
    const onCancel = (event: Event) => {
      event.preventDefault();
      if (!layerInside(dialog)) latest.current.onExit();
    };
    // The browser closed it anyway (a close request it wouldn't let us cancel): follow it. The event is queued, so it
    // can be stale: StrictMode runs this effect, its cleanup (which closes the dialog) and the effect again.
    const onClose = () => {
      if (!closing && dialog.isConnected && !dialog.open) latest.current.onExit();
    };
    window.addEventListener("keydown", onKey);
    dialog.addEventListener("cancel", onCancel);
    dialog.addEventListener("close", onClose);
    return () => {
      closing = true;
      window.removeEventListener("keydown", onKey);
      dialog.removeEventListener("cancel", onCancel);
      dialog.removeEventListener("close", onClose);
      if (typeof dialog.close === "function") dialog.close();
      else dialog.removeAttribute("open");
      html.style.overflow = overflow;
    };
  }, [dialogRef]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={labelledBy}
      className={`fixed inset-0 m-0 size-full max-h-none max-w-none overflow-hidden border-0 text-ink outline-none backdrop:bg-transparent ${className}`}
    >
      <div ref={place} className="contents" />
    </dialog>
  );
}
