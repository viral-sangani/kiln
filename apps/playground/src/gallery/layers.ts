import type { Demo } from "../demos";
import assignments from "../demos/layers.json";

/** The gallery and search use the same layer for a demo in every theme. */
const LAYERS = [
  { id: "primitive", label: "Primitive", plural: "Primitives", summary: "reusable controls and elements" },
  { id: "recipe", label: "Recipe", plural: "Recipes", summary: "components for specific tasks and effects" },
  { id: "block", label: "Block", plural: "Blocks", summary: "complete page sections and screens" },
] as const;

const byDemo: Record<string, string> = assignments;

export function layerOf(demo: Pick<Demo, "category" | "slug">) {
  const id = byDemo[`${demo.category}/${demo.slug}`];
  return LAYERS.find((layer) => layer.id === id)!;
}

/** Only the layers represented in this list, each in the original catalog order. */
export function layersIn(demos: readonly Demo[]) {
  return LAYERS.map((layer) => ({ ...layer, demos: demos.filter((demo) => layerOf(demo) === layer) })).filter((layer) => layer.demos.length);
}
