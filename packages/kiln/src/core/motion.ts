/**
 * Kiln motion tokens for `motion/react`.
 *
 * Springs move things; short tweens fade colour and opacity. Most transitions should settle within
 * 300 ms. Components read these instead of writing physics inline, so the feel of the whole kit can
 * be tuned here.
 */

export const springs = {
  /** The default for things that move: indicators, panels, rows, layout changes. */
  glide: { type: "spring", stiffness: 420, damping: 34 },
  /** Small parts that pop: icons, checkmarks, badges, the switch thumb. */
  snap: { type: "spring", stiffness: 520, damping: 34 },
  /** A visible overshoot for moments that should draw the eye (a bell, a new count). */
  wobble: { type: "spring", stiffness: 600, damping: 18 },
} as const;

/** Tween durations in seconds (mirrors --kiln-duration-* in tokens.css). */
export const durations = {
  instant: 0.1,
  fast: 0.15,
  base: 0.2,
  slow: 0.3,
} as const;

/** Cubic-bezier curves (mirrors --kiln-ease-* in tokens.css). */
export const easings = {
  out: [0.22, 1, 0.36, 1],
  inOut: [0.65, 0, 0.35, 1],
} as const;

export type SpringName = keyof typeof springs;
