## Added

- A production build now ships only the styles of the Kiln components the project imports: about 5.6 KB of compressed CSS for one Button, 10.6 KB for ten components, instead of 44 KB for every theme. Dev servers still get the whole theme. `KILN_STYLES=all` turns this off; `KILN_STYLES_DEBUG=1` prints what was chosen.
- Install with one command, no clone: `npx -y https://github.com/viral-sangani/kiln/releases/latest/download/kiln-ui.tgz install porcelain`. It adds Kiln by its versioned release address (the lockfile pins it, nothing large is committed), works with npm, pnpm, Yarn and Bun, sets up Tailwind CSS 4 in a Vite or Next.js app that has none, stops with an explanation when React 19 or Tailwind 4 is missing, and is safe to run again.
- `kiln show <old name>` and `kiln search` say what replaced a component that was removed or merged (from `renamed.json`, which ships in the package).
- The READMEs, `llms.txt`, the site's Copy prompt and its install steps are written for anyone: install from a release, a first component, themes, styles, dark mode, forms, server rendering and browsers.

## Changed

- The package is called `@kilnui/react`; it was `@kiln/ui`. Run `kiln install <theme>` again to move a project: it swaps the dependency and the stylesheet import, and tells you to change `@kiln/ui` to `@kilnui/react` in your code.

## Fixed

- The package is 2.4 MB instead of 4.7 MB: it no longer ships its TypeScript sources or source maps. Imports stay the same.
- `LICENSE` is the plain MIT text, so GitHub and package tools read it as MIT; the other projects' notices stay in `THIRD_PARTY_NOTICES.md`.
- Names and values with `$$` or `$&` in them, such as a file called "Cash $$.pdf", are read out and shown as written in every label.
- `kiln install` handles a Vite config whose imports span several lines, steps over broken links and never writes outside the project; `--no-write` leaves every file alone; package.json keeps its indentation. On Windows, npm, pnpm and Yarn now start.
- `richTextEditorToMarkdown` reads an HTML string without loading or running anything in it, and Planner calendar's Join button opens web addresses only.
