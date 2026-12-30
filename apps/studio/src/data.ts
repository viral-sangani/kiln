import meta from "../.cache/themes.json";
import { namesOf, titleOf, letter, type Project, type Revision } from "./model";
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
      ". Append all source chunks using next as start until null. Follow the approved decisions and use its parts for individual sections. Connect real data and compare desktop and phone screenshots in Studio. Check keyboard and reduced motion. Wait for permission before deploying."
    );
  return (
    "Use kiln_board for " +
    p.key +
    " (" +
    name +
    ") with guide enabled. " +
    (p.pick.length
      ? "Selected layouts include " +
        p.pick.map((i) => letter(i) + " (" + namesOf(p)[i] + ")").join(" and ") +
        ". "
      : "") +
    (p.task?.status === "waiting" || p.task?.status === "acknowledged"
      ? "Read request " + p.task.id + ", acknowledge it and submit the requested designs with kiln_publish."
      : namesOf(p).length
        ? "Explore a revision of " + titleOf(p) + " including unresolved comments. " + p.request
        : "Use kiln_publish to explore eight distinct layouts with the same sample data in " +
          themeName(p.design.theme) +
          ". " +
          p.request) +
    " Respect locks and open review notes. Publish in batches and share the returned board URL. Use kiln_wait_for_review with the latest seq while I review. Keep the originals. Wait for explicit approval before changing code or deploying."
  );
}
