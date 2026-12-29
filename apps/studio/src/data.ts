import meta from "../.cache/themes.json";
import { namesOf, titleOf, type Project, type Revision } from "./model";
export * from "./model";

export const themes = meta.themes;
export const themeName = (id: string) => themes.find((t) => t.id === id)?.name ?? id;
export function previewDesign(design: Revision["design"]) {
  return themes.some((t) => t.id === design.theme) ? design : { ...design, theme: "porcelain" };
}
export function promptFor(p: Project, r?: Revision) {
  const name = p.name + " / " + p.screen;
  if (r)
    return (
      "Use kiln_handoff for board " +
      p.key +
      ", revision " +
      r.id +
      " of " +
      name +
      ". Implement that approved TSX with " +
      themeName(r.design.theme) +
      " in Kiln " +
      r.sdk +
      ". Replace fixture data with real integrations. Check desktop, phone, keyboard and reduced motion."
    );
  return (
    "Use kiln_board for " +
    p.key +
    " (" +
    name +
    "). " +
    (p.task?.status === "waiting" || p.task?.status === "acknowledged"
      ? "Read request " + p.task.id + ", acknowledge it and submit the requested designs with kiln_publish."
      : namesOf(p).length
        ? "Explore a revision of " + titleOf(p) + " including unresolved comments. " + p.request
        : "Use kiln_publish to explore eight distinct layouts with the same sample data in " +
          themeName(p.design.theme) +
          ". " +
          p.request) +
    " Keep the originals. Wait for my approval before making any code changes."
  );
}
