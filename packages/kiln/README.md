# @kiln/ui

Kiln is a personal React component SDK. It holds ready-made components and page blocks, grouped in themes, for React 19, Tailwind CSS 4 and Motion. A project uses one theme.

**Agents:** read [`llms.txt`](llms.txt) first: it is the whole index in one page. Then run `kiln search "<what you need>"` and `kiln show <name>` through the project's package manager, as [Find components](#find-components) shows.

| Theme | Id | Look |
| --- | --- | --- |
| Porcelain | `porcelain` | Calm, opaque product UI: white panels, hairline borders, soft shadows, one accent colour |
| Liquid Glass | `glass` | WebGL glass buttons, cards, menus and dialogs that bend the backdrop |

Liquid Glass has every component and block Porcelain has, with the same names and props: they are Porcelain's implementations, re-exported, and the theme's tokens and material layer change how they look. The examples below use Porcelain; for Liquid Glass, write `glass` where they say `porcelain`.

## Add it to a project

From the project's root, with the Kiln repo on the machine:

```bash
kiln install porcelain
```

This does the following:
- Builds Kiln and packs it into `vendor/kiln-ui-<version>-<hash>.tgz`. Commit `vendor/`, because deploys install from it.
- Installs the tarball with the project's package manager.
- Adds `motion` and `lucide-react` to the project's dependencies if it does not declare them, because your code imports them too: Kiln's examples do, and under pnpm a project cannot import what only Kiln depends on. A version the project already declares is left as it is, with a warning if Kiln expects another.
- Sets `"kiln": { "theme": "porcelain" }` in package.json.
- Imports `@kiln/ui/porcelain/styles.css` right after `@import "tailwindcss";`.
- Adds a short Kiln section to AGENTS.md (or CLAUDE.md), so the project's agents know to use it.

To update Kiln in the project later, run the same command again. `kiln setup porcelain` prints the steps if you prefer to do them by hand. To switch themes, run `kiln install` with the other id, change the project's imports from `@kiln/ui/<old>` to `@kiln/ui/<new>`, and add or remove Liquid Glass's [wrapper](#liquid-glass-wrap-the-app-once).

Kiln needs React 19 and `react-dom` 19, Motion 14 (`motion`), and Tailwind CSS 4 (with `@tailwindcss/vite` or `@tailwindcss/postcss`). Its icons are `lucide-react` 1.

## Use it

```css
/* the root stylesheet */
@import "tailwindcss";
@import "@kiln/ui/porcelain/styles.css";
```

```tsx
import { Button, Combobox } from "@kiln/ui/porcelain";   // components, tree-shaken
import { AppShell, Panel } from "@kiln/ui/porcelain/blocks";   // page sections
import { springs, useReduceMotion } from "@kiln/ui";           // shared motion helpers
import { LayerContainer } from "@kiln/ui";                     // keeps menus, dialogs and toasts inside a box
```

- **Dark mode:** the `dark` class on `<html>`.
- **Your own markup:** use the token utilities (`bg-panel`, `text-ink-muted`, `border-line`, `rounded-panel`, `shadow-resting`...). `kiln tokens` lists them with the theme's rules.
- **Retheming:** override any `--kiln-*` variable after the import, or turn a theme's dials, such as `--kiln-signal-hue`.
- **Server Components:** every component module starts with `"use client"`.

### Liquid Glass: wrap the app once

After `kiln install glass`, wrap the app at its root. The install command does not edit your code.

```tsx
import { GlassSurfaces } from "@kiln/ui/glass";

<GlassSurfaces>
  <App />
</GlassSurfaces>
```

In Next.js, put it around `{children}` in `app/layout.tsx`. Put `className="bg-page text-ink min-h-dvh"` on `<body>`, so the glass has light to bend.

It gives these the same WebGL2 glass the gallery shows, blocks included: Button (`secondary`, `outline`), IconButton (`outline`, `soft`), Card (`raised`, `outlined`), and the panels of Dropdown menu, Context menu, Popover and Dialog. Without the wrapper, without WebGL2, under reduced transparency or in forced colours, they keep a frosted CSS look.

## Find components

Run the project's own copy of the CLI: `pnpm exec kiln`, `yarn kiln`, `bun run kiln`, or `npx --no -- kiln` with npm. Avoid a bare `npx kiln`. If the project's copy is missing, npx downloads whatever package is called `kiln` on npm and runs it. In a shell without a TTY, such as an agent's, it does so without asking.

| Command | What it does |
| --- | --- |
| `kiln search <words>` | Ranked matches, including synonyms (dropdown finds Combobox) |
| `kiln show <name>` | Import line, a working example, props with defaults, types |
| `kiln list` | Every component and block, one line each |
| `kiln themes` | The themes, and what each is best for |
| `kiln tokens` | Utilities and styling rules for your own markup |

`--theme <id>` limits a command to one theme; in a project, the theme in package.json is the default. Without either, a component both themes have is listed once, as Porcelain's.

Each item's page is also in [`catalog/<theme>/<slug>.md`](catalog/), and each theme's in `catalog/<theme>/README.md`.

## License

Kiln's own code: MIT ([LICENSE](LICENSE)). Liquid Glass's WebGL engine is vendored from Liquid Glass UI, also MIT. Most Porcelain components and some blocks, which Liquid Glass re-exports, are ported from the free sets of UI Stacks, Arc, beUI and Panelo UI, all MIT; their notices are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md), and each ported file's header names its source.
