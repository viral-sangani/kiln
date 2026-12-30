/*!
 * Kiln · Porcelain · Dialog
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/dialog/dialog.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: a native <dialog> opened with showModal() instead of Radix (src/core/modal.ts), token utilities
 * instead of CSS modules, Kiln's API (a trigger or a controlled `open`, sizes, a footer, a render-prop `close`), a body
 * that scrolls under a fixed header and footer, Escape and backdrop dismissal that can each be turned off, and the
 * shared motion tokens. A press that starts inside the panel and ends on the backdrop no longer closes it.
 * Views and the "unfold" entrance are from beUI (https://github.com/starc007/ui-components),
 * components/motion/morphing-modal.tsx and center-morph-modal.tsx @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * MIT License. Kept from beUI: views that cross-fade inside one panel that springs to each one's height, focus that
 * follows to the new view, and the unfold from the centre.
 */
"use client";

import { useCallback, useEffect, useRef, useState, type ComponentProps, type MouseEvent, type PointerEvent, type ReactNode, type Ref, type RefObject } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useIsPresent, type TargetAndTransition } from "motion/react";
import { X } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { tabbables, useModal, useModalState, useScrollEdges, type ModalTrigger } from "../../../../core/modal.js";
import { useMergedRefs } from "../../../../core/refs.js";
import { useControllableState } from "../../../../core/state.js";
import { useGuidanceObserveSize, useGuidanceSize } from "../../../../core/guidance.js";
import { useSkin } from "../../../../core/skin.js";
import { IconButton } from "../actions/icon-button.js";

export type DialogSize = "sm" | "md" | "lg";

/** The words Dialog writes itself. */
export interface DialogLabels {
  /** Names the close button. */
  close: string;
}

const LABELS: DialogLabels = { close: "Close" };
/** How it opens: "rise" lifts and scales the panel in; "unfold" reveals it from its centre. */
export type DialogEntrance = "rise" | "unfold";

export interface DialogApi {
  /** Closes the dialog; focus goes back to whatever opened it. */
  close: () => void;
  /** The view on show, e.g. "plans". */
  view: string;
  /** Moves to another view: the body cross-fades, the panel springs to its height, and focus follows. */
  setView: (view: string) => void;
}

type NativeDialog = Omit<ComponentProps<"dialog">, "open" | "title" | "children" | "role" | "className">;

export interface DialogProps extends NativeDialog {
  /** The button that opens it, e.g. `<Button>Edit profile</Button>`. Leave it out and drive `open` yourself. */
  trigger?: ModalTrigger;
  /** The heading, which also names the dialog, e.g. "Edit profile". Pass a function to title each view. */
  title: ReactNode | ((api: DialogApi) => ReactNode);
  /** A sentence under the title that screen readers announce with it, e.g. "Changes show on your public page." */
  description?: ReactNode;
  /** The body. It scrolls when it is taller than the screen while the header and footer stay put. Pass a function to
   *  get `close`, or `view` and `setView` for a flow of several steps in one dialog. */
  children?: ReactNode | ((api: DialogApi) => ReactNode);
  /** Actions along the bottom, at the end (stacked on phones), e.g. Cancel and Save buttons. Pass a function to get `close` or the view. */
  footer?: ReactNode | ((api: DialogApi) => ReactNode);
  /** The view on show (controlled), e.g. "confirm". */
  view?: string;
  /** The first view, which each opening starts from (uncontrolled), e.g. "plans". */
  defaultView?: string;
  /** Called with the new view when `setView` moves. */
  onViewChange?: (view: string) => void;
  /** How it opens: "rise" lifts the panel in; "unfold" reveals it from its centre. Reduced motion fades either way. */
  entrance?: DialogEntrance;
  /** Panel width: sm 384 px, md 448 px, lg 640 px, never wider than the screen minus 32 px. */
  size?: DialogSize;
  /** Controlled open state, e.g. to open it from a menu item. */
  open?: boolean;
  /** Open on first render, uncontrolled. */
  defaultOpen?: boolean;
  /** Called with false when Escape, the backdrop, the close button or `close` closes it, and with true when the trigger opens it. */
  onOpenChange?: (open: boolean) => void;
  /** Where focus lands when it opens, e.g. the first field. Defaults to the first control in the body, then the footer. */
  initialFocus?: RefObject<HTMLElement | null>;
  /** Escape closes it. Turn it off while a step must not be lost by accident. */
  dismissOnEscape?: boolean;
  /** A press on the dimmed page around the panel closes it. */
  dismissOnBackdrop?: boolean;
  /** The round close button in the top corner. */
  showClose?: boolean;
  /** The words it writes itself, e.g. { close: "Fermer" }. */
  labels?: Partial<DialogLabels>;
  /** "alertdialog" for a confirmation that interrupts the task; Alert dialog sets it for you. */
  role?: "dialog" | "alertdialog";
  /** The <dialog> element (a full-viewport box). Other props, such as `aria-*` and `data-*`, go on it too. */
  ref?: Ref<HTMLDialogElement>;
  /** Classes for the panel. */
  className?: string;
}

