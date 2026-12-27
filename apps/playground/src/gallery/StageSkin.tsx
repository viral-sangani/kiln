import { lazy, type ComponentType, type ReactNode } from "react";
import { themeOf } from "../demos";

type Skin = ComponentType<{ children: ReactNode }>;

/**
 * What a stage's components wear beyond Porcelain, by theme. It loads, with the theme's stylesheet, the first time a
 * stage in that theme shows. Liquid Glass's demos are Porcelain's (the theme re-exports them), so a Glass stage puts
 * GlassSurfaces around its preview: Button, IconButton, Card and the panels of Dropdown menu, Context menu, Popover and
 * Dialog inside it (portalled panels too, as the skin travels through React context), blocks included, then draw the
 * theme's WebGL glass. The shell around the stage stays Porcelain and never wears it.
 */
const SKINS: Record<string, Skin> = {
  glass: lazy(async () => {
    const [skin] = await Promise.all([import("./glass-surfaces"), themeOf("glass").stylesheet?.()]);
    return skin;
  }),
};

/** Dresses a stage's contents in its theme. Suspends while the theme loads, so render it inside a <Suspense>. */
export function StageSkin({ theme, children }: { theme: string; children: ReactNode }) {
  const Skin = SKINS[theme];
  return Skin ? <Skin>{children}</Skin> : <>{children}</>;
}
