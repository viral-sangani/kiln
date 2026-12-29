# Add a Kiln theme

Use a shared theme when the components, props and interactions already fit. Stoneware, Terracotta, Raku, Celadon and Enamel all use Porcelain's components, blocks and demos. Each provides its own appearance in Light and Dark.

## Start from Porcelain

Choose a kiln material with a short, unused ID. The ID becomes a package path and a site address, so avoid category names and the routes `all`, `components` and `tokens`. For example, run this from the repository root.

```sh
pnpm theme:add ash-glaze "Ash Glaze"
```

The display name is optional. The [scaffold script](../scripts/add-shared-theme.mjs) creates three files under `packages/kiln/src/themes/ash-glaze/` and adds five exports to [the package manifest](../packages/kiln/package.json). It leaves existing themes alone. Edit the new files directly from here on.

| File | What to change |
| --- | --- |
| `theme.json` | Describe the look, who it suits and how to style a page. Keep `"extends": "porcelain"`, the shared sources and licences. Match each dial's default to the CSS. |
| `tokens.css` | Set the complete palette, shapes, shadows and easing in `:root`. Set the Dark values and `color-scheme: dark` in `.dark`. |
| `styles.css` | Keep the shared Tailwind mapping, the local tokens and `@config "../porcelain/sources.mjs"`. Import any extra local stylesheet after the tokens. |

The catalog and playground discover the new theme automatically. Restart a running playground after adding the theme. Its previews and the layers they open get the theme's local CSS. For a typography treatment, see [Terracotta's headline rules](../packages/kiln/src/themes/terracotta/type.css). Use Kiln utility selectors inside `@layer components` so a caller's utilities can override them.

## Design both modes

- Follow [the shared token roles](../packages/kiln/src/core/theme.css) and [the design system](design-system.md#part-2--kilns-rules). Start with page, panel, inset and float. Check primary, muted and faint text on every surface. Aim for at least 4.5:1 contrast for text and 3:1 for controls and focus rings.
- Keep the signal hue adjustable. Check focus, selected controls, the first chart series and the remaining chart colours together. Use the matching `-ink` token for text on each wash.
- Scale radii with `--kiln-roundness`, as in `calc(8px * var(--kiln-roundness))`. Check nested corners and the shadows on cards, controls and menus. A primary button takes a gradient in `--kiln-button-primary-fill`.
- Redeclare derived colours and shadows in `.dark` when they reference a colour that changes there. Otherwise a nested dark section can inherit a value computed on the light root.

## How the imports work

The theme root, `/blocks` and `/components/*` point to Porcelain's JavaScript and type declarations. The `/styles.css` and `/theme.json` exports point to the new theme. The shared Tailwind config follows the same export map in production, including a component's dependencies. Set `KILN_STYLES_DEBUG=1` on a consuming project's build to see the selection.

New Porcelain components and demos reach every shared theme automatically. Keep component code and examples in Porcelain. If the theme needs a wrapper, a renderer or its own implementations, follow [the full theme instructions](../AGENTS.md#adding-a-component-library) and review any new sources and licences. Liquid Glass uses that separate approach.

## Verify and release

```sh
pnpm check:contrast --theme ash-glaze
pnpm check:contrast --theme ash-glaze --hue 160
pnpm catalog
pnpm check
```

Run `pnpm dev` and inspect `/ash-glaze/tokens` and representative demos in Light and Dark on desktop and phone. Check keyboard focus, opened layers and reduced motion. To capture a control in both modes and sizes, run this in another terminal.

```sh
pnpm shoot --url http://localhost:5173/ash-glaze/actions --out /tmp/kiln-ash-glaze --demos actions-button
```

Check the generated example with `pnpm kiln show button --theme ash-glaze`. After a successful build, run `node apps/playground/scripts/share-images.mjs --missing` for the new theme's share image. Add a line to `.changes/themes.md` and include the share image, regenerated catalog and `llms.txt` with the theme and its package exports.
