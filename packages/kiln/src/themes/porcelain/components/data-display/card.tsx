/*!
 * Kiln · Porcelain · Card
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/card.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from Arc (https://github.com/kuratlielia/uiarc), registry/components/card/card.tsx @ 8302b52 (media, the hover lift and zoom, the rolling status line and the quick look). Copyright (c) 2026 Elia Kuratli.
 * Changed for Kiln: token utilities instead of CSS modules and shadcn colours; Porcelain's surfaces as variants (raised,
 * outlined, muted); the parts read the card's size from context; the quick look is a native <dialog> opened with
 * showModal() (src/core/modal.ts) that grows out of the card's own box with one uniform scale and a clip, so nothing
 * inside it stretches, and shrinks back into it on close; the card hides while its quick look is open; Kiln's motion
 * tokens and reduced-motion hook (a plain fade then, and no lift, press or zoom).
 */
"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  type Ref,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, animate, isDragActive, motion, useMotionValue, usePresence } from "motion/react";
import { X } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { useControllableState } from "../../../../core/state.js";
import { useLayerHost } from "../../../../core/layer.js";
import { useModal } from "../../../../core/modal.js";
import { RollingText } from "../../../../core/containers.js";
import { useSkin } from "../../../../core/skin.js";

export type CardVariant = "raised" | "outlined" | "muted";
export type CardSize = "sm" | "md";
export type CardElement = "div" | "article" | "section" | "li";

/**
 * Spread onto the one control that owns a card (a link, a button, a Checkbox) to stretch its hit area over the whole
 * card, e.g. `<a href="/runs/42" className={CARD_TARGET_CLASS}>Nightly build</a>`. An interactive card shows its focus
 * ring while that control has focus. Any other control inside the card needs `relative z-10` to stay clickable
 * (CardAction does this for you).
 */
export const CARD_TARGET_CLASS = "kiln-card-target outline-none after:absolute after:inset-0 after:z-[1] after:rounded-[inherit]";

type NativeCard = Omit<ComponentProps<"div">, "ref" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd">;

export interface CardProps extends NativeCard {
  /** "raised" is Porcelain's card (a panel with a soft shadow), "outlined" a flat panel with a hairline, "muted" a sunken well. */
  variant?: CardVariant;
  /** Padding and spacing for every part: "md" (20 px) or "sm" (16 px), e.g. "sm" in a dense grid. */
  size?: CardSize;
  /** The element: "article" for a self-contained item such as a post or a product, "li" inside a list. */
  as?: CardElement;
  /**
   * The whole card is one target: it lifts under the pointer, presses in, zooms its media and shows a focus ring while
   * its target control has focus. Put that control inside with `CARD_TARGET_CLASS`. On by default with `details`.
   */
  interactive?: boolean;
  /** Marks a selectable card as chosen, e.g. the plan picked in a pricing grid. Visual only: the control inside carries the state. */
  selected?: boolean;
  /**
   * Content for a quick look, e.g. a run's full log or a product's specs. When set, the card's title becomes a button
   * and the whole card opens a larger view that grows out of it: the card's parts again, with this under them.
   */
  details?: ReactNode;
  /** Whether the quick look is open, for controlled use. */
  open?: boolean;
  /** Whether the quick look starts open, uncontrolled. */
  defaultOpen?: boolean;
  /** Called with true when the card opens its quick look, and false when Escape, the backdrop or the close button closes it. */
  onOpenChange?: (open: boolean) => void;
  /** Names the quick look's close button, e.g. "Close" or a translation. */
  closeLabel?: string;
  ref?: Ref<HTMLElement>;
}

interface CardContextValue {
  size: CardSize;
  /** Where the parts render: the card itself, or its quick look. */
  side: "card" | "panel";
  /** A theme's material is drawn as the card's first child, so the first part is the second. */
  skinned: boolean;
  hovered: boolean;
  interactive: boolean;
  reduce: boolean;
  quickLook: null | {
    open: boolean;
    dialogId: string;
    titleId: string;
    show: () => void;
    titleRef: RefObject<HTMLButtonElement | null>;
  };
}

