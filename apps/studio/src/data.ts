import meta from "../.cache/themes.json";
import { alternative, finalIds, keyOf, namesOf, titleOf, letter, type Project, type Revision } from "./model";
export * from "./model";

export const themes = meta.themes;
export const themeName = (id: string) => themes.find((t) => t.id === id)?.name ?? id;
export function previewDesign(design: Revision["design"]) {
  return themes.some((t) => t.id === design.theme) ? design : { ...design, theme: "porcelain" };
}
export function displayName(p: Project) {
  return p.screen === "Overview" && p.name !== p.agent ? p.name : p.screen;
}
export function canvasDesign(p: Project, index: number) {
  const revision = p.versions.find((v) => v.id === finalIds(p)[index]);
  if (revision) return previewDesign(revision.design);
  return p.design.primary === index ? p.design : alternative(p, index);
}
export function threadsAt(p: Project, index: number) {
  const id = keyOf(canvasDesign(p, index));
  return id === keyOf(p.design) ? p.draftThreads : (p.notes[id] ?? {});
}
export function openThreads(p: Project) {
  return namesOf(p).flatMap((_, index) =>
    Object.entries(threadsAt(p, index))
      .filter(([, t]) => !t.resolved && t.comments.some((c) => !c.deleted))
      .map(([region, thread]) => ({ index, region, thread })),
  );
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
      ". Append all source chunks using next as start until null. Follow the approved decisions and use its parts for individual sections. Connect real data and check desktop and phone layouts against the approved design. Check keyboard and reduced motion. Wait for permission before deploying."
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
