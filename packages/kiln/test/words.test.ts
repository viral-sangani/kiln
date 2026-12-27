// Every word a component writes itself can be replaced: it is a `labels` entry or a prop's default, never a string in the
// markup. This reads the source of each component and block and lists the English it finds anywhere else: text in JSX,
// spoken attributes (aria-label, title, placeholder ...) and sentences built in code, such as announcements.
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseAst } from "rolldown/parseAst";
import { describe, expect, it } from "vitest";

const THEME = join(dirname(fileURLToPath(import.meta.url)), "../src/themes/porcelain");
const modules = ["components", "blocks"].flatMap((top) =>
  (readdirSync(join(THEME, top), { recursive: true }) as string[]).filter((f) => f.endsWith(".tsx")).map((f) => `${top}/${f.replaceAll("\\", "/")}`),
);

/** Attributes whose text a person sees or hears. */
const SPOKEN = new Set(["aria-label", "aria-roledescription", "aria-valuetext", "aria-description", "title", "placeholder", "alt", "label", "hint", "description", "summary", "emptyMessage", "message"]);
/** Capitalised strings that are code: keys, and DOM names compared against. */
const CODE = /^(Enter|Escape|Tab|Home|End|Page(Up|Down)?|Arrow\w*|Backspace|Delete|Shift|Control|Alt|Meta|Process|Dead|AbortError|Files|CapsLock|Space|Key[A-Z]|Digit\d|[A-Z]+|[A-Z][a-z]*[A-Z]\w*)$/;
/** A sentence, or one capitalised word: "Kept the previous shortcut", "Taken". Class names and ids are neither. */
const reads = (text: string) => {
  const s = text.trim();
  return !CODE.test(s) && !/[[\]{}=;_]|--|https?:/.test(s) && (/^[A-Z][a-z]+(['’]\w+)?([ .,:…!?]|$)/.test(s) || /^[a-z]+( [a-z]+)+[.…?!]$/.test(s));
};
const hasWord = (text: string) => /[A-Za-z]{2,}/.test(text.replace(/&\w+;/g, ""));

type Node = { type: string; start: number; [key: string]: unknown };
const isNode = (value: unknown): value is Node => Boolean(value) && typeof (value as Node).type === "string";

/** The English in one module that no prop can change, as "line: text". */
function fixedWords(file: string): string[] {
  const src = readFileSync(join(THEME, file), "utf8");
  const found: string[] = [];
  const report = (node: Node, text: string) => found.push(`${src.slice(0, node.start).split("\n").length}: ${text.trim().replace(/\s+/g, " ")}`);
  const textOf = (node: Node) =>
    node.type === "TemplateLiteral" ? (node.quasis as { value: { cooked: string } }[]).map((q) => q.value.cooked).join("…") : typeof node.value === "string" ? node.value : null;

  const replaceable = new Set<string>();
  const collect = (value: unknown): void => {
    if (Array.isArray(value)) return value.forEach(collect);
    if (!isNode(value)) return;
    if (value.type === "AssignmentPattern" && isNode(value.right) && value.right.type === "Identifier") replaceable.add(String(value.right.name));
    for (const key in value) if (typeof value[key] === "object") collect(value[key]);
  };

  /** `shown`: the string goes to a person as it is, so any word counts, not only one that reads like a sentence. */
  const walk = (value: unknown, shown: boolean): void => {
    if (Array.isArray(value)) return value.forEach((v) => walk(v, shown));
    if (!isNode(value)) return;
    const node = value;
    if (/^(TS|Import)/.test(node.type) && !["TSAsExpression", "TSSatisfiesExpression", "TSNonNullExpression"].includes(node.type)) return;
    switch (node.type) {
      case "ExportNamedDeclaration":
      case "ExportAllDeclaration":
        return walk(node.declaration, false);
      case "JSXText":
        if (hasWord(String(node.value))) report(node, String(node.value));
        return;
      case "Literal":
      case "TemplateLiteral": {
        const text = textOf(node);
        if (text !== null && (shown ? hasWord(text.replaceAll("…", " ")) : reads(text))) report(node, text);
        return walk(node.expressions, false);
      }
      case "JSXAttribute": {
        const name = (node.name as { name?: unknown }).name;
        if (typeof name === "string" && SPOKEN.has(name)) return walk(node.value, true);
        // Any other attribute: only code inside it, not its own string (className, d, role ...).
        return isNode(node.value) && node.value.type === "Literal" ? undefined : walk(node.value, false);
      }
      // Text put straight into the page. Element attributes above decide for themselves.
      case "JSXElement":
      case "JSXFragment":
        walk((node.openingElement as Node | undefined)?.attributes, false);
        return (node.children as Node[]).forEach((child) => walk(child, true));
      case "JSXExpressionContainer":
        return walk(node.expression, shown);
      case "ConditionalExpression":
        walk(node.test, false);
        return walk([node.consequent, node.alternate], shown);
      case "LogicalExpression":
        walk(node.left, node.operator !== "&&" && shown);
        return walk(node.right, shown);
      case "BinaryExpression":
        return walk([node.left, node.right], shown && node.operator === "+");
      // What a caller can replace: a parameter's default, a constant that is one (`options = REACTION_PICKER_OPTIONS`),
      // or an object of labels.
      case "AssignmentPattern":
        return isNode(node.right) && /^(Literal|TemplateLiteral|Array|Object|Conditional)/.test(node.right.type) ? undefined : walk(node.right, false);
      case "VariableDeclarator": {
        const id = node.id as Node & { name?: string; typeAnnotation?: Node };
        const type = id.typeAnnotation ? src.slice(id.typeAnnotation.start, (id.typeAnnotation as unknown as { end: number }).end) : "";
        if (/labels$/i.test(id.name ?? "") || /Labels\b/.test(type) || replaceable.has(id.name ?? "")) return;
        return walk(node.init, false);
      }
      case "Property":
        return walk(node.value, false);
      case "NewExpression":
      case "CallExpression": {
        const callee = src.slice((node.callee as Node).start, (node.callee as unknown as { end: number }).end);
        if (/Error$|^console\./.test(callee)) return;
        break;
      }
      case "SwitchCase":
        return walk(node.consequent, false);
    }
    for (const key in node) if (key !== "type" && typeof node[key] === "object") walk(node[key], false);
  };

  const { body } = parseAst(src, { lang: "tsx" }, file) as unknown as { body: Node[] };
  collect(body);
  walk(body, false);
  return found;
}

/** Modules whose words are still being moved into `labels`. Take a module off the list once it is done. */
const PENDING = new Set([
  // 1: controls, AI, charts
  "components/actions/clap-button.tsx",
  "components/actions/confirm-button.tsx",
  "components/actions/icon-toggle.tsx",
  "components/actions/share-button.tsx",
  "components/actions/slide-to-confirm.tsx",
  "components/ai-agents/agent-activity.tsx",
  "components/ai-agents/file-diff.tsx",
  "components/ai-agents/todo-list.tsx",
  "components/ai-chat/context-meter.tsx",
  "components/ai-chat/generation-progress.tsx",
  "components/ai-chat/image-generation.tsx",
  "components/ai-chat/message-list.tsx",
  "components/ai-chat/prompt-input.tsx",
  "components/ai-chat/reasoning.tsx",
  "components/ai-chat/voice-orb.tsx",
  "components/charts/composition-chart.tsx",
  "components/charts/slope-chart.tsx",
  "components/charts/status-bar.tsx",
  "components/choice/arc-picker.tsx",
  "components/choice/billing-toggle.tsx",
  "components/choice/color-picker.tsx",
  "components/choice/filter-chips.tsx",
  "components/choice/poll.tsx",
  "components/choice/ruler-slider.tsx",
  "components/choice/slider.tsx",
  "components/choice/step-slider.tsx",
  "components/choice/switch.tsx",
  "components/choice/theme-toggle.tsx",
  "components/choice/wheel-picker.tsx",
  "components/feedback/priority-icon.tsx",
  "components/feedback/skeleton.tsx",
  "components/feedback/status-icon.tsx",
  "components/marketing/announcement-bar.tsx",
  "components/navigation/resizable-panels.tsx",
  "components/navigation/sidebar.tsx",
  "components/navigation/user-menu.tsx",
  "components/overlays/command-palette.tsx",
  "components/overlays/dropdown-menu.tsx",
  "components/overlays/lightbox.tsx",
  // 2: data display, text entry
  "components/data-display/audio-player.tsx",
  "components/data-display/bracket.tsx",
  "components/data-display/card-folder.tsx",
  "components/data-display/carousel.tsx",
  "components/data-display/code-block.tsx",
  "components/data-display/filter-toolbar.tsx",
  "components/data-display/kbd.tsx",
  "components/data-display/leaderboard.tsx",
  "components/data-display/masonry.tsx",
  "components/data-display/project-folder.tsx",
  "components/data-display/qr-code.tsx",
  "components/data-display/seat-map.tsx",
  "components/data-display/swipe-deck.tsx",
  "components/data-display/timeline.tsx",
  "components/data-display/usage-meter.tsx",
  "components/text-entry/mention-input.tsx",
  "components/text-entry/morphing-search.tsx",
  "components/text-entry/rich-text-editor.tsx",
  "components/text-entry/scrub-input.tsx",
  "components/text-entry/search-input.tsx",
  "components/text-entry/shortcut-recorder.tsx",
  "components/text-entry/signature-pad.tsx",
  // 3: calendars
  "blocks/appointment-calendar.tsx",
  "blocks/planner-calendar.tsx",
  // 4: boards and tables
  "blocks/dispatch-board.tsx",
  "blocks/week-dashboard.tsx",
  "blocks/task-table.tsx",
  // 5: records and profiles
  "blocks/contact-record.tsx",
  "blocks/company-record.tsx",
  "blocks/designer-profile.tsx",
  "blocks/social-dashboard.tsx",
  // 6: sign-in, settings, shells
  "blocks/sign-in.tsx",
  "blocks/sign-up.tsx",
  "blocks/workspace-sign-up.tsx",
  "blocks/passwordless-sign-in.tsx",
  "blocks/appearance-settings.tsx",
  "blocks/contact-section.tsx",
  "blocks/app-shell.tsx",
  "blocks/workspace-sidebar.tsx",
  "blocks/dual-sidebar.tsx",
  // 7: the other blocks
  "blocks/analytics-dashboard.tsx",
  "blocks/balance-card.tsx",
  "blocks/blog-grid.tsx",
  "blocks/build-health.tsx",
  "blocks/changelog-feed.tsx",
  "blocks/chat-panel.tsx",
  "blocks/command-hero.tsx",
  "blocks/comparison-table.tsx",
  "blocks/data-tests.tsx",
  "blocks/error-budget.tsx",
  "blocks/faq-section.tsx",
  "blocks/hero-section.tsx",
  "blocks/not-found.tsx",
  "blocks/page-header.tsx",
  "blocks/plan-comparison.tsx",
  "blocks/profit-and-loss.tsx",
  "blocks/prompt-cache.tsx",
  "blocks/records-table.tsx",
  "blocks/revenue-card.tsx",
  "blocks/site-footer.tsx",
  "blocks/site-header.tsx",
  "blocks/top-customers.tsx",
  "blocks/trends-card.tsx",
]);

describe("the words a component writes itself", () => {
  it.each(modules.filter((file) => !PENDING.has(file)))("%s: all in labels or props", (file) => {
    expect(fixedWords(file)).toEqual([]);
  });

  it("lists as pending only modules that are", () => {
    expect([...PENDING].filter((file) => !modules.includes(file) || fixedWords(file).length === 0)).toEqual([]);
  });
});
