// The axe run every playground test uses: the WCAG 2.2 A and AA rules, so tests ask for the same thing.
// - Colour contrast is off: jsdom can't compute colours. scripts/check-contrast.mjs checks the token pairs instead.
// - Floating UI's focus guards are left out. They are empty 1 px spans that pass focus on as soon as they get it.
//   Where navigator.vendor is Apple (Safari, and jsdom, which claims to be Safari), Floating UI gives them
//   role="button" without a name on purpose, because VoiceOver's cursor only fires focus on buttons.
import axe from "axe-core";

/** axe's violations under `root`, one line each, so `expect(...).toEqual([])` shows what failed. */
export async function violations(root: Element = document.body, exclude: string[] = []): Promise<string[]> {
  const context = { include: [root], exclude: ["[data-floating-ui-focus-guard]", ...exclude].map((selector) => [selector]) };
  const result = await axe.run(context as axe.ElementContext, {
    runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
    rules: { "color-contrast": { enabled: false } },
  });
  return result.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(" ")).join(", ")})`);
}
