/*!
 * Kiln · Porcelain · Icon toggle
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/bookmark-button.tsx,
 * pin-button.tsx, lock-toggle.tsx and mute-toggle.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: one toggle in place of Kiln's Bookmark button, Pin button, Lock toggle and Mute toggle, with each
 * one's glyph and movement as a ready-made `icon` and room for your own pair; tokens instead of shadcn colours; Kiln's
 * sizes, an outline or ghost look and the family's press and springs; the check is cut out of the ribbon with a mask;
 * the label rolls with Kiln's own label roll; an icon-only toggle gets a tooltip with its name; no sounds.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useEffect, useId, useRef, type ComponentProps, type ReactNode } from "react";
import { AnimatePresence, motion, useAnimate, type Transition } from "motion/react";
import { Pin } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { easings, springs } from "../../../../core/motion.js";
import { MicroActionsRoll, microActionsEaseIn, microActionsSpring, microActionsTap, useMicroActionsToggle } from "../../../../core/micro-actions.js";
import { Tooltip } from "../overlays/tooltip.js";

/** A ready-made glyph with its own movement: a ribbon that drops in, a pin that lands, a shackle that swings shut, or
 *  sound waves that fold away under a slash. */
export type IconTogglePreset = "bookmark" | "pin" | "lock" | "mute";
export type IconToggleSize = "sm" | "md" | "lg";
export type IconToggleVariant = "outline" | "ghost";

/** Your own pair of glyphs: one swaps for the other with a small pop. */
export interface IconToggleIcons {
  /** Shown while off, e.g. `<Star />`. */
  off: ReactNode;
  /** Shown while on, e.g. `<Star className="fill-current" />`. */
  on: ReactNode;
}

type NativeButton = Omit<ComponentProps<"button">, "children" | "onChange" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd">;

export interface IconToggleProps extends NativeButton {
  /** The glyph: a ready-made one, e.g. "bookmark", or your own pair, e.g. `{ off: <Star />, on: <StarFilled /> }`. */
  icon: IconTogglePreset | IconToggleIcons;
  /** Whether it is on, for controlled use, e.g. `pressed={recipe.saved}`. */
  pressed?: boolean;
  /** Whether it starts on when uncontrolled. */
  defaultPressed?: boolean;
  /** Called with the new state on every press, e.g. `(saved) => saveRecipe(recipe.id, saved)`. */
  onPressedChange?: (pressed: boolean) => void;
  /** The word while off, and the name unless `aria-label` says more, e.g. "Save". Each ready-made icon has one; give
   *  your own icons one. */
  label?: string;
  /** The word while on, e.g. "Saved". */
  pressedLabel?: string;
  /** Shows the word next to the glyph. Without it the toggle is a round icon with a tooltip. Default false. */
  showLabel?: boolean;
  /** Outline for a toggle on its own, ghost for a row of item actions or a player's controls. */
  variant?: IconToggleVariant;
  /** 32, 36 or 40 px tall, as Button's sm, md and lg. */
  size?: IconToggleSize;
  /** The name, steady while aria-pressed says whether it is on, e.g. "Save Lemon tart". */
  "aria-label"?: string;
  /** The ready-made icons' words, to translate them, e.g. `{ save: "Merken", saved: "Gemerkt" }`. `label` and `pressedLabel` still win. */
  labels?: Partial<IconToggleLabels>;
}

/** Every word Icon toggle writes itself: the ready-made icons' words, off and on. */
export interface IconToggleLabels {
  /** The bookmark while off: "Save". */
  save: string;
  /** The bookmark while on: "Saved". */
  saved: string;
  /** The pin while off: "Pin". */
  pin: string;
  /** The pin while on: "Pinned". */
  pinned: string;
  /** The lock while off: "Lock". */
  lock: string;
  /** The lock while on: "Locked". */
  locked: string;
  /** The speaker while off: "Mute". */
  mute: string;
  /** The speaker while on: "Muted". */
  muted: string;
  /** The name of a custom icon given no `label`: "Toggle". */
  toggle: string;
}

const DEFAULT_LABELS: IconToggleLabels = {
  save: "Save",
  saved: "Saved",
  pin: "Pin",
  pinned: "Pinned",
  lock: "Lock",
  locked: "Locked",
  mute: "Mute",
  muted: "Muted",
  toggle: "Toggle",
};

