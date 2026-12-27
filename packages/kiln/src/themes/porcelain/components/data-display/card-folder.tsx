/*!
 * Kiln · Porcelain · CardFolder
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/card-folder.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/motion/digit-swap.tsx @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: the sleeve is drawn in Porcelain's surface and line tokens; the rolling glyphs are an inner part;
 * screen readers hear "ending in 4242" and "hidden" instead of a row of bullets; labels are 12 px and AA; an `action`
 * slot in place of a fixed white menu button that assumed a dark card; Kiln's Icon button, controllable state, motion
 * tokens and reduced-motion hook; English copy without the message catalogue.
 */
"use client";

import { useEffect, type ComponentProps, type ReactNode, type Ref } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useTransform, type Variants } from "motion/react";
import { Eye, EyeOff } from "lucide-react";
import { fillLabel } from "../../../../core/controls.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { easings, springs } from "../../../../core/motion.js";
import { useControllableState } from "../../../../core/state.js";
import { IconButton } from "../actions/icon-button.js";

type NativeDiv = Omit<ComponentProps<"div">, "children" | "title">;

/** Every word CardFolder writes itself. `{name}` slots are filled in. */
export interface CardFolderLabels {
  /** "Show card details": the eye button. */
  show: string;
  /** "Hide card details": the eye button while the details show. */
  hide: string;
  /** "Card number {number}": the spoken number once revealed. */
  number: string;
  /** "Card number ending in {last}": the spoken number while masked. */
  numberEnding: string;
  /** "{title}, ending in {last}, expires {expiry}": the card button's name when it has no `label`. */
  card: string;
  /** "Expiry": over the expiry date. */
  expiry: string;
  /** "CVV": over the security code. */
  cvv: string;
  /** "CVV {cvv}": the spoken security code once revealed. */
  cvvValue: string;
  /** "CVV hidden": the spoken security code while masked. */
  cvvHidden: string;
}

/** The folder's own words, in English. */
export const cardFolderLabels: CardFolderLabels = {
  show: "Show card details",
  hide: "Hide card details",
  number: "Card number {number}",
  numberEnding: "Card number ending in {last}",
  card: "{title}, ending in {last}, expires {expiry}",
  expiry: "Expiry",
  cvv: "CVV",
  cvvValue: "CVV {cvv}",
  cvvHidden: "CVV hidden",
};

export interface CardFolderProps extends NativeDiv {
  /** The card's name, on the sleeve and in its label, e.g. "Travel card". */
  title: string;
  /** The full card number. Anything but digits is dropped, and only the last four show until revealed. */
  cardNumber: string;
  /** The expiry printed on the sleeve, e.g. "08/29". */
  expiry: string;
  /** The security code, hidden until revealed. */
  cvv: string;
  /** The card face that lifts out of the sleeve, e.g. a styled <div> or an <img>. */
  card: ReactNode;
  /** Whether the card is lifted out. Controlled. */
  open?: boolean;
  /** Whether the card starts lifted out, uncontrolled. */
  defaultOpen?: boolean;
  /** Called when the card lifts out or drops back in. */
  onOpenChange?: (open: boolean) => void;
  /** Whether the number and code are showing. Controlled. */
  detailsVisible?: boolean;
  /** Whether the number and code start showing, uncontrolled. */
  defaultDetailsVisible?: boolean;
  /** Called when the number and code are shown or hidden. */
  onDetailsVisibleChange?: (visible: boolean) => void;
  /** A control over the card's top-right corner that rises with it, e.g. a menu button. Style it for your card face. */
  action?: ReactNode;
  /** Every word the folder writes itself, e.g. `{ expiry: "Expire", show: "Afficher les détails" }`. */
  labels?: Partial<CardFolderLabels>;
  /** Names the card button, e.g. "Travel card, ending in 4242". Defaults to the title, last four and expiry. */
  label?: string;
  /** Blocks lifting the card and revealing its details, and dims it. */
  disabled?: boolean;
  /** Classes for the box around the card face, e.g. a different radius. */
  cardClassName?: string;
  /** The root <div>. */
  ref?: Ref<HTMLDivElement>;
}

// The sleeve collapses as one surface once the card starts to move, and springs back as soon as it drops.
const SLEEVE = { duration: 0.28, ease: easings.inOut };
const SLEEVE_REDUCED = { duration: 0.16, ease: easings.out };

/**
 * A payment card tucked into a sleeve. Press it and the card lifts out as the sleeve folds into its seam; the eye
 * button on the sleeve shows or hides the full number and security code.
 */
