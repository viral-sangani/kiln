<img src="assets/icon.svg" width="56" height="56" alt="">

# Kiln

Themed React components and page blocks for React 19, Tailwind CSS 4 and Motion, with a catalog and a CLI your coding agent can search.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/screenshot-dark.png">
  <img alt="Kiln's home page: the same small card in its two themes, Porcelain and Liquid Glass, above a button that copies the prompt for your coding agent." src="assets/screenshot-light.png">
</picture>

Every component, live: [kiln.sidemaxx.ing](https://kiln.sidemaxx.ing)

## Install

In the root of a React 19 project:

```bash
npx -y https://github.com/viral-sangani/kiln/releases/latest/download/kiln-ui.tgz install porcelain
```

It installs Kiln with your package manager, pinned to that release, sets up Tailwind CSS 4 if a Vite or Next.js app lacks it, imports the theme's stylesheet, and tells your project's agents about Kiln in AGENTS.md. It is safe to run again, and explains what is missing when it can't go on. [packages/kiln/README.md](packages/kiln/README.md) has the details.

```tsx
import { Button } from "@kilnui/react/porcelain";

<Button variant="primary">Save changes</Button>
```

## What you get

- **Two themes, one API.** Porcelain is calm, opaque product UI; Liquid Glass (`@kilnui/react/glass`) is translucent, with WebGL glass that bends what is behind it. Same components, same names and props: switching is an import path.
- **Light and Dark**, with the `dark` class on `<html>`, and token utilities (`bg-panel`, `text-ink-muted`) for your own markup.
- **Forms that post.** Fields take `name`, `required` and `disabled`, and work in a plain `<form>`.
- **Server rendering.** Every component module is a `"use client"` boundary, so Next.js Server Components can render them.
- **Small CSS.** A production build gets only the styles of the components it imports: about 6 KB compressed for a Button.
- **Accessible:** keyboard support, visible focus, WCAG 2.2 AA contrast in both modes, and reduced motion respected.
- **Browsers:** Chrome and Edge 111+, Safari 16.4+, Firefox 128+, as Tailwind CSS 4. Right-to-left mirroring needs Chrome or Edge 120.

## For agents

Kiln is built to be found by a coding agent:

- `node_modules/@kilnui/react/llms.txt` is the whole index in one read, and `catalog/<theme>/<slug>.md` one page per component.
- The CLI: `kiln search "searchable dropdown"` ranks matches, `kiln show combobox` prints the import, a working example and the props. Run the project's copy (`pnpm exec kiln`, `npx --no -- kiln` with npm, `yarn kiln`, `bun run kiln`), never a bare `npx kiln`.
- The home page's **Copy prompt** gives any chat model or agent what it needs to pick the right component, even without a shell.
- [skills/kiln/SKILL.md](skills/kiln/SKILL.md) is a skill for Claude Code and Codex.

## Working on Kiln

Node 22+ and pnpm 10:

```bash
pnpm install
pnpm dev        # the site, on the package's source
pnpm check      # types, contrast, catalog, tests and builds
```

Read [CONTRIBUTING.md](CONTRIBUTING.md) first, then [AGENTS.md](AGENTS.md) for the layout and rules and [docs/design-system.md](docs/design-system.md) for how components are built. What each source library allows is in the license reviews in [docs/](docs/). Changes are listed in [CHANGELOG.md](CHANGELOG.md); report security problems as [SECURITY.md](SECURITY.md) says.

## License

MIT ([LICENSE](LICENSE)). Many Porcelain components are ported from the MIT-licensed free sets of UI Stacks, Arc, beUI and Panelo UI, and Liquid Glass's WebGL engine from Liquid Glass UI; their notices are in [packages/kiln/THIRD_PARTY_NOTICES.md](packages/kiln/THIRD_PARTY_NOTICES.md), and each ported file names its source.