const PRESETS: Record<IconTogglePreset, { label: keyof IconToggleLabels; pressedLabel: keyof IconToggleLabels; quietOn?: boolean }> = {
  bookmark: { label: "save", pressedLabel: "saved" },
  pin: { label: "pin", pressedLabel: "pinned" },
  lock: { label: "lock", pressedLabel: "locked" },
  // Muted is the quieter state, so it doesn't take the accent.
  mute: { label: "mute", pressedLabel: "muted", quietOn: true },
};

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";

const SIZES: Record<IconToggleSize, { pill: string; round: string; icon: string }> = {
  sm: { pill: "h-8 gap-1.5 px-3 text-label leading-[18px]", round: "size-8", icon: "size-4" },
  md: { pill: "h-9 gap-1.5 px-3.5 text-body leading-5", round: "size-9", icon: "size-[18px]" },
  lg: { pill: "h-10 gap-2 px-4 text-body-lg leading-5", round: "size-10", icon: "size-5" },
};

// Hover tints a ::before layer under the content, so each fill keeps its own colour.
const LOOKS: Record<IconToggleVariant, { rest: string; on: string }> = {
  outline: {
    rest: "bg-panel text-ink-muted shadow-[0_0_0_1px_var(--kiln-line-soft)] hover:text-ink hover:before:opacity-[0.04] dark:bg-transparent dark:shadow-[0_0_0_1px_var(--kiln-line)]",
    on: "bg-signal-wash text-signal-ink shadow-[0_0_0_1px_color-mix(in_srgb,var(--kiln-signal)_30%,transparent)] hover:before:opacity-[0.04]",
  },
  ghost: { rest: "text-ink-muted hover:text-ink hover:before:opacity-[0.06]", on: "text-signal-ink hover:before:opacity-[0.06]" },
};

const instant = { duration: 0 };

interface GlyphProps {
  on: boolean;
  reduce: boolean;
  /** How many times it has turned off since mount: the cue for a one-off moment. */
  turnedOff: number;
}

/* Bookmark: the ribbon falls into the outline and lands on a spring; it lifts back out on an accelerating curve. ---- */

const RIBBON = "M7 3.5h10a1.5 1.5 0 0 1 1.5 1.5v15.5L12 16.5l-6.5 4V5A1.5 1.5 0 0 1 7 3.5z";
const CHECK = "M9 9.75l2.1 2.1L15 8";
const LIFT_OUT = { duration: 0.2, ease: microActionsEaseIn } as const;
const DRAW = { duration: 0.22, ease: easings.out, delay: 0.16 } as const;
const UNDRAW = { duration: 0.1, ease: easings.out } as const;

function BookmarkGlyph({ on, reduce }: GlyphProps) {
  const mask = `bookmark-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    // The svg clips to its box, so the ribbon waits above it until it falls in.
    <svg viewBox="0 0 24 24" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="size-full overflow-hidden">
      <defs>
        <mask id={mask} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
          <rect width="24" height="24" fill="white" />
          <motion.path d={CHECK} stroke="black" strokeWidth={2} initial={false} animate={{ pathLength: on ? 1 : 0 }} transition={reduce ? instant : on ? DRAW : UNDRAW} />
        </mask>
      </defs>
      <path d={RIBBON} stroke="currentColor" strokeWidth={1.75} />
      <motion.g initial={false} animate={reduce ? { opacity: on ? 1 : 0, y: 0 } : { opacity: 1, y: on ? 0 : -24 }} transition={reduce ? { duration: 0.15 } : on ? microActionsSpring : LIFT_OUT}>
        <path d={RIBBON} fill="currentColor" stroke="currentColor" strokeWidth={1.75} mask={`url(#${mask})`} />
      </motion.g>
    </svg>
  );
}

/* Pin: lifts and leans back, then drops into place with a bounce and a ring at its tip; unpinning pops it back up. -- */

const PIN_LIFT = -7;
const PIN_LEAN = -22;
const POP = -6;
const POP_LEAN = 18;
const WIND_UP = { duration: 0.12, ease: easings.out } as const;
const SHADOW_LAND = { duration: 0.14, ease: easings.out } as const;
const SHADOW_OUT = { duration: 0.3, ease: easings.out, delay: 0.12 } as const;
const UNPIN: Transition = { duration: 0.24, ease: easings.out, times: [0, 0.4, 1] };
const RING = { duration: 0.4, ease: easings.out, delay: 0.06 } as const;
const PIN_FILL = { duration: 0.2, ease: easings.out } as const;
const DRAIN = { duration: 0.12, ease: easings.out } as const;

