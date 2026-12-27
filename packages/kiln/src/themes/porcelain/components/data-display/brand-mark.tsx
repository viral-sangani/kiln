/*!
 * Kiln · Porcelain · Brand mark
 * Ported from UI Stacks (https://github.com/nazmijavier/uistacks), components/data-display/brand-mark.tsx @ 71248f2.
 * Copyright (c) 2026 UI Stacks (Meya Lab). MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: design tokens and theme utilities, the shared reduced-motion hook, motion tokens.
 */
"use client";

import { createContext, useContext, type ComponentProps, type ReactNode } from "react";

/**
 * A company or tool's mark in sample data and UI (a connector, a merchant, a sender, an agent's model).
 * Kiln ships no brand logo files: pass the logo you are allowed to use as `logo`, or give your app a
 * <BrandLogoProvider logos={…}> once and every <BrandMark name="…"> finds its own. Without one it shows a quiet tile
 * with the name's first letter, so nothing looks broken before you add your logos.
 */

/** A logo by brand name: a node, or a function that draws it at the requested size. */
export type BrandLogoEntry = ReactNode | ((size: number) => ReactNode);
export type BrandLogoMap = Record<string, BrandLogoEntry>;

const BrandLogoContext = createContext<BrandLogoMap>({});

/** Names match case- and space-insensitively: "Google Drive", "google-drive" and "googledrive" are one key. */
export const brandKey = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, "");

/** `inherit` (default true) adds to the logos of an outer provider; false starts from none. */
export function BrandLogoProvider({ logos, inherit = true, children }: { logos: BrandLogoMap; inherit?: boolean; children: ReactNode }) {
  const parent = useContext(BrandLogoContext);
  const own: BrandLogoMap = {};
  for (const [k, v] of Object.entries(logos)) own[brandKey(k)] = v;
  return <BrandLogoContext.Provider value={inherit ? { ...parent, ...own } : own}>{children}</BrandLogoContext.Provider>;
}

/** The logo for a name from the nearest provider, or undefined. */
export function useBrandLogo(name: string, size: number): ReactNode | undefined {
  const map = useContext(BrandLogoContext);
  const entry = map[brandKey(name)];
  if (entry === undefined) return undefined;
  return typeof entry === "function" ? entry(size) : entry;
}

export interface BrandMarkProps extends Omit<ComponentProps<"span">, "children"> {
  /** The brand, e.g. "Stripe". Also the accessible name when `decorative` is false. */
  name: string;
  /** Your logo for this brand. Overrides the provider. */
  logo?: ReactNode;
  /** Glyph size in px (default 16). */
  size?: number;
  /** "glyph": the mark alone. "tile": the mark on a white rounded tile (an app icon), the tile `size * 1.75` px. */
  variant?: "glyph" | "tile";
  /** Round tile or letter instead of rounded square. */
  round?: boolean;
  /** Hidden from assistive tech when the name is already written next to it (default true). */
  decorative?: boolean;
  className?: string;
}

export function BrandMark({ name, logo, size = 16, variant = "glyph", round = false, decorative = true, className = "", style, ...rest }: BrandMarkProps) {
  const fromProvider = useBrandLogo(name, size);
  const mark = logo ?? fromProvider;
  const a11y = decorative ? { "aria-hidden": true as const } : { role: "img" as const, "aria-label": name };
  const letter = (name.trim()[0] ?? "?").toUpperCase();

  if (variant === "tile") {
    const box = Math.round(size * 1.75);
    return (
      <span
        {...a11y}
        {...rest}
        style={{ width: box, height: box, borderRadius: round ? 9999 : Math.round(box * 0.28), ...style }}
        className={`relative grid shrink-0 place-items-center overflow-hidden bg-white text-[#18181b] shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--kiln-shade)_8%,transparent)] ${className}`}
      >
        {mark ?? (
          <span className="font-medium leading-none" style={{ fontSize: Math.round(size * 0.8) }}>
            {letter}
          </span>
        )}
      </span>
    );
  }

  if (mark) {
    return (
      <span {...a11y} {...rest} className={`inline-grid shrink-0 place-items-center ${className}`} style={{ width: size, height: size, ...style }}>
        {mark}
      </span>
    );
  }
  return (
    <span
      {...a11y}
      {...rest}
      style={{ width: size, height: size, borderRadius: round ? 9999 : Math.max(3, Math.round(size * 0.28)), fontSize: Math.round(size * 0.62), ...style }}
      className={`inline-grid shrink-0 place-items-center bg-tint font-medium leading-none text-ink-muted ${className}`}
    >
      {letter}
    </span>
  );
}
