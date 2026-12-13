import { THEMES, type ThemeDemos } from "./demos";

/*
 * The prompt the overview's "Copy prompt" button hands to any coding agent or chat model, so it can build with Kiln
 * from another project, in the theme the playground is showing. Its commands and URLs repeat packages/kiln/README.md
 * and bin/kiln.mjs: change them together.
 */

/** "Porcelain (`porcelain`) and Liquid Glass (`glass`)". */
const themeList = () => {
  const names = THEMES.map((t) => `${t.meta.name} (\`${t.id}\`)`);
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0]!;
};

/** The prompt for building with one theme: its install command, import paths and catalog pages. */
export const kilnPrompt = ({ id, meta }: Pick<ThemeDemos, "id" | "meta">) => `Build the UI in this project with Kiln (\`@kiln/ui\`), a React component kit. Use its components before writing your own or adding another UI library.

Source: https://github.com/viral-sangani/kiln
It needs React 19 (react and react-dom) and Tailwind CSS 4.
Kiln is not published to npm. Do not install \`@kiln/ui\` or \`kiln\` from the registry, and never run a bare \`npx kiln\`: that can download and run an unrelated package.

## 1. Set up (skip if node_modules/@kiln/ui already exists)

Needs Git, Node 22+ and pnpm 10. Clone Kiln outside this project, or reuse a checkout that is already on this machine:

    git clone https://github.com/viral-sangani/kiln.git <kiln-dir>
    pnpm --dir <kiln-dir> install

Then, from the folder whose package.json renders the UI:

    node <kiln-dir>/packages/kiln/bin/kiln.mjs install ${id}

This uses the ${meta.name} theme. Kiln's themes are ${themeList()}; a project uses one. The command packs Kiln into vendor/, installs it with this project's package manager, adds motion if missing, imports the theme's stylesheet after Tailwind, and adds notes for agents to AGENTS.md or CLAUDE.md. Fix any warning it prints. Commit vendor/ with the other changes, and check that .gitignore does not exclude the .tgz, because deploys install from it.

## 2. Find components before writing UI

Run the project's own CLI: \`pnpm exec kiln\` (npm: \`npx --no -- kiln\`, Yarn: \`yarn kiln\`, Bun: \`bun run kiln\`).

    pnpm exec kiln search "searchable dropdown"   # search by need
    pnpm exec kiln show combobox                  # import, working example, props, types
    pnpm exec kiln tokens                         # styling rules for your own markup

The full index is node_modules/@kiln/ui/llms.txt. Each item's page is node_modules/@kiln/ui/catalog/${id}/<slug>.md.

If you cannot run commands, read these instead and give me the set-up commands to run:
- Index: https://raw.githubusercontent.com/viral-sangani/kiln/main/packages/kiln/llms.txt
- One item: https://raw.githubusercontent.com/viral-sangani/kiln/main/packages/kiln/catalog/${id}/<slug>.md
- Styling rules: https://raw.githubusercontent.com/viral-sangani/kiln/main/packages/kiln/catalog/${id}/README.md

If you cannot open links either, ask me to paste them. Do not guess component names or props.

## 3. Rules

- Import components from \`@kiln/ui/${id}\`, page blocks from \`@kiln/ui/${id}/blocks\`, and \`springs\` and \`useReduceMotion\` from \`@kiln/ui\`.
- Read an item's page before using it.
- Style your own markup with Kiln's token utilities (\`bg-page\`, \`bg-panel\`, \`text-ink\`, \`text-ink-muted\`, \`border-line\`, \`rounded-panel\`, \`shadow-resting\`), never hex, rgb or Tailwind palette colours.
- Dark mode is the \`dark\` class on <html>. Accent and corner rounding are the \`--kiln-signal-hue\` and \`--kiln-roundness\` CSS variables.
- Keep full keyboard support, visible focus, WCAG 2.2 AA contrast and reduced motion.
- If Kiln lacks something, say so, then build it in this project from Kiln's parts and tokens.
- Before you finish, run the project's typecheck and build, and check the screens in Light and Dark at desktop and phone widths.

## What to build

`;