/** The unfold's progress, 1 folded to 0 open, and how far past the panel the clip reaches once open, so the shadow shows. */
const FOLD = "--dialog-fold";
const OUTSET = 80;

const SIZES: Record<DialogSize, string> = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-160",
};

export function Dialog({
  trigger,
  title,
  description,
  children,
  footer,
  size = "md",
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  view: viewProp,
  defaultView = "main",
  onViewChange,
  entrance = "rise",
  initialFocus,
  dismissOnEscape = true,
  dismissOnBackdrop = true,
  showClose = true,
  labels,
  role = "dialog",
  className = "",
  ...rest
}: DialogProps) {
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
              <DialogFrame
                key="dialog"
                {...rest}
                id={modal.id}
                dark={modal.host.dark}
                title={title}
                description={description}
                footer={footer}
                size={size}
                view={view}
                setView={setView}
                entrance={entrance}
                initialFocus={initialFocus}
                dismissOnEscape={dismissOnEscape}
                dismissOnBackdrop={dismissOnBackdrop}
                showClose={showClose}
                closeLabel={labels?.close ?? LABELS.close}
                role={role}
                className={className}
                close={close}
                returnFocus={modal.opener}
              >
                {children}
              </DialogFrame>
            )}
          </AnimatePresence>,
          modal.host.root,
        )}
    </>
  );
}

interface FrameProps extends Omit<DialogProps, "trigger" | "open" | "defaultOpen" | "onOpenChange" | "id" | "view" | "defaultView" | "onViewChange"> {
  id: string;
  view: string;
  setView: (view: string) => void;
  dark: boolean;
  size: DialogSize;
  closeLabel: string;
  close: () => void;
  returnFocus: () => HTMLElement | null;
}