export function CardFolder({
  title,
  cardNumber,
  expiry,
  cvv,
  card,
  open,
  defaultOpen = false,
  onOpenChange,
  detailsVisible,
  defaultDetailsVisible = false,
  onDetailsVisibleChange,
  action,
  label,
  labels,
  disabled = false,
  cardClassName = "",
  className = "",
  ...rest
}: CardFolderProps) {
  const text = { ...cardFolderLabels, ...labels };
  const reduce = useReduceMotion();
  const [isOpen, setOpen] = useControllableState(open, defaultOpen, onOpenChange);
  const [shown, setShown] = useControllableState(detailsVisible, defaultDetailsVisible, onDetailsVisibleChange);
  const digits = cardNumber.replace(/\D/g, "");
  const lastFour = digits.slice(-4).padStart(4, "•");
  const grouped = digits.match(/.{1,4}/g)?.join(" ") ?? lastFour;
  const maskedCvv = "•".repeat(Math.max(3, cvv.length));

  const progress = useMotionValue(isOpen ? 1 : 0);
  // The card rises and settles back as the sleeve folds away: a lift that peaks halfway.
  const cardTransform = useTransform(progress, (value) => {
    const lift = Math.sin(Math.PI * Math.min(1, Math.max(0, value)));
    return `translateY(${-8 * lift}%) scale(${1 + 0.01 * lift})`;
  });
  const backTransform = useTransform(progress, [0, 1], ["translateY(0%) scaleY(1)", "translateY(18%) scaleY(0.18)"]);
  const frontTransform = useTransform(progress, [0, 1], ["translateY(0%) rotateX(0deg)", "translateY(18%) rotateX(-72deg)"]);
  const sleeveOpacity = useTransform(progress, [0, 0.76, 1], [1, 1, 0]);

  useEffect(() => {
    const controls = animate(progress, isOpen ? 1 : 0, reduce ? { duration: 0 } : SLEEVE);
    return () => controls.stop();
  }, [isOpen, progress, reduce]);

  return (
    <div
      {...rest}
      data-open={isOpen ? "" : undefined}
      data-details-visible={shown ? "" : undefined}
      className={`relative aspect-[1029/592] w-96 max-w-full select-none [perspective:1200px] ${className}`}
    >
      <motion.button
        type="button"
        disabled={disabled}
        aria-label={label ?? fillLabel(text.card, { title, last: lastFour, expiry })}
        aria-expanded={isOpen}
        onClick={() => setOpen(!isOpen)}
        whileTap={reduce || disabled ? undefined : { scale: 0.96 }}
        transition={springs.snap}
        className="absolute inset-0 block rounded-panel-lg text-start outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-4 focus-visible:ring-offset-page disabled:cursor-not-allowed disabled:opacity-45"
      >
        <motion.span
          aria-hidden
          initial={false}
          animate={reduce ? { opacity: isOpen ? 0 : 1 } : undefined}
          transition={SLEEVE_REDUCED}
          style={reduce ? undefined : { opacity: sleeveOpacity, transform: backTransform }}
          className="absolute inset-x-0 bottom-0 top-[10%] block rounded-panel-lg border border-line-soft bg-inset [transform-origin:center_bottom]"
        />
        <motion.span
          aria-hidden
          style={reduce ? undefined : { transform: cardTransform }}
          className={`absolute inset-x-[4.7%] top-0 z-10 block aspect-[1.586/1] overflow-hidden rounded-panel border border-line-soft bg-panel shadow-resting [transform-origin:center_bottom] will-change-transform dark:bg-float ${cardClassName}`}
        >
          {card}
        </motion.span>
      </motion.button>

      {/* The sleeve's front: outside the card button, so its eye button isn't a button inside a button. */}
      <motion.div
        aria-hidden={isOpen || undefined}
        inert={isOpen || undefined}
        initial={false}
        animate={reduce ? { opacity: isOpen ? 0 : 1 } : undefined}
        transition={SLEEVE_REDUCED}
        style={reduce ? undefined : { opacity: sleeveOpacity, transform: frontTransform }}
        className="pointer-events-none absolute inset-x-0 bottom-0 top-1/2 z-20 [backface-visibility:hidden] [transform-origin:center_bottom]"
      >
        <svg aria-hidden viewBox="0 0 384 110" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
          <path
            d="M0 17C15 7 31 4 49 4H87C110 4 126 17 144 32L158 44C176 59 206 59 225 43L240 30C257 16 271 4 295 4H335C354 4 370 8 384 18V94C384 103 377 110 368 110H16C7 110 0 103 0 94Z"
            vectorEffect="non-scaling-stroke"
            className="fill-panel stroke-line dark:fill-float"
          />
          <path
            d="M10 21C22 13 35 11 51 11H85C105 11 120 23 137 37L153 50C175 68 208 68 231 49L246 36C262 23 275 11 297 11H333C350 11 363 14 374 22V89C374 97 369 101 360 101H24C15 101 10 96 10 89Z"
            fill="none"
            strokeDasharray="5 5"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            className="stroke-line"
          />
        </svg>
        <div className="absolute inset-x-[5%] inset-y-0 z-10 flex min-w-0 flex-col justify-between py-3">
          <div className="flex items-start justify-between pe-2">
            <IconButton
              aria-label={shown ? text.hide : text.show}
              aria-pressed={shown}
              variant="ghost"
              shape="circle"
              disabled={disabled}
              tabIndex={isOpen ? -1 : undefined}
              onClick={() => setShown(!shown)}
              className="pointer-events-auto"
            >
              <AnimatePresence initial={false} mode="popLayout">
                <motion.span
                  key={shown ? "hide" : "show"}
                  initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.25, filter: "blur(4px)" }}
                  animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                  exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, scale: 0.25, filter: "blur(4px)" }}
                  transition={reduce ? { duration: 0.12 } : { type: "spring", duration: 0.3, bounce: 0 }}
                  className="flex items-center justify-center"
                >
                  {shown ? <EyeOff strokeWidth={1.75} /> : <Eye strokeWidth={1.75} />}
                </motion.span>
              </AnimatePresence>
            </IconButton>
            <div className="flex shrink-0 items-end gap-3.5 pt-1">
              <div className="flex flex-col gap-1">
                <span className="text-caption font-medium uppercase leading-none tracking-[0.12em] text-ink-muted">{text.expiry}</span>
                <span className="text-caption font-medium tabular-nums text-ink">{expiry}</span>
              </div>
              <div className="flex flex-col gap-1">
                <span aria-hidden className="text-caption font-medium uppercase leading-none tracking-[0.12em] text-ink-muted">
                  {text.cvv}
                </span>
                <CardFolderGlyphs value={shown ? cvv : maskedCvv} spoken={shown ? fillLabel(text.cvvValue, { cvv }) : text.cvvHidden} turn={shown ? "revealed" : "masked"} up={shown} reduce={reduce} className="text-caption font-medium tabular-nums text-ink" />
              </div>
            </div>
          </div>
          <div className="flex min-w-0 items-baseline justify-between gap-4">
            <span className="truncate text-title-sm font-medium leading-tight text-ink">{title}</span>
            <CardFolderGlyphs
              value={shown ? grouped : `•••• •••• •••• ${lastFour}`}
              spoken={shown ? fillLabel(text.number, { number: grouped }) : fillLabel(text.numberEnding, { last: lastFour })}
              turn={shown ? "revealed" : "masked"}
              up={shown}
              reduce={reduce}
              suffix={4}
              glyphClassName={shown ? "text-ink" : "text-ink-muted"}
              suffixClassName="text-ink"
              className="min-w-0 truncate font-mono text-caption tracking-[0.08em] tabular-nums"
            />
          </div>
        </div>
      </motion.div>

      {action && (
        <motion.div
          initial={false}
          animate={{ y: isOpen && !reduce ? -14 : 0 }}
          transition={reduce ? { duration: 0 } : springs.glide}
          className="absolute right-[2.6%] top-[10%] z-10 -translate-y-1/2"
        >
          {action}
        </motion.div>
      )}
    </div>
  );
}

