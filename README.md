<img src="assets/icon.svg" width="56" height="56" alt="">

# Kiln

Themed React components and page blocks for React 19, Tailwind CSS 4 and Motion, with a catalog and a CLI your coding agent can search.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/screenshot-dark.png">
  <img alt="Kiln's home page with previews in Porcelain and Liquid Glass and a button that copies the prompt for a coding agent." src="assets/screenshot-light.png">
</picture>

[Kiln](https://kiln.sidemaxx.ing/) has two entry points. Browse the public [UI SDK](https://kiln.sidemaxx.ing/sdk) or sign in to [Studio](https://kiln.sidemaxx.ing/studio/) to explore designs.

## Install

In the root of a React 19 project:

```bash
npx -y https://github.com/viral-sangani/kiln/releases/latest/download/kiln-ui.tgz install porcelain
```

With npm 12, add `--allow-remote=root` after `npx -y` to allow the GitHub release download for this command.

It installs Kiln with your package manager, pinned to that release, sets up Tailwind CSS 4 if a Vite or Next.js app lacks it, imports the theme's stylesheet, and tells your project's agents about Kiln in AGENTS.md. It is safe to run again, and explains what is missing when it can't go on. [packages/kiln/README.md](packages/kiln/README.md) has the details.

```tsx
import { Button } from "@kilnui/react/porcelain";

<Button variant="primary">Save changes</Button>
```

## What you get

- **Three themes, one API.** [Porcelain, Liquid Glass and Bisque](packages/kiln/README.md#themes) share the same component names and props.
- **Primitives, recipes and blocks.** Start with a reusable control, a specialized interaction or a whole page section. Search by layer or filter a category in the gallery.
- **Explore variations** on the Button, Badge and Input pages. Try different labels, keep favourites and copy the TSX in your theme.
- **Light and Dark**, with the `dark` class on `<html>`, and token utilities (`bg-panel`, `text-ink-muted`) for your own markup.
- **Forms that post.** Fields take `name`, `required` and `disabled`, and work in a plain `<form>`.
- **Server rendering.** Every component module is a `"use client"` boundary, so Next.js Server Components can render them.
- **Small CSS.** Production builds include styles for the components you import. A small Vite app with Porcelain's Button and Tailwind's base styles uses about 6.5 kB of gzipped CSS.
- **Accessible:** keyboard support, visible focus, WCAG 2.2 AA contrast in both modes, and reduced motion respected.
- **Browsers:** Chrome and Edge 111+, Safari 16.4+, Firefox 128+, as Tailwind CSS 4. Right-to-left mirroring needs Chrome or Edge 120.

## For agents

Kiln is built to be found by a coding agent:

- `node_modules/@kilnui/react/llms.txt` is the whole index in one read. Each `catalog/<theme>/README.md` links to the implementation's API pages. Use `kiln list --layer primitive` to browse essentials or `kiln search "send" --layer recipe` to find a ready-made interaction.
- The CLI: `kiln search "searchable dropdown"` ranks matches, `kiln show combobox` prints the import, a working example and the props. Run the project's copy (`pnpm exec kiln`, `npx --no -- kiln` with npm, `yarn kiln`, `bun run kiln`), never a bare `npx kiln`.
- The SDK overview’s **Copy prompt** gives any chat model or agent what it needs to pick the right component, even without a shell.
- [skills/kiln/SKILL.md](skills/kiln/SKILL.md) is a skill for Claude Code and Codex.

## Kiln Studio

To use the hosted MCP server, sign in to [Studio](https://kiln.sidemaxx.ing/studio/) and choose **Connect agent**. Use Streamable HTTP at `https://kiln.sidemaxx.ing/studio/mcp` with a Studio project token. Ask your agent to call `kiln_project` with `guide: true` for a first example, then use `kiln_present` to create a private review and return its link.

Run `pnpm studio` after installing dependencies in a checkout with Node 24. Sign in to [Studio](http://127.0.0.1:4174) and ask your project agent to present a design. Its private link opens the review directly. Compare layouts, leave comments and approve React code for a screen, section or control. The [Studio guide](apps/studio/README.md) covers local setup, storage and project access.

## Working on Kiln

Use Node 24 and pnpm 10 for the site and Studio.

```bash
pnpm install
pnpm dev        # homepage, SDK and Studio at one local origin
pnpm theme:add <id>  # scaffold a theme with the shared component API
pnpm check      # types, contrast, catalog, tests and builds
```

Read [CONTRIBUTING.md](CONTRIBUTING.md) first, then [AGENTS.md](AGENTS.md) for the layout and rules and [docs/design-system.md](docs/design-system.md) for how components are built. What each source library allows is in the license reviews in [docs/](docs/). Changes are listed in [CHANGELOG.md](CHANGELOG.md); report security problems as [SECURITY.md](SECURITY.md) says.

The [catalog audit](docs/component-audit.md) records the decisions behind the layers and possible future consolidations. The [theme guide](docs/adding-themes.md) explains how to add a look without copying component code or demos.

## License

MIT ([LICENSE](LICENSE)). Many Porcelain components are ported from the MIT-licensed free sets of UI Stacks, Arc, beUI and Panelo UI, and Liquid Glass's WebGL engine from Liquid Glass UI; their notices are in [packages/kiln/THIRD_PARTY_NOTICES.md](packages/kiln/THIRD_PARTY_NOTICES.md), and each ported file names its source.
