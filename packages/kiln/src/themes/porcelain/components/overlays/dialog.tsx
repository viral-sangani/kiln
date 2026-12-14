/*!
 * Kiln · Porcelain · Dialog
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/dialog/dialog.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: a native <dialog> opened with showModal() instead of Radix (src/core/modal.ts), token utilities
 * instead of CSS modules, Kiln's API (a trigger or a controlled `open`, sizes, a footer, a render-prop `close`), a body
 * that scrolls under a fixed header and footer, Escape and backdrop dismissal that can each be turned off, and the
 * shared motion tokens. A press that starts inside the panel and ends on the backdrop no longer closes it.
 */
"use client";

import { useCallback, useRef, type ComponentProps, type MouseEvent, type PointerEvent, type ReactNode, type Ref, type RefObject } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useIsPresent } from "motion/react";
import { X } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { useModal, useModalState, useScrollEdges, type ModalTrigger } from "../../../../core/modal.js";
import { useSkin } from "../../../../core/skin.js";
import { IconButton } from "../actions/icon-button.js";

export type DialogSize = "sm" | "md" | "lg";

export interface DialogApi {
  /** Closes the dialog; focus goes back to whatever opened it. */
  close: () => void;
}

type NativeDialog = Omit<ComponentProps<"dialog">, "open" | "title" | "children" | "role" | "className">;

export interface DialogProps extends NativeDialog {
  /** The button that opens it, e.g. `<Button>Edit profile</Button>`. Leave it out and drive `open` yourself. */
  trigger?: ModalTrigger;
  /** The heading, which also names the dialog, e.g. "Edit profile". */
  title: ReactNode;
  /** A sentence under the title that screen readers announce with it, e.g. "Changes show on your public page." */
  description?: ReactNode;
  /** The body. It scrolls when it is taller than the screen while the header and footer stay put. Pass a function to get `close`. */
  children?: ReactNode | ((api: DialogApi) => ReactNode);
  /** Actions along the bottom, right-aligned (stacked on phones), e.g. Cancel and Save buttons. Pass a function to get `close`. */
  footer?: ReactNode | ((api: DialogApi) => ReactNode);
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
  /** Names the close button, e.g. "Close" or a translation. */
  closeLabel?: string;
  /** "alertdialog" for a confirmation that interrupts the task; Alert dialog sets it for you. */
  role?: "dialog" | "alertdialog";
  /** The <dialog> element (a full-viewport box). Other props, such as `aria-*` and `data-*`, go on it too. */
  ref?: Ref<HTMLDialogElement>;
  /** Classes for the panel. */
  className?: string;
}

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
  initialFocus,
  dismissOnEscape = true,
  dismissOnBackdrop = true,
  showClose = true,
  closeLabel = "Close",
  role = "dialog",
  className = "",
  ...rest
}: DialogProps) {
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
              <DialogFrame
                key="dialog"
                {...rest}
                id={modal.id}
                dark={modal.host.dark}
                title={title}
                description={description}
                footer={footer}
                size={size}
                initialFocus={initialFocus}
                dismissOnEscape={dismissOnEscape}
                dismissOnBackdrop={dismissOnBackdrop}
                showClose={showClose}
                closeLabel={closeLabel}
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

interface FrameProps extends Omit<DialogProps, "trigger" | "open" | "defaultOpen" | "onOpenChange" | "id"> {
  id: string;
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
  const pressedBackdrop = useRef(false);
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

  const api: DialogApi = { close };
  const fadeIn = { duration: reduce ? durations.instant : durations.base, ease: easings.out };
  const fadeOut = { duration: reduce ? 0 : durations.fast, ease: easings.out };
  // Arc's entrance: the panel rises 8 px and scales up on a spring while it fades in; it leaves shorter and quieter.
  const from = reduce ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.96 };
  const leave = reduce ? { opacity: 0, transition: fadeOut } : { opacity: 0, y: 4, scale: 0.98, transition: fadeOut };
  const enter = reduce ? fadeIn : { default: springs.glide, opacity: { duration: durations.fast, ease: easings.out } };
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
  const moved = skin?.moved;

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
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={leave}
          transition={enter}
          onAnimationStart={moved && (() => panel.current && moved(panel.current))}
          className={`group/panel relative flex max-h-full w-full flex-col overflow-hidden rounded-panel-lg bg-panel text-left text-body leading-5 text-ink shadow-floating dark:bg-float ${SIZES[size]} ${className}`}
        >
          {skin?.layer}
          <header
            className={`shrink-0 border-b border-transparent px-5 pt-5 transition-colors duration-150 group-data-[scrolled]/panel:border-line-soft sm:px-6 sm:pt-6 ${hasBody ? "pb-4" : "pb-2"} ${showClose ? "pr-14 sm:pr-16" : ""}`}
          >
            <h2 id={`${id}-title`} className="text-title-sm font-semibold leading-6 tracking-[-0.01em] text-ink">
              {title}
            </h2>
            {description && (
              <p id={`${id}-desc`} className="mt-1 text-body leading-5 text-ink-muted">
                {description}
              </p>
            )}
          </header>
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
            <IconButton aria-label={closeLabel} size="sm" onClick={close} className="absolute right-3 top-3 sm:right-4 sm:top-4">
              <X strokeWidth={1.75} />
            </IconButton>
          )}
        </motion.div>
      </div>
    </dialog>
  );
}
