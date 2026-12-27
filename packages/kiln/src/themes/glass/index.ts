// @kilnui/react/glass: every Liquid Glass component, one module each, so importing a few names bundles only those.
// The components are Porcelain's, with the same names and props, worn in glass by this theme's tokens.css and
// material.css; switching a project between the two themes means changing the import path and the stylesheet.
// GlassSurfaces, rendered once around the app, makes Button, IconButton, Card and the panels of Dropdown menu, Context
// menu, Popover and Dialog draw Liquid Glass UI's WebGL2 glass (liquid/), blocks included. Larger compositions are at
// "@kilnui/react/glass/blocks"; the stylesheet is "@kilnui/react/glass/styles.css".
export * from "./components/index.js";
export { GlassSurfaces, type GlassSurfacesProps } from "./liquid/surfaces.js";
