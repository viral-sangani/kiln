// The axe run every playground test uses: the WCAG 2.2 A and AA rules, so tests ask for the same thing.
// - Colour contrast is off: jsdom can't compute colours. scripts/check-contrast.mjs checks the token pairs instead.
// - Floating UI's focus guards are left out. They are empty 1 px spans that pass focus on as soon as they get it.
//   Where navigator.vendor is Apple (Safari, and jsdom, which claims to be Safari), Floating UI gives them
//   role="button" without a name on purpose, because VoiceOver's cursor only fires focus on buttons.
import axe from "axe-core";

/** The rules that parts which each pass alone can break together: an id used twice, a label or reference that lands on another part. */
export const BETWEEN_PARTS = ["duplicate-id-aria", "aria-valid-attr-value", "form-field-multiple-labels", "label", "frame-title-unique"];

/** axe's violations under `root`, one line each, so `expect(...).toEqual([])` shows what failed. `only` runs just those rules. */
export async function violations(root: Element = document.body, exclude: string[] = [], only?: string[]): Promise<string[]> {
  const context = { include: [root], exclude: ["[data-floating-ui-focus-guard]", ...exclude].map((selector) => [selector]) };
  const result = await axe.run(context as axe.ElementContext, {
    ...(only
      ? { runOnly: { type: "rule", values: only } }
      : { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, rules: { "color-contrast": { enabled: false } } }),
  });
  return result.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(" ")).join(", ")})`);
}
