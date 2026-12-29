/*!
 * Kiln · Porcelain · Add to cart
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/add-to-cart.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: the stepper face is Kiln's Quantity stepper (a spinbutton with press-and-hold, typed digits and
 * remove at one), so there is one stepper in the kit; tokens instead of shadcn colours; Kiln's sizes, the family's press
 * and springs; focus follows the face your own press brings in; label props instead of a messages object; no sounds.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useEffect, useLayoutEffect, useRef, useState, type ComponentProps, type Ref } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ShoppingBag } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { easings } from "../../../../core/motion.js";
import { useControllableState } from "../../../../core/state.js";
import { microActionsSpring, microActionsTap } from "../../../../core/micro-actions.js";
import { NumberInput } from "../text-entry/number-input.js";

export type AddToCartSize = "sm" | "md";

type NativeDiv = Omit<ComponentProps<"div">, "children" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd">;

export interface AddToCartProps extends NativeDiv {
  /** Items of this product in the cart, for controlled use; 0 shows the add button, e.g. `quantity={line?.quantity ?? 0}`. */
  quantity?: number;
  /** The quantity it starts with when uncontrolled. */
  defaultQuantity?: number;
  /** Called with the new quantity when an item is added or removed, e.g. `(n) => cart.set(product.id, n)`. */
  onQuantityChange?: (quantity: number) => void;
  /** Most items one cart line can hold, e.g. 10. */
  max?: number;
  /** Blocks adding and stepping, and dims the control. */
  disabled?: boolean;
  /** The add button's words, e.g. "Add to bag". */
  label?: string;
  /** Names the stepper for screen readers; its Remove button reads the part after the comma, e.g. "Quantity, Linen throw". */
  quantityLabel?: string;
  /** sm is 32 px tall, md 40 px, as Quantity stepper's sizes. */
  size?: AddToCartSize;
  /** Resize to fit each face (default). Turn it off and give it a width, e.g. `className="w-full"`, to keep one size. */
  morphWidth?: boolean;
  /** The root element. */
  ref?: Ref<HTMLDivElement>;
}

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";

const SIZES: Record<AddToCartSize, string> = {
  sm: "h-8 gap-1.5 px-3.5 text-label leading-[18px] [&_svg]:size-4",
  md: "h-10 gap-2 px-5 text-body-lg leading-5 [&_svg]:size-[18px]",
};

const EXIT = { duration: 0.14, ease: easings.out } as const;
// Faces fade in fast, so the swap never shows an empty pill.
const FADE_IN = { duration: 0.12, ease: easings.out } as const;

/**
 * An add to cart button that turns into a quantity stepper: the pill resizes, the label folds away and the stepper opens
 * out of the spot it left, around the count. Removing the last item folds it back into the button.
 */
export function AddToCart({
  quantity,
  defaultQuantity = 0,
  onQuantityChange,
  max = 99,
  disabled = false,
  label = "Add to cart",
  quantityLabel = "Quantity",
  size = "md",
  morphWidth = true,
  ref,
  className = "",
  ...rest
}: AddToCartProps) {
  const buttonSkin = useSkin("button", "primary", disabled);
  const reduce = useReduceMotion();
  const [count, setCount] = useControllableState(quantity, defaultQuantity, onQuantityChange);
  const inCart = count > 0;
  const root = useRef<HTMLDivElement | null>(null);
  const face = useRef<HTMLElement | null>(null);
  const addRef = useRef<HTMLButtonElement>(null);
  const [width, setWidth] = useState<number>();
  const [morphing, setMorphing] = useState(false);

  // Focus follows the face the person's own press brought in.
  const moveFocus = useRef(false);
  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    if (inCart) root.current?.querySelector<HTMLElement>('[role="spinbutton"]')?.focus();
    else addRef.current?.focus();
  }, [inCart]);

  const change = (next: number) => {
    const n = Math.max(0, Math.min(max, next));
    if (n === count) return;
    if (n > 0 !== inCart) {
      moveFocus.current = true;
      if (morphWidth && !reduce) setMorphing(true);
    }
    setCount(n);
  };

  // The clip and the fill behind the faces only last while the pill resizes, so the stepper's focus ring is never cut.
  useEffect(() => {
    if (!morphing) return;
    const id = setTimeout(() => setMorphing(false), 700);
    return () => clearTimeout(id);
  }, [morphing]);

  // The pill springs to the measured width of the face on show.
  useLayoutEffect(() => {
    if (!morphWidth) return;
    const next = face.current?.offsetWidth;
    if (next) setWidth((current) => (current === next ? current : next));
  });

  const swap = reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0, transition: { duration: 0 } } }
    : {
        initial: { opacity: 0, scale: 0.92, filter: "blur(3px)" },
        animate: { opacity: 1, scale: 1, filter: "blur(0px)" },
        exit: { opacity: 0, scale: 0.92, filter: "blur(3px)", transition: EXIT },
      };

  return (
    <motion.div
      {...rest}
      ref={(node) => {
        root.current = node;
        if (typeof ref === "function") ref(node);
        else if (ref) ref.current = node;
      }}
      initial={false}
      animate={morphWidth && width ? { width } : undefined}
      transition={reduce ? { duration: 0 } : microActionsSpring}
      onAnimationComplete={() => setMorphing(false)}
      data-state={inCart ? "in-cart" : "empty"}
      className={`relative inline-flex shrink-0 items-center justify-center rounded-full ${morphing ? "overflow-hidden bg-tint" : ""} ${className}`}
    >
      {/* The face on show stays in flow and sets the width; the one leaving pops out of flow and fades over it. */}
      <AnimatePresence initial={false} mode="popLayout">
        {inCart ? (
          <motion.div
            key="stepper"
            ref={(node: HTMLDivElement | null) => {
              face.current = node;
            }}
            className={`flex shrink-0 justify-center ${morphWidth ? "" : "w-full"}`}
            {...swap}
            transition={{ ...microActionsSpring, opacity: FADE_IN }}
          >
            <NumberInput
              variant="pill"
              value={count}
              min={1}
              max={max}
              size={size}
              disabled={disabled}
              aria-label={quantityLabel}
              onValueChange={(n) => change(n ?? 1)}
              onRemove={() => change(0)}
            />
          </motion.div>
        ) : (
          <motion.button
            {...buttonSkin?.host}
            key="add"
            ref={(node: HTMLButtonElement | null) => {
              addRef.current = node;
              face.current = node;
            }}
            type="button"
            disabled={disabled}
            onClick={() => change(1)}
            whileTap={microActionsTap(reduce, disabled)}
            {...swap}
            transition={{ ...microActionsSpring, opacity: FADE_IN }}
            className={`relative isolate inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap rounded-full bg-[image:var(--kiln-button-primary-fill)] font-medium text-on-contrast shadow-button-primary before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-[inherit] before:bg-on-contrast before:opacity-0 before:transition-opacity before:duration-150 hover:before:opacity-[0.08] disabled:pointer-events-none disabled:opacity-[0.45] ${focusRing} ${SIZES[size]} ${
              morphWidth ? "" : "w-full"
            }`}
          >
            {buttonSkin?.layer}
            <ShoppingBag aria-hidden strokeWidth={1.75} />
            {label}
          </motion.button>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