function PinGlyph({ on, reduce }: GlyphProps) {
  const [scope, animate] = useAnimate<HTMLSpanElement>();
  const previous = useRef(on);

  useEffect(() => {
    if (previous.current === on) return;
    previous.current = on;
    if (reduce) return;
    const head = scope.current?.querySelector<HTMLElement>("[data-pin-head]");
    const ring = scope.current?.querySelector<HTMLElement>("[data-pin-ring]");
    const shadow = scope.current?.querySelector<HTMLElement>("[data-pin-shadow]");
    if (!head || !ring || !shadow) return;
    let cancelled = false;
    if (on) {
      void (async () => {
        animate(shadow, { scale: 0.5, opacity: 0.25 }, WIND_UP);
        await animate(head, { y: PIN_LIFT, rotate: PIN_LEAN }, WIND_UP);
        if (cancelled) return;
        animate(ring, { scale: [0.4, 2.6], opacity: [0.9, 0] }, RING);
        void animate(shadow, { scale: 1, opacity: 0.6 }, SHADOW_LAND).then(() => {
          if (!cancelled) animate(shadow, { opacity: 0 }, SHADOW_OUT);
        });
        await animate(head, { y: 0, rotate: 0 }, springs.wobble);
      })();
    } else {
      animate(ring, { opacity: 0 }, instant);
      animate(shadow, { scale: [1, 0.4], opacity: [0.5, 0] }, UNPIN);
      animate(head, { y: [0, POP, 0], rotate: [0, POP_LEAN, 0] }, UNPIN);
    }
    return () => {
      cancelled = true;
    };
  }, [on, reduce, animate, scope]);

  return (
    <span ref={scope} className="relative inline-flex size-full">
      {/* The shadow and ring sit on the surface at the tip, outside the moving pin. */}
      <span data-pin-shadow="" className="pointer-events-none absolute left-1/2 top-[94%] h-1 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-current opacity-0 blur-[1px]" />
      <span data-pin-ring="" className="pointer-events-none absolute left-1/2 top-[92%] size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-signal opacity-0" />
      {/* Leans about the tip, so the needle stays over the spot it lands on. */}
      <span data-pin-head="" className="relative inline-flex size-full origin-[50%_92%]">
        <Pin className="size-full" strokeWidth={1.75} />
        <motion.span className="absolute inset-0 inline-flex" initial={false} animate={{ opacity: on ? 1 : 0 }} transition={on ? { ...PIN_FILL, delay: reduce ? 0 : 0.12 } : DRAIN}>
          <Pin className="size-full fill-current" strokeWidth={1.75} />
        </motion.span>
      </span>
    </span>
  );
}

/* Lock: the shackle swings back over the body and drops in with a knock, the body fills and the key turns. -------- */

const SHACKLE_LIFT = -3.5;
const SWING = -34;
const SEAT = 1;
const CLOSE: Transition = { duration: 0.5, ease: easings.out, times: [0, 0.42, 0.7, 1] };
const OPEN: Transition = { duration: 0.46, ease: easings.out, times: [0, 0.14, 0.42, 1] };
const KNOCK: Transition = { duration: 0.5, ease: easings.out, times: [0, 0.62, 0.78, 1] };
const TWIST = { duration: 0.34, ease: easings.inOut } as const;
const BODY_FILL = { duration: 0.2, ease: easings.out } as const;
const FILL_DELAY = 0.3;
const TWIST_DELAY = 0.34;
// The keyhole turns about its round head (it spans y 13.75 to 17.75; the head is at 15.25).
const KEYHOLE_ORIGIN = { transformBox: "fill-box", originX: 0.5, originY: 0.375 } as const;

function Keyhole() {
  return (
    <>
      <circle cx="12" cy="15.25" r="1.5" stroke="none" />
      <path d="M12 15.25v2.5" strokeWidth={1.6} />
    </>
  );
}

