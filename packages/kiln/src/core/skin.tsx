"use client";

import { createContext, useContext, type ReactNode } from "react";

// A skin adds material to selected surfaces without coupling shared components to a renderer.
// It follows React context through portals. Outside a provider, useSkin returns null.
export type SkinPart = "button" | "icon-button" | "card" | "menu" | "popover" | "dialog" | "field" | "group" | "track" | "lens" | "panel";

export interface SkinLayer {
  /** Rendered as the component root's first child. */
  layer: ReactNode;
  /** Optional transition for short text and icon changes inside a control. */
  swap?: (content: ReactNode) => ReactNode;
  /** Attributes for the component's root, e.g. the marker the material's runtime looks for. */
  host: Record<string, string>;
  /**
   * Call with the root when it moves without changing size: an entrance or exit transform, or a new place from its
   * positioner. A drawn material follows it until it comes to rest. Resizes and content changes need no call.
   */
  moved?: (root: Element) => void;
}

export interface Skin {
  /** The layer for one part in one look, or null to keep the component's own CSS look. */
  wear(part: SkinPart, look: string, options: { disabled: boolean; value?: string }): SkinLayer | null;
}

export const SkinContext = createContext<Skin | null>(null);

/** The skin layer for a part, or null when no theme above provides one for this look. */
export function useSkin(part: SkinPart, look: string, disabled = false, value?: string): SkinLayer | null {
  const skin = useContext(SkinContext);
  return skin ? skin.wear(part, look, { disabled, value }) : null;
}

/** Keep the material still while a list scrolls inside it. No extra element without a skin. */
export function SkinFrame({ skin, children, className }: {
  /** The layer for the outer frame. */
  skin: SkinLayer | null;
  /** The scrollable control, with its existing role and ref. */
  children: ReactNode;
  /** The frame's size, corners and fallback surface. */
  className: string;
}) {
  if (!skin) return children;
  return <div {...skin.host} className={className}>{skin.layer}{children}</div>;
}
