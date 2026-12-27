// @kiln/ui: the shared core that every theme builds on. Components live in theme entry points, for example
//   import { Button } from "@kiln/ui/porcelain";   // or "@kiln/ui/glass": same names, another look
// Run the package's CLI (`pnpm exec kiln themes` in a project) or read llms.txt in this package to see the themes.
export { useReduceMotion } from "./core/use-reduce-motion.js";
export { springs, durations, easings, type SpringName } from "./core/motion.js";
export { claimEscape, layerHost, useLayerHost, type LayerHost } from "./core/layer.js";
export { useLayerDismiss } from "./core/layer-dismiss.js";
export { LayerContainer, type LayerContainerProps } from "./core/layer-container.js";
