import type { ThemeDemos } from "../demos";

/*
 * Preview stages. The playground's shell is Porcelain in every theme; a theme's own look applies only where a preview
 * is. A stage is the box a preview renders in, marked data-kiln-stage="<theme>": the theme's tokens and material are
 * scoped to it (src/styles/scope-css.ts). A Liquid Glass preview stands on a photograph in both modes and its
 * tokens follow Light and Dark (src/styles/glass.css). An original library's preview is not a stage.
 *
 * Layers a preview opens (menus, popovers, tooltips, dialogs, toasts) mount inside it: every preview is a
 * LayerContainer (Live.tsx, core/layer-container.tsx), so they are inside the stage, wear its theme and stay in its box.
 * A layer the shell opens (the search palette) mounts in <body>, outside every stage, and stays Porcelain.
 */

/**
 * The attributes that make an element a stage for `theme`. Spread them on the preview's box. `follow` is for a stage
 * that shows the theme's values rather than a demo (the Tokens page): it follows Light and Dark on every theme.
 */
export const stageProps = (theme: ThemeDemos | string, follow?: "follow") => ({
  "data-kiln-stage": typeof theme === "string" ? theme : theme.id,
  ...(follow && { "data-kiln-stage-mode": follow }),
});

/** The class on a layer the shell opens (the search palette), which belongs to no stage. */
export const SHELL_LAYER = "kiln-shell-layer";
