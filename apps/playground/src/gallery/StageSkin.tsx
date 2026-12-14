import type { ReactNode } from "react";
import { GlassSurfaces } from "@kiln/ui/glass";

/**
 * What a stage's components wear beyond CSS. Liquid Glass's demos are Porcelain's (the theme re-exports them), so a
 * Glass stage puts GlassSurfaces around its preview: Button, IconButton, Card and the panels of Dropdown menu, Context
 * menu, Popover and Dialog inside it (portalled panels too, as the skin travels through React context), blocks included,
 * then draw the theme's WebGL glass. The shell around the stage stays Porcelain and never wears it.
 */
export function StageSkin({ theme, children }: { theme: string; children: ReactNode }) {
  return theme === "glass" ? <GlassSurfaces>{children}</GlassSurfaces> : <>{children}</>;
}
