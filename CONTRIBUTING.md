# Contributing

Kiln is a React component kit built mostly by coding agents, so its rules are written down where an agent will read them. Read these first:

- [AGENTS.md](AGENTS.md): the layout, the commands and the rules.
- [docs/design-system.md](docs/design-system.md), Part 2: how a component is built (props, state, tokens, accessibility, motion).

## Setting up

You need Node 22 or newer and pnpm 10.

```bash
pnpm install
pnpm dev        # the site, on http://localhost:5173, running on the package's source
```

## A change

- **Bugs:** a fix comes with a test that fails without it. Test what a person or a form sees, not internals.
- **New components:** open an issue first, so we can agree it belongs in Kiln and isn't a near-copy of one it has. Each needs a demo in `apps/playground/src/demos/<theme>/<category>/`, with a one-sentence summary and keywords (AGENTS.md says how).
- Assign the new item a layer in `apps/playground/src/demos/layers.json`. See the [catalog audit](docs/component-audit.md) for examples.
- For a theme that reuses the component set, follow the [theme guide](docs/adding-themes.md).
- **Style only with Kiln's tokens.** No hex colours or Tailwind palette classes in components.
- **Accessibility is part of done:** WCAG 2.2 AA in Light and Dark, full keyboard support, reduced motion respected.
- **Code from elsewhere:** only under a licence that allows it (MIT, Apache-2.0, ISC, BSD), with its attribution header kept and a line in `packages/kiln/THIRD_PARTY_NOTICES.md`. Never paid ("Pro") code.
- **Tell users:** add a line to `.changes/<area>.md` for anything someone using Kiln would notice, with what to write instead for a breaking change ([.changes/README.md](.changes/README.md)).

Before you open the pull request:

```bash
pnpm catalog    # regenerate the catalog the CLI and llms.txt read
pnpm check      # types, contrast, catalog, tests and builds
```

Look at what you changed in Light and Dark, at desktop and phone widths: `pnpm shoot` takes the screenshots.

## Releasing

For the maintainer:

1. `node scripts/changelog.mjs 0.2.0` gathers `.changes/` into CHANGELOG.md and sets the package's version.
2. `pnpm catalog`, then commit.
3. `git tag v0.2.0 && git push origin v0.2.0`. The release workflow builds the package and attaches `kiln-ui.tgz` to a GitHub Release.
