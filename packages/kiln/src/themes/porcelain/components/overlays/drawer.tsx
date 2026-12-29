/*!
 * Kiln · Porcelain · Drawer
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/drawer/drawer.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: a native <dialog> opened with showModal() instead of Radix (src/core/modal.ts), token utilities
 * instead of CSS modules, Kiln's API (a trigger or a controlled `open`, sizes, a footer, a render-prop `close`), Escape
 * and backdrop dismissal that can each be turned off, the shared motion tokens, and a strip of panel past the edge so
 * the spring never shows a gap there.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useCallback, useRef, useState, type ComponentProps, type MouseEvent, type PointerEvent as ReactPointerEvent, type ReactNode, type Ref, type RefObject } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, animate, motion, useIsPresent, useMotionValue, type PanInfo } from "motion/react";
import { X } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { useCloseRequest, useModal, useModalState, useScrollEdges, type ModalTrigger } from "../../../../core/modal.js";
import { IconButton } from "../actions/icon-button.js";

/** The bottom edge belongs to BottomSheet, which has the handle, the detents and the drag a sheet needs. */
export type DrawerSide = "right" | "left" | "top";
export type DrawerSize = "sm" | "md" | "lg";

/** The words Drawer writes itself. */
export interface DrawerLabels {
  /** Names the close button. */
  close: string;
}

const LABELS: DrawerLabels = { close: "Close" };

export interface DrawerApi {
  /** Closes the drawer; focus goes back to whatever opened it. */
  close: () => void;
}

type NativeDialog = Omit<ComponentProps<"dialog">, "open" | "title" | "children" | "role" | "className">;

export interface DrawerProps extends NativeDialog {
  /** The button that opens it, e.g. `<Button>Filters</Button>`. Leave it out and drive `open` yourself. */
  trigger?: ModalTrigger;
  /** The heading, which also names the drawer, e.g. "Order #1042". */
  title: ReactNode;
  /** A sentence under the title that screen readers announce with it, e.g. "Placed today at 9:41". */
  description?: ReactNode;
  /** The body. It scrolls on its own while the header and footer stay put. Pass a function to get `close`. */
  children?: ReactNode | ((api: DrawerApi) => ReactNode);
  /** Actions along the bottom, e.g. Cancel and Apply buttons. Pass a function to get `close`. */
  footer?: ReactNode | ((api: DrawerApi) => ReactNode);
  /** The edge it slides in from. For the bottom edge, use BottomSheet. */
  side?: DrawerSide;
  /** From the left or right: 360, 480 or 640 px wide. From the top: up to 40%, 60% or 90% of the screen tall. */
  size?: DrawerSize;
  /** Controlled open state. */
  open?: boolean;
  /** Open on first render, uncontrolled. */
  defaultOpen?: boolean;
  /** Called with false when Escape, the backdrop, a drag, the close button or `close` closes it, and with true when the trigger opens it. */
  onOpenChange?: (open: boolean) => void;
  /** Where focus lands when it opens. Defaults to the first control in the body, then the footer. */
  initialFocus?: RefObject<HTMLElement | null>;
  /** Escape closes it. */
  dismissOnEscape?: boolean;
  /** A press on the dimmed page beside it closes it. */
  dismissOnBackdrop?: boolean;
  /** Dragging the header toward the edge closes it (off with reduced motion). */
  dismissOnDrag?: boolean;
  /** The round close button in the header. */
  showClose?: boolean;
  /** The words it writes itself, e.g. { close: "Fermer" }. */
  labels?: Partial<DrawerLabels>;
  /** The <dialog> element (a full-viewport box). Other props, such as `aria-*` and `data-*`, go on it too. */
  ref?: Ref<HTMLDialogElement>;
  /** Classes for the panel. */
  className?: string;
}

// Each side: where the panel sits, its rounded inner corners, and a strip of panel past the edge (after:) so a spring
// or a rubber-band drag never shows the page between the panel and the edge.
const SIDES: Record<DrawerSide, string> = {
  right: "inset-y-0 right-0 h-full rounded-l-panel-lg after:left-full after:inset-y-0 after:w-12",
  left: "inset-y-0 left-0 h-full rounded-r-panel-lg after:right-full after:inset-y-0 after:w-12",
  top: "inset-x-0 top-0 w-full rounded-b-panel-lg after:bottom-full after:inset-x-0 after:h-12",
};
const WIDTHS: Record<DrawerSize, string> = { sm: "w-90", md: "w-120", lg: "w-160" };
// In cqh, the height of the <dialog>: the viewport, or the layer container it opened in.
const HEIGHTS: Record<DrawerSize, string> = { sm: "max-h-[40cqh]", md: "max-h-[60cqh]", lg: "max-h-[90cqh]" };

