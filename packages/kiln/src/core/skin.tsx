"use client";

import { createContext, useContext, type ReactNode } from "react";

/*
 * Skins: a theme's own material, drawn inside a shared component. Most themes restyle the shared components with
 * tokens alone. A theme whose material is drawn rather than styled (Liquid Glass, whose glass is a WebGL canvas that
 * bends the backdrop) provides a Skin; the components that wear one (Button, IconButton, Card, and the floating
 * surfaces of Dropdown menu, Popover and Dialog) ask it for a layer to render as their first child, plus the attributes
 * their root needs. With no Skin above them they render as before.
 */

/**
 * The components that can wear a skin, and the look each asks for: a Button's or Card's variant, "float" for a
 * dropdown menu's panel, "panel" for a popover's and a dialog's.
 */
export type SkinPart = "button" | "icon-button" | "card" | "menu" | "popover" | "dialog";

export interface SkinLayer {
  /** Rendered as the component root's first child. */
  layer: ReactNode;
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
  wear(part: SkinPart, look: string, options: { disabled: boolean }): SkinLayer | null;
}

export const SkinContext = createContext<Skin | null>(null);

/** The skin layer for a part, or null when no theme above provides one for this look. */
export function useSkin(part: SkinPart, look: string, disabled = false): SkinLayer | null {
  const skin = useContext(SkinContext);
  return skin ? skin.wear(part, look, { disabled }) : null;
}
