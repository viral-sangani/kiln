import { useId } from "react";

/**
 * Kiln's mark: a stem, and two arms whose curved inner edges meet in a point just short of it. The paths are drawn in
 * a 129.1 x 98 box and match apps/playground/public/kiln-mark.svg and favicon.svg; change all three together.
 */
const KILN_MARK_PATH =
  "M0 0H33.3V98H0Z" +
  "M80.5 0H129.1V34.1C123.15 40.48 79.32 47.34 40.3 48.7C63.23 41.92 80.5 25.62 80.5 0Z" +
  "M80.5 98H129.1V64.5C122.11 57.84 78.46 50.2 41.3 50.2C63.24 55.24 80.5 73.81 80.5 98Z";

/**
 * The mark in white on its fired-clay tile, as the favicon draws it. The colours are the brand's own, the same in
 * Light and Dark, so they are fixed values rather than theme tokens. Decorative: the link or text beside it carries the name.
 */
export function KilnLogo({ className = "" }: { className?: string }) {
  // Ids must be unique on the page and safe inside url(#...); React's useId has colons, so keep only the word part.
  const id = `kiln-logo-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <svg viewBox="0 0 168 168" aria-hidden focusable="false" className={className}>
      <defs>
        <linearGradient id={`${id}-clay`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#c96a53" />
          <stop offset=".5" stopColor="#9a4430" />
          <stop offset="1" stopColor="#5a2315" />
        </linearGradient>
        <clipPath id={`${id}-tile`}>
          <rect width="168" height="168" rx="38" />
        </clipPath>
        <filter id={`${id}-grain`} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves={2} seed={7} stitchTiles="stitch" />
          <feColorMatrix values="0 0 0 0 1  0 0 0 0 .92  0 0 0 0 .86  0 0 0 -1.6 1.05" />
        </filter>
      </defs>
      <g clipPath={`url(#${id}-tile)`}>
        <rect width="168" height="168" fill={`url(#${id}-clay)`} />
        <rect width="168" height="168" filter={`url(#${id}-grain)`} opacity=".24" />
      </g>
      <path fill="#fff" transform="translate(19.45 35)" d={KILN_MARK_PATH} />
    </svg>
  );
}
