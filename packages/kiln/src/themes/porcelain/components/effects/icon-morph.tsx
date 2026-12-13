/*!
 * Kiln · Porcelain · Icon morph
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/icon-morph/icon-morph.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: utilities instead of the CSS module; one exported component, picked by `name`; 20 px by default,
 * like Kiln's other icons, and sized by a parent's CSS when it sets one (Icon button does); the liked heart fills with
 * the current colour rather than a fixed red, since Porcelain keeps its status colours for status; the shared
 * reduced-motion hook (every morph lands at once) and Kiln's springs.
 */
"use client";

import { useId, useState, type ReactNode, type SVGProps } from "react";
import { motion, type Transition } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";

/** The icon and its two states: menu and close, play and pause, plus and check, copy and check, sun and moon, a
 *  chevron and its turn, a bell and the bell struck through, an empty heart and a full one. */
export type IconMorphName = "menu" | "play" | "plus" | "copy" | "theme" | "chevron" | "bell" | "heart";

export interface IconMorphProps extends Omit<SVGProps<SVGSVGElement>, "ref" | "children" | "name"> {
  /** Which icon, e.g. "menu". */
  name: IconMorphName;
  /** The second state: menu shows close, play shows pause, plus and copy show a check, theme shows the moon, the
   *  chevron turns, the bell is on (off shows it struck through) and the heart is full. e.g. state={open}. */
  state?: boolean;
  /** Size in px, e.g. 16. A parent's CSS size wins, as inside Icon button. */
  size?: number;
  /** Stroke width on the 24-unit grid, e.g. 1.5. */
  strokeWidth?: number;
  /** Degrees the chevron turns when `state` is true: 180 flips down to up, 90 turns right to down. */
  turn?: number;
  /** Where the chevron points at rest. */
  pointing?: "down" | "right";
}

type Icon = Omit<IconMorphProps, "name">;

const instant: Transition = { duration: 0 };

/** Counts how many times `state` turned true after mount, so one-shot moments (a ring, a burst) replay each time. */
function useTurnOns(state: boolean) {
  const [previous, setPrevious] = useState(state);
  const [count, setCount] = useState(0);
  if (previous !== state) {
    setPrevious(state);
    if (state) setCount((value) => value + 1);
  }
  return count;
}

function Frame({ size = 20, strokeWidth = 1.75, className = "", children, state: _state, turn: _turn, pointing: _pointing, ...rest }: Icon & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
      className={`block shrink-0 overflow-visible ${className}`}
    >
      {children}
    </svg>
  );
}

/** Menu to close: the outer lines slide to the middle as they turn into an X, and the middle line folds away. */
function MenuIcon(props: Icon) {
  const reduce = useReduceMotion();
  const on = !!props.state;
  const t = reduce ? instant : springs.glide;
  return (
    <Frame {...props}>
      <motion.path d="M4 6h16" initial={false} animate={on ? { y: 6, rotate: 45 } : { y: 0, rotate: 0 }} transition={t} />
      <motion.path d="M4 12h16" initial={false} animate={on ? { opacity: 0, scaleX: 0.2 } : { opacity: 1, scaleX: 1 }} transition={reduce ? instant : { ...springs.snap, opacity: { duration: durations.fast } }} />
      <motion.path d="M4 18h16" initial={false} animate={on ? { y: -6, rotate: -45 } : { y: 0, rotate: 0 }} transition={t} />
    </Frame>
  );
}

// Play is split down the middle into two quads, so each half can become one pause bar.
const PLAY = ["M7 4.5 L12 7.42 L12 16.58 L7 19.5 Z", "M12 7.42 L19.5 11.8 L19.5 12.2 L12 16.58 Z"];
const PAUSE = ["M6.5 5 L10 5 L10 19 L6.5 19 Z", "M14 5 L17.5 5 L17.5 19 L14 19 Z"];

/** Play to pause: the triangle splits into two halves that straighten into bars. */
function PlayPauseIcon(props: Icon) {
  const reduce = useReduceMotion();
  return (
    <Frame {...props}>
      {PLAY.map((d, i) => (
        <motion.path key={i} d={d} fill="currentColor" strokeWidth={1.5} initial={false} animate={{ d: props.state ? PAUSE[i] : d }} transition={reduce ? instant : springs.glide} />
      ))}
    </Frame>
  );
}