const CardContext = createContext<CardContextValue>({ size: "md", side: "card", skinned: false, hovered: false, interactive: false, reduce: false, quickLook: null });

const VARIANTS: Record<CardVariant, { rest: string; lift: string }> = {
  raised: { rest: "bg-panel shadow-resting", lift: "data-[hover]:shadow-floating" },
  outlined: { rest: "bg-panel shadow-control", lift: "data-[hover]:shadow-resting" },
  muted: { rest: "bg-inset", lift: "data-[hover]:bg-tint" },
};

const ROOT_SIZE: Record<CardSize, string> = { md: "gap-4 py-5", sm: "gap-3 py-4" };
const INSET: Record<CardSize, string> = { md: "px-5", sm: "px-4" };
// Media runs edge to edge: it cancels the card's padding when it is the first or last part.
const BLEED: Record<CardSize, string> = { md: "first:-mt-5 last:-mb-5", sm: "first:-mt-4 last:-mb-4" };
const BLEED_SKINNED: Record<CardSize, string> = { md: "nth-2:-mt-5 last:-mb-5", sm: "nth-2:-mt-4 last:-mb-4" };

const focusWithin =
  "has-[.kiln-card-target:focus-visible]:ring-2 has-[.kiln-card-target:focus-visible]:ring-signal has-[.kiln-card-target:focus-visible]:ring-offset-2 has-[.kiln-card-target:focus-visible]:ring-offset-page";

/** The press: a little in under the pointer, back on release. */
const PRESSED = 0.985;
/** The lift under a hovering mouse, in px. */
const LIFT = -2;

