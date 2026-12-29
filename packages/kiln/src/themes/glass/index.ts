// @kilnui/react/glass: every Liquid Glass component, one module each, so importing a few names bundles only those.
// The components are Porcelain's, with the same names and props, worn in glass by this theme's tokens.css and
// material.css; switching a project between the two themes means changing the import path and the stylesheet.
// GlassSurfaces enables WebGL on controls, lenses, cards and overlays. Import blocks from
// "@kilnui/react/glass/blocks" and the stylesheet from "@kilnui/react/glass/styles.css".
export * from "./components/index.js";
export { GlassSurfaces, type GlassSurfacesProps } from "./liquid/surfaces.js";
