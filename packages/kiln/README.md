# Kiln

Themed React components and page blocks for React 19, Tailwind CSS 4 and Motion, with a catalog and a CLI your coding agent can search.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/viral-sangani/kiln/main/assets/screenshot-dark.png">
  <img alt="Kiln's home page with previews in Porcelain and Liquid Glass and a button that copies the prompt for a coding agent." src="https://raw.githubusercontent.com/viral-sangani/kiln/main/assets/screenshot-light.png">
</picture>

Every component, live: [kiln.sidemaxx.ing](https://kiln.sidemaxx.ing)

**Agents:** read [`llms.txt`](llms.txt) first, the whole index in one page. Then `kiln search "<what you need>"` and `kiln show <name>`, run through the project's package manager as [Find components](#find-components) shows.

## Install

In the root of a React 19 project:

```bash
npx -y https://github.com/viral-sangani/kiln/releases/latest/download/kiln-ui.tgz install porcelain
```

With npm 12, add `--allow-remote=root` after `npx -y` to allow the GitHub release download for this command.

It installs Kiln with your package manager (npm, pnpm, Yarn or Bun), pinned to that release's address in your lockfile, and:

- adds `motion` and `lucide-react` if your project lacks them, because your code imports them alongside Kiln;
- sets up Tailwind CSS 4 in a Vite or Next.js app that has none;
- imports the theme's stylesheet right after `@import "tailwindcss";`;
- records the theme in package.json (`"kiln": { "theme": "porcelain" }`) and adds a short Kiln section to AGENTS.md or CLAUDE.md.

It stops, and says why, before changing anything in a project without React 19 or with Tailwind 3. Run it again to update Kiln, or with another theme to switch. `kiln setup porcelain` prints the same steps to do by hand.

Kiln isn't on npm yet: don't `npm install @kilnui/react` from the registry.

## A first component

```tsx
import { Button } from "@kilnui/react/porcelain";

export function Save() {
  return <Button variant="primary">Save changes</Button>;
}
```

Components come from `@kilnui/react/<theme>`, page sections from `@kilnui/react/<theme>/blocks`, and the helpers every theme shares from `@kilnui/react`: `springs`, `useReduceMotion` and `LayerContainer`, which keeps the menus, dialogs and toasts opened inside it in its own box, such as a preview or a phone mock-up. Each component is its own module, so you ship only what you import.

## Themes

| Theme | Import | Look |
| --- | --- | --- |
| Porcelain | `@kilnui/react/porcelain` | Calm product UI: white panels on a warm page, hairline borders, soft shadows, one accent colour |
| Liquid Glass | `@kilnui/react/glass` | Refracting controls, moving lenses and frosted panels |
| Bisque | `@kilnui/react/bisque` | Flat white surfaces, near-black pill buttons, generous corners and a fired-clay orange accent |

A project uses one theme. All three have the same component names and props. Switch the import path and stylesheet together. Liquid Glass needs one wrapper at the root of the app.

```tsx
import { GlassSurfaces } from "@kilnui/react/glass";

<body className="bg-page text-ink min-h-dvh">
  <GlassSurfaces>{children}</GlassSurfaces>
</body>
```

Buttons, fields and selection tracks use hybrid glass. Segmented controls default to a pill in Liquid Glass. Pass `shape="rounded"` for smaller corners. A selection lifts into a magnifying lens on click or drag, then settles into the track. Arrow keys and reduced motion keep the selection immediate. Set `--kiln-glass-action` or `--kiln-glass-destructive` to change the tinted button fills and check them against white text.

Place the controls over content or a photo to see refraction. Fields, grouped controls, moving selections, compact cards and overlays use WebGL2. Long reading surfaces use CSS frost. The CSS fallback also works without the wrapper or WebGL2. Reduced transparency keeps surfaces opaque.

## Styles

```css
@import "tailwindcss";
@import "@kilnui/react/porcelain/styles.css";
```

A production build (`vite build`, `next build`) gets the CSS of the components your code imports. In a small Vite app, Porcelain's Button and the Tailwind base styles use about 6.5 kB of gzipped CSS. A dev server gets the whole theme, so newly imported components have their styles straight away. If you import Kiln in a way the build can't follow (a dynamic import path made of variables), set `KILN_STYLES=all`.

For your own markup, use the theme's token utilities (`bg-panel`, `text-ink-muted`, `border-line`, `rounded-panel`, `shadow-resting`), not raw colours: they follow Dark mode and the theme's dials. `kiln tokens` lists them. To retheme, override any `--kiln-*` variable after the import, or turn a dial such as `--kiln-signal-hue`.

## Dark mode

Put the `dark` class on `<html>` (or on any element, for one part of the page). Set it before the first paint to avoid a flash.

## Forms

Fields work inside a plain `<form>`: give them a `name` and they post their value, `required` and `disabled` behave as on native inputs, and a reset brings back their `defaultValue`. Each one is controlled (`value` and `onValueChange`) or not (`defaultValue`).

## Server rendering

Every component module starts with `"use client"`, so a page that is a Next.js Server Component can render Kiln components directly; they are rendered on the server and come alive in the browser.

Under a strict Content Security Policy, allow inline styles (`style-src 'unsafe-inline'`): animated components set them. No component needs inline scripts.

## Find components

Use **primitives** for reusable controls and layout elements. Choose a **recipe** when a component already handles a specific task or effect. Both import from `@kilnui/react/<theme>`. **Blocks** are complete sections and screens imported from `@kilnui/react/<theme>/blocks`. Existing import paths still work.

Run the project's own copy of the CLI: `pnpm exec kiln`, `npx --no -- kiln` with npm, `yarn kiln`, or `bun run kiln`. Never a bare `npx kiln`: if the project's copy is missing, npx downloads whatever package is called `kiln` on npm and runs it.

| Command | What it does |
| --- | --- |
| `kiln search <words>` | Ranked matches, synonyms included (dropdown finds Combobox) |
| `kiln show <name>` | Import line, a working example, props with defaults, types; for a removed component, what replaced it |
| `kiln list` | Every component and block, one line each |
| `kiln list --layer primitive` | Reusable controls, optionally filtered with `--category` |
| `kiln search "send" --layer recipe` | Specialized interactions matching a query. Both list and search accept `primitive`, `recipe` or `block`. |
| `kiln themes` | The themes, and what each is best for |
| `kiln tokens` | The utilities and styling rules for your own markup |

Each `catalog/<theme>/README.md` links to the relevant API pages. Themes that extend Porcelain reuse its Markdown files. `kiln show <slug> --theme <id>` prints the example with the selected theme's imports.

## Browsers

The last two years of evergreen browsers: Chrome and Edge 111+, Safari 16.4+, Firefox 128+, the same as Tailwind CSS 4. Right-to-left mirroring needs Chrome or Edge 120. Yarn's Plug'n'Play needs `nodeLinker: node-modules`, since Tailwind can't read classes inside zip files.

## License

MIT. Some components are ported from other MIT-licensed libraries; their notices are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md), and each ported file names its source.
