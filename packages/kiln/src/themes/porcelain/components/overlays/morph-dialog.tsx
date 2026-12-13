/*!
 * Kiln · Porcelain · Morph dialog
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/morphing-modal.tsx @ 76c1804.
 * Also from beUI, components/motion/center-morph-modal.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: one component for both: a native <dialog> opened with showModal() (src/core/modal.ts) instead of
 * a portal with its own focus trap; Kiln's API (a trigger or `open`, a `view` pair, a render-prop with `setView` and
 * `close`, sizes, Escape and backdrop dismissal that can each be turned off); the panel springs its real height
 * between views instead of a layout animation; the unfold reveals the surface from its centre with a clip that is
 * dropped once open, under a drop shadow that follows it; Kiln's IconButton; tokens and the motion tokens.
 * Kept from beUI: views that cross-fade inside one panel, focus that follows to the new view, the dialog named by the
 * current view's first heading, the centre unfold, and the bottom placement.
 */
"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ComponentProps, type MouseEvent, type PointerEvent, type ReactNode, type Ref, type RefObject } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useIsPresent } from "motion/react";
import { X } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { tabbables, useModal, useModalState, type ModalTrigger } from "../../../../core/modal.js";
import { useControllableState } from "../../../../core/state.js";
import { guidanceDepth, useGuidanceObserveSize, useGuidanceSize } from "../../../../core/guidance.js";
import { IconButton } from "../actions/icon-button.js";

export type MorphDialogSize = "sm" | "md" | "lg";

export interface MorphDialogApi {
  /** The view on show, e.g. "plans". */
  view: string;
  /** Moves to another view; the panel springs to its height and focus follows. */
  setView: (view: string) => void;
  /** Closes the dialog; focus goes back to whatever opened it. */
  close: () => void;
}

type NativeDialog = Omit<ComponentProps<"dialog">, "open" | "children" | "role" | "className">;

export interface MorphDialogProps extends NativeDialog {
  /** The button that opens it, e.g. `<Button>Upgrade</Button>`. Leave it out and drive `open` yourself. */
  trigger?: ModalTrigger;
  /** The content. Pass a function to get `view`, `setView` and `close`, and return the current view. Start each view with a heading, which names the dialog, and leave room for the close button in its top corner (e.g. `pr-10`). */
  children?: ReactNode | ((api: MorphDialogApi) => ReactNode);
  /** The view on show (controlled), e.g. "confirm". */
  view?: string;
  /** The first view, which each opening starts from (uncontrolled), e.g. "plans". */
  defaultView?: string;
  /** Called with the new view when `setView` moves. */
  onViewChange?: (view: string) => void;
  /** Center sits in the middle of the screen; Bottom rests near the bottom edge, like a sheet. */
  placement?: "center" | "bottom";
  /** Unfold reveals the panel from its centre; Rise lifts it in, like Dialog. Reduced motion fades either way. */
  entrance?: "unfold" | "rise";
  /** Panel width: sm 384 px, md 448 px, lg 640 px, never wider than the screen minus 32 px. */
  size?: MorphDialogSize;
  /** Controlled open state, e.g. to open it from a menu item. */
  open?: boolean;
  /** Open on first render, uncontrolled. */
  defaultOpen?: boolean;
  /** Called with false when Escape, the backdrop, the close button or `close` closes it, and with true when the trigger opens it. */
  onOpenChange?: (open: boolean) => void;
  /** Where focus lands when it opens. Defaults to the first control in the view. */
  initialFocus?: RefObject<HTMLElement | null>;
  /** Escape closes it. */
  dismissOnEscape?: boolean;
  /** A press on the dimmed page around the panel closes it. */
  dismissOnBackdrop?: boolean;
  /** The round close button in the top corner. */
  showClose?: boolean;
  /** Names the close button, e.g. "Close". */
  closeLabel?: string;
  /** The <dialog> element (a full-viewport box). Other props, such as `aria-label` and `data-*`, go on it too. */
  ref?: Ref<HTMLDialogElement>;
  /** Classes for the panel. */
  className?: string;
}