export function Card({
  variant = "raised",
  size = "md",
  as = "div",
  interactive: interactiveProp,
  selected = false,
  details,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  closeLabel = "Close quick look",
  className = "",
  children,
  style,
  onPointerDown,
  onPointerEnter,
  onPointerLeave,
  ref,
  ...rest
}: CardProps) {
  const reduce = useReduceMotion();
  const hasDetails = details !== undefined && details !== null && details !== false;
  const interactive = interactiveProp ?? hasDetails;
  const [open, setOpen] = useControllableState(hasDetails ? openProp : false, defaultOpen, onOpenChange);
  const isOpen = hasDetails && open;
  const cardRef = useRef<HTMLElement | null>(null);
  const titleRef = useRef<HTMLButtonElement | null>(null);
  const host = useLayerHost(cardRef, isOpen);
  const baseId = useId();
  const [hovered, setHovered] = useState(false);
  // The card steps aside while its quick look is open or flying back, so the look reads as the card itself.
  const [away, setAway] = useState(false);
  useLayoutEffect(() => {
    if (isOpen) setAway(true);
  }, [isOpen]);

  // Lift and press are driven by hand: whileTap would give the card a tab stop of its own, ahead of its target.
  const y = useMotionValue(0);
  const scale = useMotionValue(1);
  const release = useRef<(() => void) | null>(null);
  useEffect(() => {
    if (!interactive) return;
    return () => release.current?.();
  }, [interactive]);
  useEffect(() => {
    if (reduce || !interactive) {
      y.jump(0);
      scale.jump(1);
    }
  }, [reduce, interactive, y, scale]);

  const setRef = useCallback(
    (node: HTMLElement | null) => {
      cardRef.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    },
    [ref],
  );

  const enter = (e: PointerEvent<HTMLDivElement>) => {
    onPointerEnter?.(e);
    // Touch and pen never lift: a tap would leave the card stuck up.
    if (!interactive || e.pointerType !== "mouse") return;
    setHovered(true);
    if (!reduce) animate(y, LIFT, springs.snap);
  };
  const leave = (e: PointerEvent<HTMLDivElement>) => {
    onPointerLeave?.(e);
    if (!hovered) return;
    setHovered(false);
    animate(y, 0, reduce ? { duration: 0 } : springs.snap);
  };
  const press = (e: PointerEvent<HTMLDivElement>) => {
    onPointerDown?.(e);
    if (!interactive || reduce || release.current) return;
    if (!e.isPrimary || e.button !== 0 || isDragActive()) return;
    // Capture phase, so a part that stops pointerup cannot leave the card pressed.
    const options = { capture: true };
    const done = () => {
      window.removeEventListener("pointerup", done, options);
      window.removeEventListener("pointercancel", done, options);
      window.removeEventListener("pointermove", onDrag);
      release.current = null;
      animate(scale, 1, springs.snap);
    };
    // A drag that starts on the card (a sheet or a swipeable row around it) takes over the gesture.
    const onDrag = () => {
      if (isDragActive()) done();
    };
    window.addEventListener("pointerup", done, options);
    window.addEventListener("pointercancel", done, options);
    window.addEventListener("pointermove", onDrag);
    release.current = done;
    animate(scale, PRESSED, springs.snap);
  };

  const quickLook = hasDetails
    ? {
        open: isOpen,
        dialogId: `${baseId}-look`,
        titleId: `${baseId}-title`,
        show: () => setOpen(true),
        titleRef,
      }
    : null;
  // A theme that draws its material (Liquid Glass) puts it here, under the content.
  const skin = useSkin("card", variant);
  const context: CardContextValue = { size, side: "card", skinned: Boolean(skin?.layer), hovered, interactive, reduce, quickLook };
  const v = VARIANTS[variant];
  const Root = motion[as] as typeof motion.div;

  return (
    <CardContext.Provider value={context}>
      <Root
        {...rest}
        {...skin?.host}
        ref={setRef as Ref<HTMLDivElement>}
        onPointerDown={press}
        onPointerEnter={enter}
        onPointerLeave={leave}
        data-slot="card"
        data-selected={selected || undefined}
        data-hover={hovered || undefined}
        // Only an interactive card carries the transform, so a plain one keeps any the caller gives it.
        style={{ ...style, ...(interactive ? { y, scale } : null), opacity: away && !reduce ? 0 : style?.opacity }}
        className={`relative isolate flex min-w-0 flex-col overflow-hidden rounded-panel text-ink transition-[box-shadow,background-color] duration-200 ${v.rest} ${ROOT_SIZE[size]} ${interactive ? `cursor-pointer ${v.lift} ${focusWithin}` : ""} ${selected ? "ring-2 ring-signal" : ""} ${className}`}
      >
        {skin?.layer}
        {children}
      </Root>
      {hasDetails &&
        host.root &&
        createPortal(
          <AnimatePresence onExitComplete={() => setAway(false)}>
            {isOpen && (
              <CardQuickLook
                key="look"
                id={quickLook!.dialogId}
                titleId={quickLook!.titleId}
                descriptionId={`${baseId}-desc`}
                dark={host.dark}
                size={size}
                reduce={reduce}
                card={cardRef}
                returnFocus={() => titleRef.current}
                closeLabel={closeLabel}
                close={() => setOpen(false)}
                details={details}
              >
                {children}
              </CardQuickLook>
            )}
          </AnimatePresence>,
          host.root,
        )}
    </CardContext.Provider>
  );
}

interface QuickLookProps {
  id: string;
  titleId: string;
  descriptionId: string;
  dark: boolean;
  size: CardSize;
  reduce: boolean;
  card: RefObject<HTMLElement | null>;
  returnFocus: () => HTMLElement | null;
  closeLabel: string;
  close: () => void;
  details: ReactNode;
  children: ReactNode;
}

/** Where the panel sits when it matches the card: a uniform scale from its top-left corner, and a clip at the card's height. */
function landing(card: DOMRect, panel: DOMRect, radius: number) {
  const s = card.width / Math.max(1, panel.width);
  const cut = Math.max(0, panel.height - card.height / s);
  return { x: card.left - panel.left, y: card.top - panel.top, scale: s, clipPath: `inset(0px 0px ${cut}px 0px round ${radius / s}px)` };
}