export function Drawer({
  trigger,
  title,
  description,
  children,
  footer,
  side = "right",
  size = "md",
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  initialFocus,
  dismissOnEscape = true,
  dismissOnBackdrop = true,
  dismissOnDrag = true,
  showClose = true,
  labels,
  className = "",
  ...rest
}: DrawerProps) {
  const modal = useModalState({ open: openProp, defaultOpen, onOpenChange, trigger });
  const { setOpen } = modal;
  const close = useCallback(() => setOpen(false), [setOpen]);
  return (
    <>
      {modal.trigger}
      {modal.host.root &&
        createPortal(
          <AnimatePresence>
            {modal.open && (
              <DrawerFrame
                key="drawer"
                {...rest}
                id={modal.id}
                dark={modal.host.dark}
                title={title}
                description={description}
                footer={footer}
                side={side}
                size={size}
                initialFocus={initialFocus}
                dismissOnEscape={dismissOnEscape}
                dismissOnBackdrop={dismissOnBackdrop}
                dismissOnDrag={dismissOnDrag}
                showClose={showClose}
                closeLabel={labels?.close ?? LABELS.close}
                className={className}
                close={close}
                returnFocus={modal.opener}
              >
                {children}
              </DrawerFrame>
            )}
          </AnimatePresence>,
          modal.host.root,
        )}
    </>
  );
}

interface FrameProps extends Omit<DrawerProps, "trigger" | "open" | "defaultOpen" | "onOpenChange" | "id"> {
  id: string;
  dark: boolean;
  side: DrawerSide;
  size: DrawerSize;
  closeLabel: string;
  close: () => void;
  returnFocus: () => HTMLElement | null;
}