const SIZES: Record<MorphDialogSize, string> = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-160",
};
/** A modal whose content moves between views inside one panel, which springs to each view's height. It can unfold from its centre. */
export function MorphDialog({ trigger, open: openProp, defaultOpen = false, onOpenChange, view: viewProp, defaultView = "main", onViewChange, children, ...rest }: MorphDialogProps) {
  const modal = useModalState({ open: openProp, defaultOpen, onOpenChange, trigger });
  const { setOpen } = modal;
  const close = useCallback(() => setOpen(false), [setOpen]);
  const [view, setView, setOwnView] = useControllableState(viewProp, defaultView, onViewChange);
  // Each opening starts from the first view.
  const [wasOpen, setWasOpen] = useState(modal.open);
  if (wasOpen !== modal.open) {
    setWasOpen(modal.open);
    if (modal.open) setOwnView(defaultView);
  }
  return (
    <>
      {modal.trigger}
      {modal.host.root &&
        createPortal(
          <AnimatePresence>
            {modal.open && (
              <MorphDialogFrame key="dialog" {...rest} id={modal.id} dark={modal.host.dark} view={view} setView={setView} close={close} returnFocus={modal.opener}>
                {children}
              </MorphDialogFrame>
            )}
          </AnimatePresence>,
          modal.host.root,
        )}
    </>
  );
}

interface FrameProps extends Omit<MorphDialogProps, "trigger" | "open" | "defaultOpen" | "onOpenChange" | "id" | "view" | "defaultView" | "onViewChange"> {
  id: string;
  dark: boolean;
  view: string;
  setView: (view: string) => void;
  close: () => void;
  returnFocus: () => HTMLElement | null;
}

