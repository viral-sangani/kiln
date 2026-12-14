import { CATEGORIES, THEMES, type ThemeDemos } from "./demos";

/*
 * The prompt the overview's "Copy prompt" button hands to any coding agent or chat model. Paste it, write the need under
 * it, and the model finds the Kiln component or block that fits, in the project's theme. It has to work for a model with
 * a shell, with only web access, or with neither, so it ends with every slug, generated from the demos on show.
 * Its commands and URLs repeat packages/kiln/README.md and bin/kiln.mjs: change them together.
 *
 * The public GitHub copy can be behind the repo this playground was built from, so the prompt never promises that a
 * theme, a page or a slug is there.
 */

const RAW = "https://raw.githubusercontent.com/viral-sangani/kiln/main/packages/kiln";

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

  return `Find the Kiln component or block that best fits "My need" at the end of this message. Kiln (\`@kiln/ui\`) is my React component kit, for React 19 and Tailwind CSS 4. Source: https://github.com/viral-sangani/kiln

Recommend only, unless I ask you to build or change something: until then, do not install anything or edit any file. If "My need" is empty, ask me for it.

## Theme

A project's own theme comes first: \`"kiln": { "theme" }\` in its package.json, or the theme its \`@kiln/ui/…\` imports name. A project with neither gets ${meta.name} (\`${id}\`). Kiln's themes are ${themeList()}; a project uses one. If the project's theme is not \`${id}\`, put its id wherever \`${id}\` appears below. Never switch a project's theme without asking.

## 1. Search by need

First work out the job to be done, the data and interaction involved, and the constraints (one choice or many, inline or in a layer, phone or desktop, what must not change). Search with those, not with a guessed component name, in several short phrases with different synonyms: "searchable select", "autocomplete". Consider a block when the need is a whole page or page section.

Use the first source you can reach:

1. The project's Kiln, when node_modules/@kiln/ui exists: \`pnpm exec kiln\` (npm: \`npx --no -- kiln\`, Yarn: \`yarn kiln\`, Bun: \`bun run kiln\`), or read node_modules/@kiln/ui/llms.txt and node_modules/@kiln/ui/catalog/${id}/<slug>.md. This is what the code can import today.
2. A Kiln checkout on this machine: the global \`kiln\` command, or \`node <kiln-dir>/packages/kiln/bin/kiln.mjs\`. Searching needs only Node, not an install.
3. The web: the index is ${RAW}/llms.txt and one item's page is ${RAW}/catalog/${id}/<slug>.md
4. None of these: shortlist from the inventory below, then ask me to paste the output of \`kiln show <slug> --theme ${id}\` for your first choice.

With a CLI (1 or 2), in place of \`kiln\`:

    kiln search "searchable select" --theme ${id}
    kiln show combobox --theme ${id}

The GitHub copy can be older than mine. If a theme, page or slug is missing there, say so and ask me for it; do not reconstruct it.${
    shared
      ? ` ${meta.name} has ${base.meta.name}'s components, with the same names and props: if its page is missing but the same slug's ${base.meta.name} page exists, take the API from that and keep the imports on \`@kiln/ui/${id}\`.`
      : ""
  }

Kiln is not published to npm: never install \`@kiln/ui\` or \`kiln\` from a registry, and never run a bare \`npx kiln\`, which can download and run an unrelated package.

## 2. Check before you choose

Read the page of each close candidate, two or three at most, and hold its summary, example, props and types against every constraint. Use only exports and props written there (an export is not always the slug in PascalCase). "Only loose matches" from the CLI means try other words and read what it did find. If nothing fits, say Kiln lacks it instead of forcing a match.

## 3. Answer briefly

- **Pick:** name, slug, component or block, and why it fits. Add a runner-up only if the choice depends on something you cannot tell.
- **Import:** from \`@kiln/ui/${id}\`, or \`@kiln/ui/${id}/blocks\` for a block.
- **Usage:** a short snippet adapted from the page's example to my need, with the props that matter.
- **Gaps:** what Kiln does not cover.
- **Checked against:** the command, file or URL you read. If you could not read the item's page, write "unverified", name candidates only, and give no props or code.

## 4. Only when I ask you to build

If node_modules/@kiln/ui is missing, set Kiln up first. It needs Git, Node 22+ and pnpm 10. Reuse a checkout that is already on this machine, or clone one outside this project:

    git clone https://github.com/viral-sangani/kiln.git <kiln-dir>
    pnpm --dir <kiln-dir> install

Then, from the folder whose package.json renders the UI:

    node <kiln-dir>/packages/kiln/bin/kiln.mjs install ${id}

It packs Kiln into vendor/, installs it with this project's package manager, adds motion and lucide-react if missing, records the theme, imports its stylesheet after Tailwind, and adds notes for agents to AGENTS.md or CLAUDE.md. Fix any warning it prints. Commit vendor/ with the other changes, and check that .gitignore does not exclude the .tgz, because deploys install from it. If it says there is no such theme, that checkout is too old: tell me.

- Use Kiln before writing your own component or adding another UI library. If Kiln lacks something, say so, then build it from Kiln's parts and tokens.
- \`springs\` and \`useReduceMotion\` come from \`@kiln/ui\`.${
    meta.wrapper
      ? `
- ${meta.name}'s WebGL glass needs one wrapper, once, at the app root (Next.js: around {children} in app/layout.tsx): \`import { ${meta.wrapper} } from "@kiln/ui/${id}";\` then \`<${meta.wrapper}>…</${meta.wrapper}>\`, with \`bg-page text-ink min-h-dvh\` on <body> so the glass has light to bend. The install command does not add it. Without it there is only the CSS look.`
      : ""
  }
- Style your own markup with Kiln's token utilities (\`bg-page\`, \`bg-panel\`, \`text-ink\`, \`text-ink-muted\`, \`border-line\`, \`rounded-panel\`, \`shadow-resting\`), never hex, rgb or Tailwind palette colours. \`kiln tokens --theme ${id}\` has the full rules.
- Dark mode is the \`dark\` class on <html>.
- Keep full keyboard support, visible focus, WCAG 2.2 AA contrast and reduced motion.
- Finish with the project's typecheck and build, and check the screens in Light and Dark at desktop and phone widths.

## Inventory

All ${demos.length} slugs (${components.length} components, ${blocks.length} blocks), by category. It is for shortlisting: a name does not prove behaviour, and an older copy of Kiln may lack some.

Components, from \`@kiln/ui/${id}\`:
${slugLines(components)}

Blocks, from \`@kiln/ui/${id}/blocks\`:
${blocks.map((d) => d.slug).join(", ")}

## My need

`;
};