/** Plus to check: each bar swings its ends to become one leg of the check. */
function PlusCheckIcon(props: Icon) {
  const reduce = useReduceMotion();
  const on = !!props.state;
  const t = reduce ? instant : springs.glide;
  return (
    <Frame {...props}>
      <motion.path d="M12 5 L12 19" initial={false} animate={{ d: on ? "M20 6.5 L9.5 17" : "M12 5 L12 19" }} transition={t} />
      <motion.path d="M5 12 L19 12" initial={false} animate={{ d: on ? "M4.5 12 L9.5 17" : "M5 12 L19 12" }} transition={t} />
    </Frame>
  );
}

/** Copy to check: the back sheet tucks under the front one, the front one settles away, and the check draws in. */
function CopyCheckIcon(props: Icon) {
  const reduce = useReduceMotion();
  const on = !!props.state;
  const t = reduce ? instant : springs.glide;
  const fade = reduce ? instant : { duration: durations.fast };
  return (
    <Frame {...props}>
      <motion.path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" initial={false} animate={on ? { x: 4, y: 4, opacity: 0 } : { x: 0, y: 0, opacity: 1 }} transition={{ ...t, opacity: fade }} />
      <motion.rect x="8" y="8" width="14" height="14" rx="2" initial={false} animate={on ? { scale: 0.7, opacity: 0 } : { scale: 1, opacity: 1 }} transition={{ ...t, opacity: fade }} />
      <motion.path
        d="M5 12.5 L9.5 17 L19 7.5"
        initial={false}
        animate={on ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }}
        transition={reduce ? instant : { ...springs.glide, delay: on ? 0.06 : 0, opacity: { duration: 0.08, delay: on ? 0.06 : 0 } }}
      />
    </Frame>
  );
}

const RAYS = Array.from({ length: 8 }, (_, i) => {
  const angle = (i * Math.PI) / 4;
  const r = (value: number) => Math.round(value * 100) / 100;
  return `M${r(12 + Math.cos(angle) * 7.5)} ${r(12 + Math.sin(angle) * 7.5)} L${r(12 + Math.cos(angle) * 10)} ${r(12 + Math.sin(angle) * 10)}`;
});

/** Sun to moon: the disc grows while a shadow slides across it from the corner, carving the crescent, and the rays
 *  turn and fold in. The crescent is an outline: the disc's edge outside the shadow, the shadow's edge inside it. */
function SunMoonIcon(props: Icon) {
  const reduce = useReduceMotion();
  const id = useId().replace(/[^a-zA-Z0-9-]/g, "");
  const on = !!props.state;
  const t = reduce ? instant : springs.glide;
  const disc = { r: on ? 8.5 : 4.5 };
  const shadow = on ? { cx: 18, cy: 6, r: 6.5 } : { cx: 30, cy: -6, r: 6.5 };
  return (
    <Frame {...props}>
      <defs>
        <mask id={`${id}-bite`} maskUnits="userSpaceOnUse" x="-8" y="-8" width="40" height="40">
          <rect x="-8" y="-8" width="40" height="40" fill="white" stroke="none" />
          <motion.circle cx={30} cy={-6} r={6.5} fill="black" stroke="none" initial={false} animate={shadow} transition={t} />
        </mask>
        <clipPath id={`${id}-disc`}>
          <motion.circle cx={12} cy={12} r={4.5} initial={false} animate={disc} transition={t} />
        </clipPath>
      </defs>
      <motion.circle cx={12} cy={12} r={4.5} mask={`url(#${id}-bite)`} initial={false} animate={disc} transition={t} />
      <motion.circle cx={30} cy={-6} r={6.5} clipPath={`url(#${id}-disc)`} initial={false} animate={shadow} transition={t} />
      <motion.g initial={false} animate={on ? { rotate: 90, scale: 0.4, opacity: 0 } : { rotate: 0, scale: 1, opacity: 1 }} transition={reduce ? instant : { ...springs.glide, opacity: { duration: durations.fast } }}>
        {RAYS.map((d) => (
          <path key={d} d={d} />
        ))}
      </motion.g>
    </Frame>
  );
}

/** A chevron that turns on a spring, for disclosure and sort controls. */
function ChevronIcon(props: Icon) {
  const reduce = useReduceMotion();
  const { state = false, turn = 180, pointing = "down" } = props;
  return (
    <Frame {...props}>
      <motion.path
        d={pointing === "down" ? "M6 9 L12 15 L18 9" : "M9 6 L15 12 L9 18"}
        initial={false}
        animate={{ rotate: state ? turn : 0 }}
        style={{ transformOrigin: "50% 50%" }}
        transition={reduce ? instant : springs.glide}
      />
    </Frame>
  );
}

const BELL = "M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9";
const CLAPPER = "M10.3 21a1.94 1.94 0 0 0 3.4 0";