function DrawerFrame({
  id,
  dark,
  title,
  description,
  children,
  footer,
  side,
  size,
  initialFocus,
  dismissOnEscape,
  dismissOnBackdrop,
  dismissOnDrag,
  showClose,
  closeLabel,
  className,
  close,
  returnFocus,
  ref,
  onKeyDown,
  ...rest
}: FrameProps) {
  const dialogSkin = useSkin("dialog", "panel");
  const present = useIsPresent();
  const reduce = useReduceMotion();
  const dialog = useRef<HTMLDialogElement | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const pressedBackdrop = useRef(false);
  // A drag that dismisses hands its velocity to the exit spring; every other close uses the shorter tween.
  const [flung, setFlung] = useState(false);
  const modal = useModal(dialog, {
    active: present,
    onEscape: () => dismissOnEscape && close(),
    initialFocus: () => initialFocus?.current,
    returnFocus,
  });
  useScrollEdges(body, panel);
  const setDialog = useCallback(
    (node: HTMLDialogElement | null) => {
      dialog.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    },
    [ref],
  );

  const axis = side === "left" || side === "right" ? "x" : "y";
  const sign = side === "right" ? 1 : -1;
  const offscreen = `${sign * 100}%`;
  /** A position along the drawer's axis, as a Motion target. */
  const at = (v: number | string) => (axis === "x" ? { x: v } : { y: v });
  const offset = useMotionValue<number | string>(offscreen);
  const pan = useRef<number | null>(null);
  const draggable = !reduce && dismissOnDrag !== false;
  const panelSize = () => (axis === "x" ? panel.current?.offsetWidth : panel.current?.offsetHeight) || 480;
  // A parent that keeps `open` true after a fling gets the panel back where it was.
  const asked = useCloseRequest(present, () => {
    setFlung(false);
    animate(offset, 0, springs.snap);
  });

  // The header is the grab handle. It follows the pointer toward the edge and rubber-bands the other way.
  const panStart = (e: PointerEvent) => {
    const target = e.target instanceof Element ? e.target : null;
    if (!draggable || target?.closest("button, a, input, select, textarea, [role='button']")) return;
    // The entrance animates in percent of the panel, so a grab mid-flight converts it to pixels.
    const value = offset.get();
    pan.current = typeof value === "number" ? value : (parseFloat(value) / 100) * panelSize();
    offset.stop();
  };
  const panMove = (_: PointerEvent, info: PanInfo) => {
    if (pan.current === null) return;
    const toward = (pan.current + info.offset[axis]) * sign;
    offset.set(sign * (toward >= 0 ? toward : -Math.sqrt(-toward)));
  };
  // Past a third of the panel, or on a quick flick toward the edge, it closes and keeps its velocity; else it springs back.
  const panEnd = (_: PointerEvent, info: PanInfo) => {
    if (pan.current === null) return;
    pan.current = null;
    const toward = Number(offset.get()) * sign;
    if (toward > panelSize() / 3 || (toward > 0 && info.velocity[axis] * sign > 500)) {
      setFlung(true);
      close();
      asked();
    } else animate(offset, 0, springs.snap);
  };

  const fadeIn = { duration: reduce ? durations.instant : durations.base, ease: easings.out };
  const fadeOut = { duration: reduce ? 0 : durations.fast, ease: easings.out };
  // A click or Escape returns the panel quickly; a flick keeps its velocity in a spring.
  const leave = flung ? springs.glide : { duration: durations.base, ease: easings.out };
  const down = (e: ReactPointerEvent<HTMLDivElement>) => {
    pressedBackdrop.current = e.target === e.currentTarget;
  };
  const click = (e: MouseEvent<HTMLDivElement>) => {
    if (pressedBackdrop.current && e.target === e.currentTarget && dismissOnBackdrop) close();
    pressedBackdrop.current = false;
  };
  const api: DrawerApi = { close };
  const hasBody = children !== undefined && children !== null && children !== false;
  const across = axis === "x" ? `${WIDTHS[size]} max-w-[calc(100%-0.75rem)]` : HEIGHTS[size];

  return (
    <dialog
      {...rest}
      ref={setDialog}
      id={id}
      aria-modal="true"
      aria-labelledby={`${id}-title`}
      aria-describedby={description ? `${id}-desc` : undefined}
      tabIndex={-1}
      data-closing={present ? undefined : ""}
      onKeyDown={(e) => {
        onKeyDown?.(e);
        modal.onKeyDown(e);
      }}
      className={`fixed inset-0 m-0 size-full max-h-none max-w-none overflow-visible [container-type:size] border-0 bg-transparent p-0 text-ink outline-none backdrop:bg-transparent data-[closing]:pointer-events-none ${dark ? "dark" : ""}`}
    >
      <motion.div
        aria-hidden
        className="absolute inset-0 bg-scrim backdrop-blur-xs"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0, transition: fadeOut }}
        transition={fadeIn}
      />
      {/* Clipped, not hidden: a hidden overflow can be scrolled, and focus moving in scrolled the panel off its edge. */}
      <div className="absolute inset-0 overflow-clip" onPointerDown={down} onClick={click}>
        <motion.div
          {...dialogSkin?.host}
          onUpdate={dialogSkin?.moved && (() => panel.current && dialogSkin.moved?.(panel.current))}
          ref={panel}
          data-side={side}
          style={reduce ? undefined : axis === "x" ? { x: offset } : { y: offset }}
          initial={reduce ? { opacity: 0 } : at(offscreen)}
          animate={reduce ? { opacity: 1 } : at(0)}
          exit={reduce ? { opacity: 0, transition: fadeOut } : { ...at(offscreen), transition: leave }}
          transition={reduce ? fadeIn : springs.glide}
          className={`group/panel absolute flex flex-col bg-panel text-start text-body leading-5 text-ink shadow-floating after:absolute after:bg-panel dark:bg-float dark:after:bg-float ${SIDES[side]} ${across} ${className}`}
        >
          {dialogSkin?.layer}
          <motion.header
            onPanStart={panStart}
            onPan={panMove}
            onPanEnd={panEnd}
            className={`shrink-0 border-b border-transparent px-5 pt-5 transition-colors duration-150 group-data-[scrolled]/panel:border-line-soft sm:px-6 sm:pt-6 ${hasBody ? "pb-4" : "pb-2"} ${showClose ? "pe-14 sm:pe-16" : ""} ${draggable ? "touch-none select-none" : ""} ${draggable && axis === "y" ? "cursor-grab active:cursor-grabbing" : ""}`}
          >
            <h2 id={`${id}-title`} className="text-title-sm font-semibold leading-6 tracking-[-0.01em] text-ink">
              {title}
            </h2>
            {description && (
              <p id={`${id}-desc`} className="mt-1 text-body leading-5 text-ink-muted">
                {description}
              </p>
            )}
          </motion.header>
          {hasBody && (
            <div ref={body} className={`min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 sm:px-6 ${footer ? "pb-1" : "pb-5 sm:pb-6"}`}>
              <div>{typeof children === "function" ? children(api) : children}</div>
            </div>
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