function LockGlyph({ on, reduce }: GlyphProps) {
  const mask = `lock-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const shackle = reduce
    ? { y: 0, rotate: on ? 0 : SWING }
    : on
      ? { y: [SHACKLE_LIFT, SHACKLE_LIFT, SEAT, 0], rotate: [SWING, 0, 0, 0] }
      : { y: [0, 0.75, SHACKLE_LIFT, SHACKLE_LIFT], rotate: [0, 0, 0, SWING] };
  const body = reduce || !on ? { y: 0 } : { y: [0, 0, 0.75, 0] };
  // The key turns a quarter and back: clockwise to lock, back to open.
  const twist = reduce ? { rotate: 0 } : { rotate: [0, on ? 90 : -90, 0] };
  const twistTransition = reduce ? instant : { ...TWIST, delay: on ? TWIST_DELAY : 0 };
  const fill = on ? 1 : 0;
  const fillTransition = { ...BODY_FILL, delay: on && !reduce ? FILL_DELAY : 0 };
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="size-full overflow-visible">
      <defs>
        {/* The keyhole, cut out of the solid body, turning with the key. */}
        <mask id={mask} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
          <rect width="24" height="24" fill="white" stroke="none" />
          <motion.g fill="black" stroke="black" style={KEYHOLE_ORIGIN} initial={false} animate={twist} transition={twistTransition}>
            <Keyhole />
          </motion.g>
        </mask>
      </defs>
      {/* Hinged on the right leg, where it meets the body. */}
      <motion.path d="M8 11V7a4 4 0 0 1 8 0v4" style={{ transformBox: "fill-box", originX: 1, originY: 1 }} initial={false} animate={shackle} transition={reduce ? instant : on ? CLOSE : OPEN} />
      <motion.g initial={false} animate={body} transition={reduce ? instant : KNOCK}>
        <motion.rect x="4.5" y="11" width="15" height="10" rx="2" fill="currentColor" stroke="none" mask={`url(#${mask})`} initial={false} animate={{ fillOpacity: fill }} transition={fillTransition} />
        <rect x="4.5" y="11" width="15" height="10" rx="2" />
        {/* The keyhole drawn in ink while the body is open. */}
        <motion.g fill="currentColor" stroke="currentColor" style={KEYHOLE_ORIGIN} initial={false} animate={{ ...twist, opacity: 1 - fill }} transition={{ rotate: twistTransition, opacity: fillTransition }}>
          <Keyhole />
        </motion.g>
      </motion.g>
    </svg>
  );
}

/* Mute: the waves fold back into the speaker, outside first, and a slash cuts through; unmuting springs them out. -- */

const SPEAKER = "M11 5L6 9H3v6h3l5 4V5z";
const INNER = "M15.5 8.5a5 5 0 0 1 0 7";
const OUTER = "M18.5 5.5a9.5 9.5 0 0 1 0 13";
const SLASH = "M3 3l18 18";
const FOLD = { duration: 0.16, ease: microActionsEaseIn } as const;
const CUT = { duration: 0.22, ease: easings.out } as const;
const FADE = { duration: 0.16, ease: easings.out } as const;
const STAGGER = 0.07;
const CUT_DELAY = 0.12;
const RIPPLE = { duration: 0.6, ease: easings.out, delay: 0.2 } as const;

function MuteGlyph({ on, reduce, turnedOff }: GlyphProps) {
  const mask = `mute-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  // Waves shrink toward the speaker, so they read as going back into it.
  const wave = (step: number) => ({
    initial: false as const,
    style: { originX: 0, originY: 0.5 },
    animate: { scale: on && !reduce ? 0.3 : 1, opacity: on ? 0 : 1 },
    transition: on
      ? { scale: reduce ? instant : { ...FOLD, delay: step * STAGGER }, opacity: reduce ? instant : { ...FOLD, delay: step * STAGGER } }
      : { scale: reduce ? instant : { ...microActionsSpring, delay: CUT_DELAY + step * STAGGER }, opacity: reduce ? instant : { ...FADE, delay: CUT_DELAY + step * STAGGER } },
  });
  const slash = { initial: false as const, animate: { pathLength: on ? 1 : 0 }, transition: reduce ? instant : on ? { ...CUT, delay: CUT_DELAY } : FOLD };
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="size-full overflow-visible">
      <defs>
        {/* The slash cuts a gap through the speaker as it draws. */}
        <mask id={mask} maskUnits="userSpaceOnUse" x="-4" y="-4" width="32" height="32">
          <rect x="-4" y="-4" width="32" height="32" fill="white" stroke="none" />
          <motion.path d={SLASH} stroke="black" strokeWidth={5} {...slash} />
        </mask>
      </defs>
      <g mask={`url(#${mask})`}>
        {/* Recoils when the sound is cut; pumps when it comes back. */}
        <motion.path
          d={SPEAKER}
          style={{ originX: 1, originY: 0.5 }}
          initial={false}
          animate={reduce ? { x: 0, scale: 1 } : on ? { x: [0, -1.5, 0], scale: 1 } : { x: 0, scale: [1, 1.14, 1] }}
          transition={reduce ? instant : on ? { duration: 0.3, ease: easings.out } : { duration: 0.34, ease: easings.out, delay: CUT_DELAY }}
        />
        <motion.path d={INNER} {...wave(on ? 1 : 0)} />
        <motion.path d={OUTER} {...wave(on ? 0 : 1)} />
        {/* One pulse travels past the outer wave and fades. */}
        {turnedOff > 0 && !on && !reduce && (
          <motion.path key={turnedOff} d={OUTER} style={{ originX: 0, originY: 0.5 }} initial={{ x: 0, scale: 1, opacity: 0 }} animate={{ x: 4, scale: 1.18, opacity: [0, 0.5, 0] }} transition={RIPPLE} />
        )}
      </g>
      <motion.path d={SLASH} {...slash} />
    </svg>
  );
}

