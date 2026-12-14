<img src="assets/icon.svg" width="64" height="64" alt="">

# Kiln

My personal React component SDK, the UI kit I reach for in every side project. It holds ready-made components and page blocks for React 19, Tailwind CSS 4 and Motion, with Light and Dark modes, grouped in **themes**. A project picks one theme.

Kiln is built for coding agents. A generated catalog, a `kiln` CLI and a skill let an agent in any project find the right component, its props and a working example in a couple of commands.

## Themes

| Theme | Look | Contents |
| --- | --- | --- |
| **Porcelain** (`@kiln/ui/porcelain`) | Clean, calm product UI: white panels on a warm off-white page, hairline borders, soft layered shadows, one accent colour | 241 components: 72 from [UI Stacks](https://github.com/nazmijavier/uistacks) and 167 from [Arc](https://github.com/kuratlielia/uiarc), [beUI](https://github.com/starc007/ui-components) and [Panelo UI](https://github.com/raycanvas-ai/paneloui), ported from their MIT-licensed free sets and restyled onto Kiln's tokens, plus two original ones (Alert dialog, Shader background). Blocks: original ones (app shell, chat panel, agent approval, dashboard panels) and ones from the same free sets (sign-in and sign-up flows, dashboards, CRM and work pages, marketing and content sections) |
| **Liquid Glass** (`@kiln/ui/glass`) | Translucent product UI: WebGL glass buttons, cards, menus and dialogs that bend the backdrop, frosted panels, lit edges, one accent colour | Every Porcelain component and block, with the same names and props: Porcelain's implementations, re-exported and restyled by this theme's tokens and material layer. The WebGL glass is [Liquid Glass UI](https://github.com/bilalgursen/liquid-glass)'s engine, MIT; the rest of the look is original Kiln work |

More themes will come from other libraries, named after materials that go through a kiln. Every theme uses the same categories and token vocabulary, and the same component names where they overlap. The steps for adding a library are in [AGENTS.md](AGENTS.md#adding-a-component-library).

## Use it in a project

Once per machine, from this repo:

```bash
pnpm install
pnpm setup:agents     # links the global `kiln` command and the kiln skill for Claude Code and Codex
```

Then in any React 19 + Tailwind 4 project:

```bash
kiln install porcelain   # or: kiln install glass
```

Liquid Glass also needs `<GlassSurfaces>` around the app, once: see [packages/kiln/README.md](packages/kiln/README.md#liquid-glass-wrap-the-app-once).

This packs Kiln into the project's `vendor/` folder and installs it. It also records the theme, imports the theme's styles after Tailwind, and tells the project's agents about Kiln in AGENTS.md. The details are in [packages/kiln/README.md](packages/kiln/README.md).

```tsx
import { Button, Combobox } from "@kiln/ui/porcelain";
import { AppShell } from "@kiln/ui/porcelain/blocks";
```

## Find components

```bash
kiln search "searchable dropdown"   # ranked matches, synonyms included
kiln show combobox                  # import, a working example, props with defaults, types
kiln list | kiln themes | kiln tokens
```

The same information is in files:
- [`packages/kiln/llms.txt`](packages/kiln/llms.txt): the index, in one read.
- `packages/kiln/catalog/<theme>/<slug>.md`: one page per component.
- `packages/kiln/catalog/<theme>/README.md`: a theme's look, rules and tokens.

A component two themes share appears once in `llms.txt` and in CLI results, until you pick a theme with `--theme` (or the project records one).

All of it is generated from the source by `pnpm catalog`, and `pnpm check` fails when it is stale.

## Layout

```
packages/kiln/                 @kiln/ui
  src/core/                    shared: token vocabulary (theme.css), motion tokens, useReduceMotion
  src/themes/porcelain/        tokens.css, styles.css, theme.json, components/<category>/, blocks/
  src/themes/glass/            Liquid Glass: its own tokens and material, and modules that re-export Porcelain's
  bin/kiln.mjs                 the CLI
  catalog/, llms.txt           the generated agent catalog
apps/playground/               the gallery: every demo by category, live, with code and props (pnpm dev; ?theme=<id>)
scripts/                       catalog.mjs, port-uistacks.mjs, setup-agents.mjs
skills/kiln/                   the skill agents load in other projects
docs/                          design system, license review, port report, Pro pattern inventory
```

## Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` | Playground on the package source, with hot reload |
| `pnpm catalog` | Regenerate the catalog: llms.txt, the per-item pages and catalog.json |
| `pnpm check` | Everything below: typecheck, contrast, catalog check, tests, builds |
| `pnpm typecheck` | TypeScript 7 (`tsc`, strict) for both packages |
| `pnpm check:contrast` | WCAG checks for every token pair, Badge tone and Avatar initial, in Light and Dark |
| `pnpm catalog:check` | Fails if the catalog is stale or any example does not typecheck |
| `pnpm test` | Token and CLI tests; every demo in Light and Dark through axe; opened states |
| `pnpm build` | `@kiln/ui` to `dist/` (per-file ESM, `.d.ts`, "use client" checked), then the playground |
| `pnpm port:uistacks --from <checkout>` | Re-port Porcelain's components from a UI Stacks checkout |
| `pnpm setup:agents` | Link the global `kiln` command and the skill (`--remove` undoes it) |

Requires Node 22+ and pnpm 10. `pnpm-workspace.yaml` sets `minimumReleaseAge: 10080`, so no dependency younger than 7 days installs.

## Docs

- [AGENTS.md](AGENTS.md): how to work on Kiln, add components, and add a library or theme.
- [Design system](docs/design-system.md): the rules every theme follows (tokens, API, accessibility, motion, dark mode), and what was learned from UI Stacks.
- [UI Stacks license review](docs/uistacks-license-review.md): exactly what UI Stacks allows, with quotes and sources.
- [Port report](docs/port-report.md): what the port script changed in each Porcelain component.
- License reviews of the other libraries Porcelain ports from: [Arc](docs/arc-license-review.md), [beUI](docs/beui-license-review.md), [Panelo UI](docs/panelo-license-review.md).

## License

MIT ([LICENSE](LICENSE)) for Kiln's own code. Porcelain's ported components and blocks stay under the MIT licenses of UI Stacks, Arc, beUI and Panelo UI. Their notices are in [packages/kiln/THIRD_PARTY_NOTICES.md](packages/kiln/THIRD_PARTY_NOTICES.md), and each ported file's header names its source.
