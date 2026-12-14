---
name: kiln
description: Kiln is the user's own React UI kit (@kiln/ui) - themed, ready-made components and page blocks on React 19, Tailwind CSS v4 and Motion, with a `kiln` CLI that finds them. Use it whenever you build, restyle or review UI in a React project (pages, dashboards, forms, settings, landing pages, AI chat or agent screens) before writing any button, input, select, chart, card or layout yourself; when a project needs a UI kit or a look; and when asked to add a component, a component library or a theme to Kiln.
---

# Kiln

Kiln is the user's personal component SDK for side projects. Use it instead of writing UI from scratch or adding another UI library. Components come in themes (one look each); a project uses one theme.

## Find what exists, before writing UI

- `kiln search "<what you need>"`: ranked matches, including synonyms (dropdown finds Combobox). It says when matches are loose, which means Kiln probably lacks the thing.
- `kiln show <name>`: the import line, a working example, every prop with its default, and the types. Takes a slug (`split-button`), a name or an export (`ComboboxOption`).
- `kiln list`, `kiln themes`, and `kiln tokens` (the utilities and rules for styling your own markup in the theme).
- Two themes can share components: Liquid Glass (`glass`) wears Porcelain's, with the same names and props. Outside a project with a recorded theme, `search`, `show` and `list` give a shared item once, with Porcelain's imports; add `--theme glass` for Glass's. `kiln tokens` needs the theme there.
- Inside a project that has Kiln, `kiln` describes the installed copy and warns when the repo has newer things. The whole index in one read: `node_modules/@kiln/ui/llms.txt`.

## Use it in a project

1. Pick the theme with `kiln themes`: match the project's look and purpose (Porcelain: calm, opaque product UI; Liquid Glass: translucent panels over a vivid backdrop). If it is unclear, ask the user.
2. Run `kiln install <theme>` in the project root. It packs Kiln into `vendor/`, installs it (adding `motion` and `lucide-react` if the project does not declare them), records the theme in package.json, imports the theme's stylesheet right after Tailwind, and adds a Kiln section to AGENTS.md (or CLAUDE.md). Kiln needs React 19 and Tailwind CSS 4. Commit `vendor/`, because deploys install from it.
3. Liquid Glass only: wrap the app once, at its root (Next.js: around `{children}` in `app/layout.tsx`), and put `bg-page text-ink min-h-dvh` on `<body>`. `kiln install` does not edit app code, so do this yourself. Without it, buttons, cards, menus and dialogs keep a frosted CSS look instead of the WebGL glass the gallery shows.

   ```tsx
   import { GlassSurfaces } from "@kiln/ui/glass";

   <GlassSurfaces>{children}</GlassSurfaces>
   ```

4. Import components from `@kiln/ui/<theme>`, page blocks from `@kiln/ui/<theme>/blocks`, and `springs` and `useReduceMotion` from `@kiln/ui`.
5. Style your own markup only with Kiln's token utilities (`bg-page`, `bg-panel`, `text-ink`, `text-ink-muted`, `border-line`, `rounded-panel`, `shadow-resting`, `text-body`...). Never use hex, rgb or palette classes such as `bg-gray-100`. Dark mode is the `dark` class on `<html>`.
6. To update Kiln in a project, run `kiln install` there again. To switch between Porcelain and Liquid Glass, run `kiln install <other theme>`, change the imports from `@kiln/ui/<old>` to `@kiln/ui/<new>` (names and props stay), and add or remove `GlassSurfaces`.

## When Kiln lacks something

If it would be useful in other projects, add it to Kiln rather than building a one-off. `kiln repo` prints the repo path; follow its AGENTS.md, then run `kiln install` in the project. If it is truly one-off, build it in the project with Kiln's tokens so it matches.

## Adding a component library or a theme

When the user names a library to add, follow "Adding a component library" in the Kiln repo's AGENTS.md. Check its license first. Then decide which theme it belongs to by comparing its look with `kiln themes`; a new look becomes a new theme named after a kiln material. Port what the license allows, with attribution, and rebuild the rest from observed behaviour. Never copy paid code.

## If `kiln` is not found

- In a project that has Kiln installed, run the project's own copy: `pnpm exec kiln`, `yarn kiln`, `bun run kiln`, or `npx --no -- kiln` with npm. The project's AGENTS.md names the right one. Never use a bare `npx kiln`. If the project's copy is missing, npx downloads whatever package is called `kiln` on npm and runs it, and it does not ask first when there is no TTY.
- On the machine with the Kiln repo, run `pnpm setup:agents` in the repo; `realpath ~/.agents/skills/kiln/../..` prints its path. You can also call the CLI directly as `node <repo>/packages/kiln/bin/kiln.mjs`.