/* Your own pair: the new glyph pops in over the old one. ---------------------------------------------------------- */

function SwapGlyph({ on, reduce, icons }: GlyphProps & { icons: IconToggleIcons }) {
  return (
    <span className="grid size-full place-items-center [&_svg]:size-full">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={on ? "on" : "off"}
          className="grid size-full place-items-center [grid-area:1/1]"
          initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={reduce ? { opacity: 0, transition: instant } : { opacity: 0, scale: 0.6, transition: { duration: 0.12, ease: easings.out } }}
          transition={reduce ? instant : microActionsSpring}
        >
          {on ? icons.on : icons.off}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

const GLYPHS: Record<IconTogglePreset, (props: GlyphProps) => ReactNode> = {
  bookmark: BookmarkGlyph,
  pin: PinGlyph,
  lock: LockGlyph,
  mute: MuteGlyph,
};

/**
 * An on/off button drawn as one glyph that moves between its two states: save a recipe, pin a note, lock a setting,
 * mute a video, or your own pair of icons. It reports aria-pressed, keeps its name steady, and can show a word that
 * rolls between the two states. With reduced motion the glyph changes in place.
 */
export function IconToggle({
  icon,
  pressed,
  defaultPressed = false,
  onPressedChange,
  label,
  pressedLabel,
  showLabel = false,
  variant = "outline",
  size = "md",
  "aria-label": ariaLabel,
  labels,
  type = "button",
  disabled,
  onClick,
  className = "",
  ...rest
}: IconToggleProps) {
  const iconButtonSkin = useSkin("icon-button", variant, disabled);
  const t = { ...DEFAULT_LABELS, ...labels };
  const reduce = useReduceMotion();
  const { on, toggle, turnedOff } = useMicroActionsToggle(pressed, defaultPressed, onPressedChange);
  const preset = typeof icon === "string" ? PRESETS[icon] : undefined;
  const offWord = label ?? (preset ? t[preset.label] : t.toggle);
  const onWord = pressedLabel ?? (preset ? t[preset.pressedLabel] : offWord);
  const s = SIZES[size];
  const look = LOOKS[variant];
  const name = ariaLabel ?? offWord;
  const accent = on && !preset?.quietOn;
  const Glyph = typeof icon === "string" ? GLYPHS[icon] : null;

  const button = (
    <motion.button
      {...iconButtonSkin?.host}
      {...rest}
      type={type}
      disabled={disabled}
      aria-label={name}
      aria-pressed={on}
      data-state={on ? "on" : "off"}
      whileTap={microActionsTap(reduce, disabled, !showLabel)}
      transition={microActionsSpring}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) toggle();
      }}
      className={`relative isolate inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap rounded-full font-medium transition-[background-color,box-shadow,color,opacity] duration-200 before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-[inherit] before:bg-ink before:opacity-0 before:transition-opacity before:duration-150 disabled:pointer-events-none disabled:opacity-[0.45] ${focusRing} ${
        showLabel ? s.pill : s.round
      } ${accent ? look.on : look.rest} ${className}`}
    >
      {iconButtonSkin?.layer}
      <span aria-hidden className={`relative inline-flex shrink-0 ${s.icon}`}>
        {Glyph ? <Glyph on={on} reduce={reduce} turnedOff={turnedOff} /> : <SwapGlyph on={on} reduce={reduce} turnedOff={turnedOff} icons={icon as IconToggleIcons} />}
      </span>
      {showLabel && <MicroActionsRoll text={on ? onWord : offWord} reserve={[offWord, onWord]} reduce={reduce} />}
    </motion.button>
  );

  return showLabel ? button : <Tooltip content={name}>{button}</Tooltip>;
}
