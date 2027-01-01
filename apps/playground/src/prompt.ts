import { CATEGORIES, THEMES, type ThemeDemos } from "./demos";
import { LATEST, REPO, installCommand } from "./install";
import { SITE } from "./gallery/head";

/*
 * The prompt the overview's "Copy prompt" button hands to any coding agent or chat model. Paste it, write the need under
 * it, and the model finds the Kiln component or block that fits, in the project's theme. It has to work for a model with
 * a shell, with only web access, or with neither, so it ends with every slug, generated from the demos on show.
 * Its commands and URLs repeat packages/kiln/README.md and bin/kiln.mjs: change them together.
 *
 * The copy online can be behind or ahead of the project's, so the prompt never promises that a theme, a page or a
 * slug is there.
 */

/** "Porcelain (`porcelain`) and Liquid Glass (`glass`)". */
const themeList = () => {
  const names = THEMES.map((t) => `${t.meta.name} (\`${t.id}\`)`);
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0]!;
};

/** One "category: slug, slug" line for each category that has any of these demos. */
const slugLines = (demos: ThemeDemos["demos"]) =>
  CATEGORIES.flatMap(({ id }) => {
    const slugs = demos.filter((d) => d.category === id).map((d) => d.slug);
    return slugs.length ? [`- ${id}: ${slugs.join(", ")}`] : [];
  }).join("\n");

/** The prompt for finding, then building with, the pieces of one theme. */
export const kilnPrompt = ({ id, meta, demos }: Pick<ThemeDemos, "id" | "meta" | "demos">) => {
  const components = demos.filter((d) => d.category !== "blocks");
  const blocks = demos.filter((d) => d.category === "blocks");
  // A theme that wears the first theme's components shows the very same demos, so either one's page documents both.
  const base = THEMES[0]!;
  const shared = id !== base.id && demos.every((demo, i) => demo === base.demos[i]);

  return `Find the Kiln component or block that best fits "My need" at the end of this message. Kiln (\`@kilnui/react\`) is an open source React component kit for React 19 and Tailwind CSS 4: ${REPO}

Recommend only, unless I ask you to build or change something: until then, do not install anything or edit any file. If "My need" is empty, ask me for it.

## Theme

Use the project's own theme: \`"kiln": { "theme" }\` in its package.json, or the theme its \`@kilnui/react/…\` imports name. Otherwise use ${meta.name} (\`${id}\`). Kiln's themes are ${themeList()}; a project uses one. If the project's theme is not \`${id}\`, put its id wherever \`${id}\` appears below. Never switch a project's theme without asking.

## 1. Search by need

Work out the job, data, interaction and constraints. Search for those in a few short phrases with synonyms like "searchable select" and "autocomplete". Use \`--layer primitive\` for reusable controls, \`--layer recipe\` for a specific task or effect and \`--layer block\` for a whole section.

Use the first of these you can:

1. In projects with node_modules/@kilnui/react, use the installed CLI (\`pnpm exec kiln\`, \`npx --no -- kiln\`, \`yarn kiln\` or \`bun run kiln\`), or read its llms.txt and catalog/${id}/README.md. Follow that index to the shared or theme-specific API page.
2. With Node, the newest release's CLI, without installing it: \`npx -y ${LATEST}\` followed by the command. With npm 12, add \`--allow-remote=root\` after \`npx -y\` for this download and the install command below.
3. On the web, read ${SITE}/llms.txt and ${SITE}/catalog/${id}/<slug>.md.
4. None of these: shortlist from the inventory below, then ask me to paste the page of your first choice.

The commands, after whichever CLI you use:

    kiln search "searchable select" --theme ${id}
    kiln show combobox --theme ${id}

If a theme, page or slug is missing, say so and ask me; do not reconstruct it.${
    shared
      ? ` ${meta.name} has ${base.meta.name}'s components, with the same names and props: if its page is missing but the same slug's ${base.meta.name} page exists, take the API from that and keep the imports on \`@kilnui/react/${id}\`.`
      : ""
  }

Kiln comes from its GitHub releases, not from npm: never install \`@kilnui/react\` or \`kiln\` from a registry, and never run a bare \`npx kiln\`, which can download and run an unrelated package.

## 2. Check before you choose

Read the pages of the two or three closest candidates, and hold each summary, example, props and types against every constraint. Use only exports and props written there. "Only loose matches" from the CLI means try other words. If nothing fits, say Kiln lacks it instead of forcing a match.

## 3. Answer briefly

- **Pick:** name, slug, component or block, and why it fits. Add a runner-up only if the choice depends on something you cannot tell.
- **Import:** from \`@kilnui/react/${id}\`, or \`@kilnui/react/${id}/blocks\` for a block.
- **Usage:** a short snippet adapted from the page's example to my need, with the props that matter.
- **Gaps:** what Kiln does not cover.
- **Checked against:** the command, file or URL you read. If you could not read the item's page, write "unverified", name candidates only, and give no props or code.

## 4. Only when I ask you to build

If node_modules/@kilnui/react is missing, run this in the folder whose package.json renders the UI:

    ${installCommand({ id })}

It installs Kiln with the project's package manager, pinned to that release, sets up Tailwind CSS 4 in a Vite or Next.js app that lacks it, imports the theme's stylesheet, and adds notes for agents to AGENTS.md or CLAUDE.md. If it stops, it says what the project lacks, such as React 19: fix that or tell me. Fix any warning it prints.

- Use Kiln before writing your own component or adding another UI library. Build what Kiln lacks from its parts and tokens.
- \`springs\` and \`useReduceMotion\` come from \`@kilnui/react\`.${
    meta.wrapper
      ? `
- ${meta.name}'s WebGL glass needs one wrapper, once, at the app root (Next.js: around {children} in app/layout.tsx): \`import { ${meta.wrapper} } from "@kilnui/react/${id}";\` then \`<${meta.wrapper}>…</${meta.wrapper}>\`, with \`bg-page text-ink min-h-dvh\` on <body> so the glass has light to bend. The install command does not add it. Without it there is only the CSS look.`
      : ""
  }
- Style your own markup with Kiln's token utilities (\`bg-page\`, \`bg-panel\`, \`text-ink\`, \`text-ink-muted\`, \`border-line\`, \`rounded-panel\`, \`shadow-resting\`), never hex, rgb or Tailwind palette colours. \`kiln tokens --theme ${id}\` has the full rules.
- Dark mode is the \`dark\` class on <html>.
- Keep full keyboard support, visible focus, WCAG 2.2 AA contrast and reduced motion.
- Finish with the project's typecheck and build, and check the screens in Light and Dark at desktop and phone widths.

## Inventory

All ${demos.length} slugs (${components.length} components, ${blocks.length} blocks), by category. It is for shortlisting: a name does not prove behaviour, and an older copy of Kiln may lack some.

Components, from \`@kilnui/react/${id}\`:
${slugLines(components)}

Blocks, from \`@kilnui/react/${id}/blocks\`:
${blocks.map((d) => d.slug).join(", ")}

## My need

`;
};
