/*!
 * Kiln · Porcelain · Alert dialog
 * Original Kiln work, built on Kiln's Dialog.
 */
"use client";

import { useRef, useState, type ComponentProps, type ReactNode, type Ref } from "react";
import { Dialog } from "./dialog.js";
import { Button } from "../actions/button.js";
import type { ModalTrigger } from "../../../../core/modal.js";

export type AlertDialogTone = "neutral" | "danger";

type NativeDialog = Omit<ComponentProps<"dialog">, "open" | "title" | "children" | "role" | "className">;

/** Other props, such as `id`, `data-*` and handlers, go on the <dialog> element, as on Dialog. */
export interface AlertDialogProps extends NativeDialog {
  /** The button that opens it, e.g. `<Button variant="destructive">Delete collection</Button>`. Leave it out and drive `open` yourself. */
  trigger?: ModalTrigger;
  /** The question, which also names the dialog, e.g. "Delete this project?". */
  title: ReactNode;
  /** What happens if they go ahead, e.g. "Its 12 deploys and 3 domains are removed. This can't be undone." */
  description?: ReactNode;
  /** Extra detail between the text and the buttons, e.g. a list of what gets removed. */
  children?: ReactNode;
  /** The confirm button's label, e.g. "Delete project". Name the action; avoid "OK". */
  confirmLabel?: string;
  /** The cancel button's label, e.g. "Keep project". */
  cancelLabel?: string;
  /** Danger turns the confirm button red, for actions that delete or can't be undone. */
  tone?: AlertDialogTone;
  /** Runs on confirm. Return a promise to show a spinner on the button until it settles: it closes when the promise
   *  resolves and stays open when it rejects, so you can say what went wrong. */
  onConfirm?: () => void | Promise<unknown>;
  /** Runs when they back out: the cancel button or Escape. */
  onCancel?: () => void;
  /** Controlled open state. */
  open?: boolean;
  /** Open on first render, uncontrolled. */
  defaultOpen?: boolean;
  /** Called with false when it closes (confirmed or cancelled), and with true when the trigger opens it. */
  onOpenChange?: (open: boolean) => void;
  /** The <dialog> element (a full-viewport box). */
  ref?: Ref<HTMLDialogElement>;
  /** Classes for the panel. */
  className?: string;
}

export function AlertDialog({
  trigger,
  title,
  description,
  children,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "neutral",
  onConfirm,
  onCancel,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  className = "",
  ...rest
}: AlertDialogProps) {
  const [inner, setInner] = useState(defaultOpen);
  const open = openProp ?? inner;
  const [pending, setPending] = useState(false);
  const cancelRef = useRef<HTMLButtonElement>(null);

  const setOpen = (next: boolean) => {
    if (openProp === undefined) setInner(next);
    onOpenChange?.(next);
  };
  const cancel = () => {
    if (pending) return;
    onCancel?.();
    setOpen(false);
  };
  const confirm = async () => {
    const result = onConfirm?.();
    if (!result || typeof (result as Promise<unknown>).then !== "function") {
      setOpen(false);
      return;
    }
    setPending(true);
    try {
      await result;
      setOpen(false);
    } catch {
      // Stays open: the caller shows what went wrong.
    } finally {
      setPending(false);
    }
  };

  return (
    <Dialog
      {...rest}
      trigger={trigger}
      open={open}
      onOpenChange={(next) => (next ? setOpen(true) : cancel())}
      role="alertdialog"
      size="sm"
      title={title}
      description={description}
      // The least destructive action takes focus, so a stray Enter backs out instead of deleting.
      initialFocus={cancelRef}
      dismissOnBackdrop={false}
      dismissOnEscape={!pending}
      showClose={false}
      aria-busy={pending || undefined}
      className={className}
      footer={
        <>
          <Button ref={cancelRef} variant="secondary" disabled={pending} onClick={cancel}>
            {cancelLabel}
          </Button>
          <Button variant={tone === "danger" ? "destructive" : "primary"} loading={pending} onClick={confirm}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      {children}
    </Dialog>
  );
}