function DialogFrame({
  id,
  dark,
  title,
  description,
  children,
  footer,
  size,
  view,
  setView,
  entrance,
  initialFocus,
  dismissOnEscape,
  dismissOnBackdrop,
  showClose,
  closeLabel,
  role,
  className,
  close,
  returnFocus,
  ref,
  onKeyDown,
  ...rest
}: FrameProps) {
  const present = useIsPresent();
  const reduce = useReduceMotion();
  const dialog = useRef<HTMLDialogElement | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const measure = useRef<HTMLDivElement>(null);
  const pressedBackdrop = useRef(false);
  const modal = useModal(dialog, {
    active: present,
    onEscape: () => dismissOnEscape && close(),
    initialFocus: () => initialFocus?.current,
    returnFocus,
  });
  useScrollEdges(body, panel);
  const setDialog = useMergedRefs(dialog, ref);

  // Once it has moved between views, the body springs to the height of the view on show.
  const height = useGuidanceSize(reduce);
  useGuidanceObserveSize(measure, height.report);
  const [moved, setMoved] = useState(false);
  // The focused control leaves with the old view, so a view change hands focus to the first control of the new one.
  const shown = useRef(view);
  useEffect(() => {
    const previous = shown.current;
    shown.current = view;
    const node = body.current;
    if (!node || previous === view) return;
    setMoved(true);
    const active = document.activeElement;
    if (active && active !== document.body && !panel.current?.contains(active)) return;
    const next = Array.from(node.querySelectorAll<HTMLElement>("[data-view]")).find((el) => el.dataset.view === view && !el.inert);
    (next ? (tabbables(next)[0] ?? panel.current) : panel.current)?.focus({ preventScroll: true });
  }, [view]);

  const api: DialogApi = { close, view, setView };
  const fadeIn = { duration: reduce ? durations.instant : durations.base, ease: easings.out };
  const fadeOut = { duration: reduce ? 0 : durations.fast, ease: easings.out };
  // Arc's entrance: the panel rises 8 px and scales up on a spring while it fades in; it leaves shorter and quieter.
  // beUI's unfold: a clip opens from the centre to the panel's own rounded edge, and past it so the shadow shows.
  const unfold = entrance === "unfold" && !reduce;
  const from: TargetAndTransition = reduce ? { opacity: 0 } : unfold ? { [FOLD]: 1 } : { opacity: 0, y: 8, scale: 0.96 };
  const shownState: TargetAndTransition = unfold ? { [FOLD]: 0 } : { opacity: 1, y: 0, scale: 1 };
  const leave: TargetAndTransition = reduce
    ? { opacity: 0, transition: fadeOut }
    : unfold
      ? { [FOLD]: 1, transition: { duration: durations.base, ease: easings.inOut } }
      : { opacity: 0, y: 4, scale: 0.98, transition: fadeOut };
  const enter = reduce ? fadeIn : unfold ? { duration: durations.slow, ease: easings.inOut } : { default: springs.glide, opacity: { duration: durations.fast, ease: easings.out } };
  // No blur, as beUI has: a filter left on the view would make it the box that fixed layers inside are placed in.
  const viewMotion = {
    initial: reduce ? { opacity: 0 } : { opacity: 0, y: 8 },
    animate: { opacity: 1, y: 0, transition: { duration: reduce ? durations.fast : durations.base, ease: easings.out } },
    exit: reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -8, transition: { duration: durations.fast, ease: easings.out } },
  };
  // A press that starts on the panel and ends on the backdrop (selecting text, say) must not close it.
  const down = (e: PointerEvent<HTMLDivElement>) => {
    pressedBackdrop.current = e.target === e.currentTarget;
  };
  const click = (e: MouseEvent<HTMLDivElement>) => {
    if (pressedBackdrop.current && e.target === e.currentTarget && dismissOnBackdrop) close();
    pressedBackdrop.current = false;
  };
  const hasBody = children !== undefined && children !== null && children !== false;
  // A theme that draws its material (Liquid Glass) puts it in the panel, and follows the panel's entrance and exit.
  const skin = useSkin("dialog", "panel");
  const skinMoved = skin?.moved;

  return (
    <dialog
      {...rest}
      ref={setDialog}
      id={id}
      role={role === "alertdialog" ? "alertdialog" : undefined}
      aria-modal="true"
      aria-labelledby={`${id}-title`}
      aria-describedby={description ? `${id}-desc` : undefined}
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
      <div className="absolute inset-0 flex items-center justify-center p-4 sm:p-6" onPointerDown={down} onClick={click}>
        <motion.div
          {...skin?.host}
          ref={panel}
          initial={from}
          animate={shownState}
          exit={leave}
          transition={enter}
          onAnimationStart={skinMoved && (() => panel.current && skinMoved(panel.current))}
          style={unfold ? { clipPath: `inset(calc(var(${FOLD}) * 48% - (1 - var(${FOLD})) * ${OUTSET}px) round var(--radius-panel-lg))` } : undefined}
          className={`group/panel relative flex max-h-full w-full flex-col overflow-hidden rounded-panel-lg bg-panel text-start text-body leading-5 text-ink shadow-floating dark:bg-float ${SIZES[size]} ${className}`}
        >
          {skin?.layer}
          <header
            className={`shrink-0 border-b border-transparent px-5 pt-5 transition-colors duration-150 group-data-[scrolled]/panel:border-line-soft sm:px-6 sm:pt-6 ${hasBody ? "pb-4" : "pb-2"} ${showClose ? "pe-14 sm:pe-16" : ""}`}
          >
            <h2 id={`${id}-title`} className="text-title-sm font-semibold leading-6 tracking-[-0.01em] text-ink">
              {typeof title === "function" ? title(api) : title}
            </h2>
            {description && (
              <p id={`${id}-desc`} className="mt-1 text-body leading-5 text-ink-muted">
                {description}
              </p>
            )}
          </header>
          {hasBody && (
            <motion.div
              ref={body}
              style={moved ? { height: height.height } : undefined}
              className="min-h-0 flex-[0_1_auto] overflow-y-auto overscroll-contain px-5 sm:px-6"
            >
              {/* The animated height must include the space below the last control. */}
              <div ref={measure} className={`relative ${footer ? "pb-1" : "pb-5 sm:pb-6"}`}>
                <AnimatePresence mode="popLayout" initial={false}>
                  <DialogView key={view} view={view} motionProps={viewMotion}>
                    {typeof children === "function" ? children(api) : children}
                  </DialogView>
                </AnimatePresence>
              </div>
            </motion.div>
          )}
          {footer && (
            <footer className="flex shrink-0 flex-col-reverse gap-2 border-t border-transparent px-5 pb-5 pt-4 transition-colors duration-150 group-data-[more]/panel:border-line-soft sm:flex-row sm:items-center sm:justify-end sm:px-6 sm:pb-6">
              {typeof footer === "function" ? footer(api) : footer}
            </footer>
          )}
          {/* Last in the DOM, so the first field or action gets focus when it opens. */}
          {showClose && (
            <IconButton aria-label={closeLabel} size="sm" onClick={close} className="absolute end-3 top-3 sm:end-4 sm:top-4">
              <X strokeWidth={1.75} />
            </IconButton>
          )}
        </motion.div>
      </div>
    </dialog>
  );
}

/** One view of the body. The leaving one stays for its exit; inert keeps focus and assistive technology on the new
 *  one. The ref is for AnimatePresence's popLayout, which lifts the leaving view out of the flow so the body measures
 *  only the new one. */
function DialogView({ view, motionProps, children, ref }: { view: string; motionProps: Record<string, unknown>; children: ReactNode; ref?: Ref<HTMLDivElement> }) {
  const present = useIsPresent();
  return (
    <motion.div ref={ref} data-view={view} inert={!present || undefined} {...motionProps}>
      {children}
    </motion.div>
  );
}
