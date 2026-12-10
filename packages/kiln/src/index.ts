// @kiln/ui: the shared core that every theme builds on. Components live in theme entry points, for example
//   import { Button } from "@kiln/ui/porcelain";
// Run `npx kiln themes` or read llms.txt in this package to see the themes and what each one holds.
export { useReduceMotion } from "./core/use-reduce-motion.js";
export { springs, durations, easings, type SpringName } from "./core/motion.js";