function MorphDialogFrame({
  id,
  dark,
  view,
  setView,
  close,
  returnFocus,
  children,
  placement = "center",
  entrance = "unfold",
  size = "sm",
  initialFocus,
  dismissOnEscape = true,
  dismissOnBackdrop = true,
  showClose = true,
  closeLabel = "Close",
  className = "",
  ref,
  onKeyDown,
  "aria-label": ariaLabel,
  ...rest
}: FrameProps) {
  const present = useIsPresent();
  const reduce = useReduceMotion();
  const dialog = useRef<HTMLDialogElement | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const measure = useRef<HTMLDivElement>(null);
  const pressedBackdrop = useRef(false);
  const modal = useModal(dialog, {
    active: present,
    onEscape: () => dismissOnEscape && close(),
    initialFocus: () => initialFocus?.current,
    returnFocus,
  });
  const setDialog = useCallback(
    (node: HTMLDialogElement | null) => {
      dialog.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    },
    [ref],
  );

  // The panel springs to the height of the view on show.
  const height = useGuidanceSize(reduce);
  useGuidanceObserveSize(measure, height.report);

  // Named by the current view's first heading, unless an aria-label is given.
  const [headingId, setHeadingId] = useState<string>();
  useLayoutEffect(() => {
    if (ariaLabel || !panel.current) return;
    const heading = currentView(panel.current, view)?.querySelector<HTMLElement>("h1, h2, h3, h4, h5, h6");
    if (heading && !heading.id) heading.id = `${id}-${view.replace(/[^a-zA-Z0-9_-]/g, "")}-title`;
    setHeadingId(heading?.id);
  });

  // The focused control leaves with the old view, so a view change hands focus to the first control of the new one.
  const shown = useRef(view);
  useEffect(() => {
    const previous = shown.current;
    shown.current = view;
    const node = panel.current;
    if (!node || previous === view) return;
    const active = document.activeElement;
    if (active && active !== document.body && !node.contains(active)) return;
    const next = currentView(node, view);
    (next ? (tabbables(next)[0] ?? node) : node).focus({ preventScroll: true });
  }, [view]);

  // The unfold: a clip that opens from the centre to the panel's own rounded edge, and folds back on close.
  const unfold = entrance === "unfold" && !reduce;
  const folded = { "--morph-dialog-fold": 1 };

  const api: MorphDialogApi = { view, setView, close };
  const content = typeof children === "function" ? children(api) : children;
  const fadeIn = { duration: reduce ? durations.instant : durations.base, ease: easings.out };
  const fadeOut = { duration: reduce ? 0 : durations.fast, ease: easings.out };
  const lift = placement === "bottom" ? 40 : 8;
  const from = unfold ? false : reduce ? { opacity: 0 } : { opacity: 0, y: lift, scale: 0.96 };
  const leave = unfold ? undefined : reduce ? { opacity: 0, transition: fadeOut } : { opacity: 0, y: lift / 2, scale: 0.98, transition: fadeOut };
  const enter = reduce ? fadeIn : { default: springs.glide, opacity: { duration: durations.fast, ease: easings.out } };
  const down = (e: PointerEvent<HTMLDivElement>) => {
    pressedBackdrop.current = e.target === e.currentTarget;
  };
  const click = (e: MouseEvent<HTMLDivElement>) => {
    if (pressedBackdrop.current && e.target === e.currentTarget && dismissOnBackdrop) close();
    pressedBackdrop.current = false;
  };
  const viewMotion = {
    initial: reduce ? { opacity: 0 } : { opacity: 0, y: 8, filter: "blur(4px)" },
    animate: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: reduce ? durations.fast : durations.base, ease: easings.out } },
    exit: reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -8, filter: "blur(4px)", transition: { duration: durations.fast, ease: easings.out } },
  };

  return (
    <dialog
      {...rest}
      ref={setDialog}
      id={id}
      aria-modal="true"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabel ? undefined : headingId}
      tabIndex={-1}
      data-closing={present ? undefined : ""}
      onKeyDown={(e) => {
        onKeyDown?.(e);
        modal.onKeyDown(e);
      }}
      className={`fixed inset-0 m-0 size-full max-h-none max-w-none overflow-visible border-0 bg-transparent p-0 text-ink outline-none backdrop:bg-transparent data-[closing]:pointer-events-none ${dark ? "dark" : ""}`}
    >
      <motion.div
        aria-hidden
        className="absolute inset-0 bg-scrim backdrop-blur-xs"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0, transition: fadeOut }}
        transition={fadeIn}
      />
      <div className={`absolute inset-0 flex justify-center p-4 sm:p-6 ${placement === "bottom" ? "items-end" : "items-center"}`} onPointerDown={down} onClick={click}>
        <motion.div initial={from} animate={{ opacity: 1, y: 0, scale: 1 }} exit={leave} transition={enter} style={guidanceDepth} className={`flex max-h-full w-full flex-col ${SIZES[size]}`}>
          <motion.div
            ref={panel}
            style={{ height: height.height, clipPath: unfold ? "inset(calc(var(--morph-dialog-fold) * 48%) round var(--radius-panel-lg))" : undefined }}
            initial={unfold ? folded : undefined}
            animate={unfold ? { "--morph-dialog-fold": 0, transition: { duration: durations.slow, ease: easings.inOut } } : undefined}
            exit={unfold ? { ...folded, transition: { duration: durations.base, ease: easings.inOut } } : undefined}
            className={`relative flex min-h-0 w-full flex-col overflow-hidden rounded-panel-lg bg-panel text-left text-body leading-5 text-ink ring-1 ring-inset ring-line-faint dark:bg-float ${className}`}
          >
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              <div ref={measure} className="relative p-5 sm:p-6">
                <AnimatePresence mode="popLayout" initial={false}>
                  <MorphDialogView key={view} view={view} motionProps={viewMotion}>
                    {content}
                  </MorphDialogView>
                </AnimatePresence>
              </div>
            </div>
            {/* Last in the DOM, so the first control in the view gets focus when it opens. */}
            {showClose && (
              <motion.div
                className="absolute right-3 top-3 sm:right-4 sm:top-4"
                initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: reduce || !unfold ? 0 : 0.16, duration: durations.base, ease: easings.out }}
              >
                <IconButton aria-label={closeLabel} size="sm" onClick={close}>
                  <X strokeWidth={1.75} />
                </IconButton>
              </motion.div>
            )}
          </motion.div>
        </motion.div>
      </div>
    </dialog>
  );
}

/** The view on show, not the one still fading out under it. */
function currentView(panel: HTMLElement, view: string): HTMLElement | null {
  return Array.from(panel.querySelectorAll<HTMLElement>("[data-view]")).find((element) => element.dataset.view === view && !element.hasAttribute("inert")) ?? null;
}

function MorphDialogView({ view, motionProps, children, ref }: { view: string; motionProps: Record<string, unknown>; children: ReactNode; ref?: Ref<HTMLDivElement> }) {
  const present = useIsPresent();
  // The leaving view stays for its exit; inert keeps focus and assistive technology on the new one. The ref is for
  // AnimatePresence's popLayout, which lifts the leaving view out of the flow so the panel measures only the new one.
  return (
    <motion.div ref={ref} data-view={view} inert={!present || undefined} {...motionProps}>
      {children}
    </motion.div>
  );
}