function CardQuickLook({ id, titleId, descriptionId, dark, size, reduce, card, returnFocus, closeLabel, close, details, children }: QuickLookProps) {
  const [present, safeToRemove] = usePresence();
  const dialog = useRef<HTMLDialogElement | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const extras = useRef<HTMLDivElement>(null);
  const scrim = useRef<HTMLDivElement>(null);
  const pressedBackdrop = useRef(false);
  const modal = useModal(dialog, { active: present, onEscape: close, returnFocus });

  // Opening: the panel starts exactly on the card's box and grows into place. Reduced motion fades it in.
  useLayoutEffect(() => {
    const p = panel.current;
    const c = card.current;
    const s = scrim.current;
    // The first description in the look describes the dialog.
    const description = p?.querySelector<HTMLElement>("[data-slot=card-description]");
    if (description && dialog.current) {
      description.id ||= descriptionId;
      dialog.current.setAttribute("aria-describedby", description.id);
    }
    if (s) animate(s, { opacity: [0, 1] }, { duration: reduce ? durations.instant : durations.base, ease: easings.out });
    if (!p) return;
    const box = p.getBoundingClientRect();
    if (reduce || !c || box.width === 0) {
      animate(p, { opacity: [0, 1] }, { duration: reduce ? durations.instant : durations.base, ease: easings.out });
      return;
    }
    const from = landing(c.getBoundingClientRect(), box, parseFloat(getComputedStyle(c).borderTopLeftRadius) || 18);
    const radius = parseFloat(getComputedStyle(p).borderTopLeftRadius) || 22;
    p.style.transformOrigin = "0 0";
    const grow = animate(
      p,
      { x: [from.x, 0], y: [from.y, 0], scale: [from.scale, 1], clipPath: [from.clipPath, `inset(0px 0px 0px 0px round ${radius}px)`] },
      springs.glide,
    );
    // The clip would also cut the panel's shadow, so it goes once the panel has landed.
    grow.then(() => {
      if (panel.current) panel.current.style.clipPath = "none";
    });
    if (extras.current) animate(extras.current, { opacity: [0, 1], y: [6, 0] }, { delay: 0.08, duration: durations.base, ease: easings.out });
    return () => grow.stop();
    // Runs once, on mount: closing is handled below.
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Closing: the panel flies back into the card's box, then hands over to the card. Reduced motion leaves at once.
  useEffect(() => {
    if (present) return;
    const p = panel.current;
    const c = card.current;
    const s = scrim.current;
    if (s) animate(s, { opacity: 0 }, { duration: reduce ? 0 : durations.fast, ease: easings.out });
    if (!p || !c || reduce) {
      safeToRemove?.();
      return;
    }
    p.scrollTop = 0;
    // The panel's resting box, without the transform it may still carry from growing.
    const moving = p.style.transform;
    p.style.transform = "none";
    const rest = p.getBoundingClientRect();
    p.style.transform = moving;
    const to = landing(c.getBoundingClientRect(), rest, parseFloat(getComputedStyle(c).borderTopLeftRadius) || 18);
    p.style.transformOrigin = "0 0";
    if (extras.current) animate(extras.current, { opacity: 0 }, { duration: durations.instant });
    const back = animate(p, { x: to.x, y: to.y, scale: to.scale, clipPath: to.clipPath }, { ...springs.glide, restDelta: 0.5, restSpeed: 10 });
    back.then(() => safeToRemove?.());
    return () => back.stop();
  }, [present]); // eslint-disable-line react-hooks/exhaustive-deps

  const down = (e: PointerEvent<HTMLDivElement>) => {
    pressedBackdrop.current = e.target === e.currentTarget;
  };
  const click = (e: MouseEvent<HTMLDivElement>) => {
    if (pressedBackdrop.current && e.target === e.currentTarget) close();
    pressedBackdrop.current = false;
  };

  const context: CardContextValue = { size, side: "panel", skinned: false, hovered: false, interactive: false, reduce, quickLook: { open: true, dialogId: id, titleId, show: () => {}, titleRef: { current: null } } };

  return (
    <dialog
      ref={dialog}
      id={id}
      aria-modal="true"
      aria-labelledby={titleId}
      tabIndex={-1}
      data-closing={present ? undefined : ""}
      onKeyDown={modal.onKeyDown}
      className={`fixed inset-0 m-0 size-full max-h-none max-w-none overflow-visible border-0 bg-transparent p-0 text-ink outline-none backdrop:bg-transparent data-[closing]:pointer-events-none ${dark ? "dark" : ""}`}
    >
      <div ref={scrim} aria-hidden className="absolute inset-0 bg-scrim opacity-0 backdrop-blur-xs" />
      <div className="absolute inset-0 flex items-center justify-center p-4 sm:p-6" onPointerDown={down} onClick={click}>
        <div
          ref={panel}
          className={`relative flex max-h-full w-full max-w-120 flex-col overflow-y-auto overscroll-contain rounded-panel-lg bg-panel text-left text-ink shadow-floating dark:bg-float ${ROOT_SIZE[size]}`}
        >
          <CardContext.Provider value={context}>
            {children}
            <div ref={extras} className={`${INSET[size]} border-t border-line pt-4 text-body leading-6 text-ink-muted`}>
              {details}
            </div>
          </CardContext.Provider>
          {/* Last in the DOM, so focus lands on the first control in the look, or here when there is none. */}
          <button
            type="button"
            aria-label={closeLabel}
            onClick={close}
            className="absolute right-3 top-3 z-20 grid size-8 place-items-center rounded-full bg-float/90 text-ink shadow-floating outline-none backdrop-blur-sm transition-colors hover:bg-float focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel"
          >
            <X aria-hidden size={16} strokeWidth={1.75} />
          </button>
        </div>
      </div>
    </dialog>
  );
}

/* Parts --------------------------------------------------------------------------------------------------------- */

export interface CardMediaProps extends ComponentProps<"div"> {
  /** The picture, e.g. an <img> with `className="size-full object-cover"`, or an illustration. Fills the strip edge to edge. */
  children?: ReactNode;
}

/** An edge-to-edge strip for a photo or an illustration, at the top (or bottom) of the card. In an interactive card it zooms in slowly under the pointer. */
export function CardMedia({ className = "", children, ...rest }: CardMediaProps) {
  const { size, skinned, hovered, reduce } = useContext(CardContext);
  const zoom = hovered && !reduce;
  return (
    <div {...rest} data-slot="card-media" className={`relative overflow-hidden bg-inset ${(skinned ? BLEED_SKINNED : BLEED)[size]} ${className}`}>
      <motion.div
        className="grid size-full min-h-28 place-items-center *:size-full"
        initial={false}
        animate={{ scale: zoom ? 1.04 : 1 }}
        transition={reduce ? { duration: 0 } : { duration: zoom ? durations.slow * 3 : durations.slow * 1.5, ease: easings.out }}
      >
        {children}
      </motion.div>
    </div>
  );
}

export type CardHeaderProps = ComponentProps<"div">;

/** Title and description, with an optional CardAction pinned to the top right. */
export function CardHeader({ className = "", ...rest }: CardHeaderProps) {
  const { size } = useContext(CardContext);
  return (
    <div
      {...rest}
      data-slot="card-header"
      className={`grid auto-rows-min grid-rows-[auto_auto] items-start gap-1 has-[[data-slot=card-action]]:grid-cols-[1fr_auto] has-[[data-slot=card-action]]:gap-x-3 ${INSET[size]} ${className}`}
    />
  );
}

export interface CardTitleProps extends Omit<ComponentProps<"h3">, "ref"> {
  /** The heading level, to fit the page outline: "h3" under a section heading. "div" when the card starts no section. */
  as?: "div" | "h2" | "h3" | "h4";
}

/**
 * The card's name. In a card with `details` it is the button that opens the quick look, and its hit area covers the
 * whole card; in the quick look it is the dialog's heading.
 */
export function CardTitle({ as: Tag = "h3", className = "", children, ...rest }: CardTitleProps) {
  const { side, quickLook } = useContext(CardContext);
  const base = "min-w-0 text-body-lg font-semibold leading-6 tracking-[-0.01em] text-ink text-balance";
  if (side === "panel") {
    return (
      <h2 {...rest} id={quickLook?.titleId} data-slot="card-title" className={`min-w-0 pr-10 text-title font-semibold leading-7 tracking-[-0.01em] text-ink text-balance ${className}`}>
        {children}
      </h2>
    );
  }
  if (quickLook) {
    return (
      <Tag {...rest} data-slot="card-title" className={`${base} ${className}`}>
        <button
          ref={quickLook.titleRef}
          type="button"
          aria-haspopup="dialog"
          aria-expanded={quickLook.open}
          aria-controls={quickLook.open ? quickLook.dialogId : undefined}
          onClick={quickLook.show}
          className={`${CARD_TARGET_CLASS} cursor-pointer text-left`}
        >
          {children}
        </button>
      </Tag>
    );
  }
  return (
    <Tag {...rest} data-slot="card-title" className={`${base} ${className}`}>
      {children}
    </Tag>
  );
}

export type CardDescriptionProps = ComponentProps<"p">;

/** A sentence or two under the title. In the quick look it also describes the dialog. */
export function CardDescription({ className = "", ...rest }: CardDescriptionProps) {
  return <p {...rest} data-slot="card-description" className={`text-body leading-5 text-ink-muted text-pretty ${className}`} />;
}

export type CardActionProps = ComponentProps<"div">;

/** A control beside the title and description inside CardHeader, e.g. a menu button. It stays clickable over a stretched target. */
export function CardAction({ className = "", ...rest }: CardActionProps) {
  const { side } = useContext(CardContext);
  return (
    <div
      {...rest}
      data-slot="card-action"
      // Flex, not block, so a checkbox or radio does not sit on a text baseline that moves when its mark appears.
      className={`relative z-10 col-start-2 row-span-2 row-start-1 flex items-center gap-1 self-start justify-self-end ${side === "panel" ? "mr-10" : ""} ${className}`}
    />
  );
}

export type CardContentProps = ComponentProps<"div">;

/** The body: text, a list, a chart. */
export function CardContent({ className = "", ...rest }: CardContentProps) {
  const { size } = useContext(CardContext);
  return <div {...rest} data-slot="card-content" className={`text-body leading-5 text-ink ${INSET[size]} ${className}`} />;
}

export type CardFooterProps = ComponentProps<"div">;

/** A row along the bottom: a byline, a status, actions. Controls in it stay clickable over a stretched target. */
export function CardFooter({ className = "", ...rest }: CardFooterProps) {
  const { size } = useContext(CardContext);
  return (
    <div
      {...rest}
      data-slot="card-footer"
      className={`flex min-w-0 items-center gap-3 ${INSET[size]} [&_:is(a,button):not(.kiln-card-target)]:relative [&_:is(a,button):not(.kiln-card-target)]:z-10 ${className}`}
    />
  );
}

export interface CardStatusProps extends Omit<ComponentProps<"span">, "children"> {
  /** A short status, e.g. "Updated 2 minutes ago". When it changes, the changed words rise in and it is announced politely. */
  children: string;
}

/** A one-line status for the footer, e.g. "Deployed 3 minutes ago", that rolls its changed words in. */
export function CardStatus({ children, className = "", ...rest }: CardStatusProps) {
  const { reduce, side } = useContext(CardContext);
  return (
    <span {...rest} data-slot="card-status" className={`block min-w-0 text-caption leading-4 text-ink-muted tabular-nums ${className}`}>
      {/* Only the card's own line announces; the quick look's copy would say it twice. */}
      <RollingText text={children} reduce={reduce} live={side === "card"} />
    </span>
  );
}