type GlyphContext = { up: boolean; reduce: boolean };

const glyphVariants: Variants = {
  enter: ({ up, reduce }: GlyphContext) => ({ opacity: 0, transform: reduce ? "none" : `translateY(${up ? "45%" : "-45%"})` }),
  visible: { opacity: 1, transform: "translateY(0%)" },
  // With reduced motion the old glyph goes at once and the new one fades in.
  exit: ({ up, reduce }: GlyphContext) => (reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, transform: `translateY(${up ? "-45%" : "45%"})` }),
};

/**
 * Characters in fixed slots that roll when the text changes. Each slot keeps an invisible in-flow copy of its
 * character, so it sits on the text's baseline, and clips with clip-path, which leaves that baseline alone.
 */
function CardFolderGlyphs({
  value,
  spoken,
  turn,
  up,
  reduce,
  suffix = 0,
  className = "",
  glyphClassName = "",
  suffixClassName = "",
}: {
  value: string;
  spoken: string;
  turn: string;
  up: boolean;
  reduce: boolean;
  suffix?: number;
  className?: string;
  glyphClassName?: string;
  suffixClassName?: string;
}) {
  const suffixStart = Math.max(0, value.length - suffix);
  const context: GlyphContext = { up, reduce };
  return (
    <span className={`inline-flex items-baseline whitespace-nowrap ${className}`}>
      <span className="sr-only">{spoken}</span>
      <span aria-hidden dir="ltr" className="inline-flex items-baseline">
        {Array.from(value, (character, position) =>
          character === " " ? (
            <span key={position} className="inline-block w-[0.7ch]" />
          ) : (
            <span key={position} className={`relative inline-block h-[1.1em] shrink-0 leading-[1.1em] [clip-path:inset(0)] ${/\d/.test(character) ? "w-[1ch] text-center" : ""}`}>
              <span className="invisible">{character}</span>
              <AnimatePresence initial={false} custom={context}>
                <motion.span
                  key={`${character}-${turn}`}
                  custom={context}
                  variants={glyphVariants}
                  initial="enter"
                  animate="visible"
                  exit="exit"
                  transition={{ duration: reduce ? 0.12 : 0.18, delay: reduce ? 0 : position * 0.006, ease: easings.out }}
                  className={`absolute inset-0 flex items-center justify-center leading-none ${glyphClassName} ${position >= suffixStart ? suffixClassName : ""}`}
                >
                  {character}
                </motion.span>
              </AnimatePresence>
            </span>
          ),
        )}
      </span>
    </span>
  );
}