/** Notifications on and off: turning on rings the bell from its top, the clapper lagging behind; off strikes it through. */
function BellIcon(props: Icon) {
  const reduce = useReduceMotion();
  const id = useId().replace(/[^a-zA-Z0-9-]/g, "");
  const on = !!props.state;
  const rings = useTurnOns(on);
  const ring = rings > 0 && !reduce;
  const slash = reduce ? instant : { ...springs.glide, opacity: { duration: 0.08 } };
  const slashOn = { pathLength: on ? 0 : 1, opacity: on ? 0 : 1 };
  return (
    <Frame {...props}>
      <defs>
        <mask id={`${id}-cut`} maskUnits="userSpaceOnUse" x="-4" y="-4" width="32" height="32">
          <rect x="-4" y="-4" width="32" height="32" fill="white" stroke="none" />
          <motion.path d="M3 3 L21 21" stroke="black" strokeWidth={5} initial={false} animate={slashOn} transition={slash} />
        </mask>
      </defs>
      <g mask={`url(#${id}-cut)`}>
        <motion.g key={`bell-${rings}`} style={{ transformOrigin: "50% 0%" }} animate={ring ? { rotate: [0, 16, -13, 9, -6, 3, 0] } : { rotate: 0 }} transition={{ duration: 0.9, ease: "easeOut" }}>
          <path d={BELL} />
        </motion.g>
        <motion.path key={`clapper-${rings}`} d={CLAPPER} animate={ring ? { x: [0, -2.2, 2, -1.4, 0.9, -0.4, 0] } : { x: 0 }} transition={{ duration: 0.9, ease: "easeOut", delay: 0.04 }} />
      </g>
      <motion.path d="M3 3 L21 21" initial={false} animate={slashOn} transition={slash} />
    </Frame>
  );
}

const HEART = "M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z";
const SPARKS = Array.from({ length: 7 }, (_, i) => {
  const angle = -Math.PI / 2 + (i * 2 * Math.PI) / 7;
  return { x: Math.cos(angle), y: Math.sin(angle), r: i % 2 ? 1 : 1.4 };
});

/** Like: the heart fills with a pop while a ring and a few sparks burst out once. Unliking simply empties it. */
function HeartIcon(props: Icon) {
  const reduce = useReduceMotion();
  const on = !!props.state;
  const likes = useTurnOns(on);
  const burst = likes > 0 && on && !reduce;
  return (
    <Frame {...props}>
      {burst && (
        <g key={`burst-${likes}`} stroke="none">
          <motion.circle cx={12} cy={12} fill="none" stroke="currentColor" initial={{ r: 4, strokeWidth: 3, opacity: 0.5 }} animate={{ r: 13, strokeWidth: 0, opacity: 0 }} transition={{ duration: 0.5, ease: easings.out }} />
          {SPARKS.map((spark, i) => (
            <motion.circle
              key={i}
              cx={12}
              cy={12}
              r={spark.r}
              fill="currentColor"
              initial={{ x: spark.x * 7, y: spark.y * 7, opacity: 1, scale: 1 }}
              animate={{ x: spark.x * 14, y: spark.y * 14, opacity: 0, scale: 0.3 }}
              transition={{ duration: 0.55, delay: 0.05, ease: easings.out }}
            />
          ))}
        </g>
      )}
      <motion.g key={`heart-${likes}`} style={{ transformOrigin: "50% 50%" }} animate={burst ? { scale: [0.72, 1.14, 1] } : { scale: 1 }} transition={{ duration: 0.45, ease: easings.out }}>
        <motion.path d={HEART} fill="currentColor" initial={{ fillOpacity: on && !burst ? 1 : 0 }} animate={{ fillOpacity: on ? 1 : 0 }} transition={reduce ? instant : { duration: durations.fast }} />
      </motion.g>
    </Frame>
  );
}

const ICONS: Record<IconMorphName, (props: Icon) => ReactNode> = {
  menu: MenuIcon,
  play: PlayPauseIcon,
  plus: PlusCheckIcon,
  copy: CopyCheckIcon,
  theme: SunMoonIcon,
  chevron: ChevronIcon,
  bell: BellIcon,
  heart: HeartIcon,
};

/**
 * Icons that morph between two states instead of swapping: lines turn and slide into place, shapes reshape their
 * outlines, the bell rings when it turns on and the heart bursts when liked. Every morph rides an interruptible
 * spring, so quick toggles reverse from wherever the icon is. The icon is decorative: put it in a button that carries
 * the name and `aria-pressed` or `aria-expanded`.
 */
export function IconMorph({ name, ...props }: IconMorphProps) {
  const Icon = ICONS[name];
  return <Icon {...props} />;
}
