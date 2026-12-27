## Added

- A production build now ships only the styles of the Kiln components the project imports: about 5.6 KB of compressed CSS for one Button, 10.6 KB for ten components, instead of 44 KB for every theme. Dev servers still get the whole theme. `KILN_STYLES=all` turns this off; `KILN_STYLES_DEBUG=1` prints what was chosen.
- Install with one command, no clone: `npx -y https://github.com/viral-sangani/kiln/releases/latest/download/kiln-ui.tgz install porcelain`. It adds Kiln by its versioned release address (the lockfile pins it, nothing large is committed), works with npm, pnpm, Yarn and Bun, sets up Tailwind CSS 4 in a Vite or Next.js app that has none, stops with an explanation when React 19 or Tailwind 4 is missing, and is safe to run again.
- `kiln show <old name>` and `kiln search` say what replaced a component that was removed or merged (from `renamed.json`, which ships in the package).

## Breaking

- The package no longer ships `src/` or source maps (4.7 MB down to 2.2 MB). Import from the `@kiln/ui/...` entry points as before; nothing else changes.
