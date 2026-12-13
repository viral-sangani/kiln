/* Kiln's stand-in for @radix-ui/react-dialog: the parts Arc uses. See core.tsx. */
import { createContext, useContext, useRef, type HTMLAttributes, type ButtonHTMLAttributes, type ReactNode, type Ref } from "react";
import { compose, composeRefs, Portal as BasePortal, Primitive, useControllable, useDismiss, useFocusScope, useId, usePresence, type AutoFocusProps, type DismissProps } from "./core";

interface Ctx {
  open: boolean;
  setOpen: (open: boolean) => void;
  modal: boolean;
  contentId: string;
  titleId: string;
  descriptionId: string;
  trigger: { current: HTMLElement | null };
}
const DialogContext = createContext<Ctx | null>(null);
const useDialog = () => {
  const ctx = useContext(DialogContext);
  if (!ctx) throw new Error("Dialog parts must be inside Dialog.Root");
  return ctx;
};

export interface DialogProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  modal?: boolean;
  children?: ReactNode;
}

export function Root({ open: openProp, defaultOpen = false, onOpenChange, modal = true, children }: DialogProps) {
  const [open, setOpen] = useControllable(openProp, defaultOpen, onOpenChange);
  const trigger = useRef<HTMLElement | null>(null);
  const contentId = useId("dialog");
  return (
    <DialogContext.Provider value={{ open, setOpen, modal, contentId, titleId: `${contentId}-title`, descriptionId: `${contentId}-description`, trigger }}>
      {children}
    </DialogContext.Provider>
  );
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { asChild?: boolean; ref?: Ref<HTMLButtonElement> };

export function Trigger({ ref, onClick, ...props }: ButtonProps) {
  const ctx = useDialog();
  return (
    <Primitive
      as="button"
      type="button"
      aria-haspopup="dialog"
      aria-expanded={ctx.open}
      aria-controls={ctx.open ? ctx.contentId : undefined}
      data-state={ctx.open ? "open" : "closed"}
      {...props}
      ref={composeRefs(ref, (node: HTMLElement | null) => { ctx.trigger.current = node; })}
      onClick={compose(onClick, () => ctx.setOpen(!ctx.open))}
    />
  );
}

export function Portal({ children, container, forceMount }: { children?: ReactNode; container?: Element | DocumentFragment | null; forceMount?: true }) {
  const ctx = useDialog();
  if (!ctx.open && !forceMount) return null;
  return <BasePortal container={container}>{children}</BasePortal>;
}

type DivProps = HTMLAttributes<HTMLDivElement> & { asChild?: boolean; forceMount?: true; ref?: Ref<HTMLDivElement> };

export function Overlay({ forceMount, ref, ...props }: DivProps) {
  const ctx = useDialog();
  const presence = usePresence(ctx.open, forceMount);
  if (!presence.isPresent || !ctx.modal) return null;
  return <Primitive data-state={ctx.open ? "open" : "closed"} style={{ pointerEvents: "auto" }} {...props} ref={composeRefs(ref, presence.ref)} />;
}

export type ContentProps = DivProps & DismissProps & AutoFocusProps;

export function Content({ forceMount, ref, onEscapeKeyDown, onPointerDownOutside, onFocusOutside, onInteractOutside, onOpenAutoFocus, onCloseAutoFocus, ...props }: ContentProps) {
  const ctx = useDialog();
  const presence = usePresence(ctx.open, forceMount);
  const node = useRef<HTMLElement | null>(null);
  const live = presence.isPresent && ctx.open;
  useDismiss(node, live, { onEscapeKeyDown, onPointerDownOutside, onFocusOutside: ctx.modal ? (event) => event.preventDefault() : onFocusOutside, onInteractOutside }, () => ctx.setOpen(false));
  useFocusScope(node, live, { onOpenAutoFocus, onCloseAutoFocus }, { trap: ctx.modal, returnTo: () => ctx.trigger.current });
  if (!presence.isPresent) return null;
  return (
    <Primitive
      role="dialog"
      id={ctx.contentId}
      aria-modal={ctx.modal || undefined}
      aria-labelledby={ctx.titleId}
      aria-describedby={ctx.descriptionId}
      data-state={ctx.open ? "open" : "closed"}
      tabIndex={-1}
      {...props}
      ref={composeRefs(ref, presence.ref, node)}
    />
  );
}

type HeadingProps = HTMLAttributes<HTMLHeadingElement> & { asChild?: boolean; ref?: Ref<HTMLHeadingElement> };
export function Title(props: HeadingProps) {
  const ctx = useDialog();
  return <Primitive as="h2" id={ctx.titleId} {...props} />;
}

type ParagraphProps = HTMLAttributes<HTMLParagraphElement> & { asChild?: boolean; ref?: Ref<HTMLParagraphElement> };
export function Description(props: ParagraphProps) {
  const ctx = useDialog();
  return <Primitive as="p" id={ctx.descriptionId} {...props} />;
}

export function Close({ onClick, ...props }: ButtonProps) {
  const ctx = useDialog();
  return <Primitive as="button" type="button" {...props} onClick={compose(onClick, () => ctx.setOpen(false))} />;
}

export { Root as Dialog, Trigger as DialogTrigger, Portal as DialogPortal, Overlay as DialogOverlay, Content as DialogContent, Title as DialogTitle, Description as DialogDescription, Close as DialogClose };
