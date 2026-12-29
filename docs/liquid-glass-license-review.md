# Liquid Glass UI: license review

First reviewed on 2026-12-14. Renderer and component headers checked again on 2026-12-30.

- **Maker:** Bilal Abdullah Gürşen.
- **Site:** https://liquidglass.onemorethink.dev/docs
- **Source:** https://github.com/bilalgursen/liquid-glass
- **Pinned commit:** [`64e81488d06060c6e5d3a4625a25d8fcf31afc0b`](https://github.com/bilalgursen/liquid-glass/tree/64e81488d06060c6e5d3a4625a25d8fcf31afc0b) (2026-12-27).

**Verdict:** MIT. The engine may be copied, changed and shipped in Kiln, with the notices in
`packages/kiln/THIRD_PARTY_NOTICES.md`. Some other upstream files follow sources whose licenses do not allow that, or
that have none. Do not port those parts (see "Parts to leave out").

## What the license says

- **LICENSE:** "MIT License / Copyright (c) 2026 Bilal Abdullah Gürşen". It grants the rights "to use, copy, modify,
  merge, publish, distribute, sublicense, and/or sell copies of the Software", on one condition: "The above copyright
  notice and this permission notice shall be included in all copies or substantial portions of the Software." It gives
  no warranty.
- **README.md:** "MIT — see `LICENSE`."
- **Source headers:** most kit files end "COPY VERBATIM. MIT". "Copy verbatim" is advice about keeping the look, not a
  license condition: MIT allows changes.
- **package.json:** `"private": true`, named `cheerful-coral`, with no `license` field. The kit is not an npm package.
  It is installed by copying files or through a shadcn registry.
- **Site:** the sponsors page says "Liquid Glass is free and MIT licensed, built and maintained by one person", the
  footer says "MIT licensed", and `llms.txt` says "Copy-paste components (shadcn registry), MIT."
- **Site terms:** none. `/terms`, `/license`, `/privacy` and `/legal` returned 404, and the home, docs and sponsors
  pages link no terms. There is no paid tier. Sponsorship buys logo placement, not extra rights or components.

## What Kiln takes

| Material | License | Kiln |
| --- | --- | --- |
| `engine.ts`, `glass-layer.tsx`, `dom-snapshot.ts` | MIT (upstream) | Vendored into `src/themes/glass/liquid/`, with headers and the notice. |
| `glass-lens.tsx` | MIT (upstream) | Shared moving highlight for tabs and segmented controls. |
| `glass-adapt.ts`, `glass-surface.tsx`, material shaders | MIT (upstream and unzoid) | Hybrid frost and tone adaptation. The notice in `glass-surface.tsx` covers Glass HQ, unzoid and ktiays’s UiUi, IPR and Respring. Also included in `THIRD_PARTY_NOTICES.md`. |
| Card and button optics (`glass-card.tsx`, `glass-button.tsx`) | MIT (upstream) | Values used in `liquid/surfaces.tsx`, with attribution. |
| Glisse's bezel optics, inside `engine.ts` | MIT, "Copyright (c) 2026 Kelvin Zhang" | Notice added. |
| Glass HQ liquid-glass 0.0.2's light, pull and opening motion | MIT, "Copyright (c) 2026 Glass HQ" | Notice added. |
| Liquid Glass Studio's fusion | MIT, "Copyright (c) 2024 Charles Yin" | Notice added. |
| Sponsors' logos, site artwork, sample content | Not the kit; logos belong to others | Not copied. |

## Other parts, if ported later

| Upstream file | What it follows | May Kiln port it? |
| --- | --- | --- |
| `glass-gather.ts`, `glass-sweep.ts`, `glass-action-button.tsx` | glimm, MIT, "Copyright (c) 2026 Noman Ijaz" | Yes, adding glimm's notice. |
| `glass-wave-model.ts`, `glass-wave-renderer.ts` | Libraries.dev Distortion Waves, MIT, "Copyright (c) 2026 Jakub Antalik" | Yes, keeping their headers and notice. |
| `glass-accordion.tsx`, pill form | Chánh Đại's Apple Accordion, MIT | Yes, adding the notice. |
| The other components, except those below | No outside code credited in the headers I read; some name design references | Under upstream's MIT, after checking the file's header. Many need UI SDK. |

## Parts to leave out

MIT can only cover what its author has the right to license. These upstream files say they follow other work:

- **`glass-carousel.tsx`:** its end glass uses the law of HorizonX's Glass Edge Slider, "read off its running
  preview", and its blur is "after Skiper UI's" Skiper 41. HorizonX's terms bar redistributing its assets, and its free
  Drops license does not allow "redistribution as a library, kit or registry" (https://horizonx.so/terms, updated
  2026-10-26). Skiper UI's terms bar redistributing content from its site
  (https://skiper-ui.com/docs/terms-of-service, updated 2025-09-07).
- **`glass-accordion.tsx`, tile form:** its motion was "measured on Skiper UI's 'Bouncy accordion'".
- **`glass-input.tsx`, shake and error pill:** both are "Lué Studio's contact form (lue.studio/contact), taken from its
  code". I found no license for that code.
- **`controls/glass/refractionMap.ts`:** it bakes "the liquid-glass.vercel.app edge refraction". That page shows no
  author or license.

### One open point in the vendored engine

`engine.ts` has a `radial` bend mode, which Kiln's card no longer uses (resolved below). It follows the same law as the unlicensed
liquid-glass.vercel.app demo: an offset towards the centre, shaped by a power of the edge distance and the mask
`smoothstep(1.5, -0.5, d)`. The code is written differently, and upstream publishes it under MIT, so the risk looks
small: a few lines of common shader maths. Resolved: Kiln's card uses `bendMode: "bezel"` (Glisse's, MIT), so no
Kiln component reaches the `radial` path; the code stays in the vendored file, unused.

## Dependencies

- **Engine and shaders:** the six vendored files import only React and each other. The shaders are inline WebGL2;
  there is no shader library.
- **UI SDK:** upstream's controls use `@ui-sdk/core` and `@ui-sdk/react` 0.1.0-beta.13, both Apache-2.0
  (https://github.com/vercel-labs/ui). Kiln does not depend on them or copy from them. Copying their source would bring
  Apache-2.0's conditions: the license text, existing notices and a statement of changes.
- **Out of date upstream:** `llms.txt` says the slider, switch and checkbox need `three`. The pinned source draws them
  with plain WebGL2 and `package.json` has no `three`.

## Kiln integration

Kiln uses the existing pinned renderer with its own control, selection and panel settings.
The [layout guidance](https://liquidglass.onemorethink.dev/docs/layout) informed the split between
optical controls and CSS frost on large reading surfaces. The [button registry](https://liquidglass.onemorethink.dev/r/button.json) and [tabs registry](https://liquidglass.onemorethink.dev/r/tabs.json) matched the six files at the pinned commit before local adaptations. The button, tab and form behavior remains Kiln’s.
Changes in `glass-layer.tsx` keep stationary canvases within their hosts, pin the glass when a toolbar
scrolls horizontally and move host positioning to `material.css` so React's style injection cannot
change the order of Tailwind layers. Kiln limits the renderer’s glass fusion to controls with the same parent. This keeps overlapping layers, such as a dialog and its trigger, visually separate.

### Coverage on 29 December 2026

The [per-demo audit](liquid-glass-audit.csv) covers all 223 controls and recipes and 44 blocks.
Each row gives the material choice and the number of surfaces ready out of those visible in Chrome
at 1440 and 390 px. A value of `0/0` means the initial view had no visible optical surface. An empty
interaction column means that interaction was outside the check. Counts include controls used in the demo.
The phone fallback run disabled WebGL2 and checked paints and borders. Measurements check rendering,
overflow and activation. Visual review sampled the layouts.

Run `pnpm check` for the theme tests, including the browser checks for real canvas pixels,
reduced transparency and scrolling. Set `KILN_GLASS_SHOTS` to a directory to capture those examples.

## How the glass works, and what it needs behind it

- **One context:** a single WebGL2 context draws every surface and copies each result into that surface's own 2D
  canvas, so many surfaces do not run into the browser's context limit.
- **The backdrop is a repaint, not the screen:** WebGL cannot read the page, so `dom-snapshot.ts` repaints what lies
  behind the glass: background colours, gradients and images, borders, text, inline SVG, canvases, images, video,
  backdrop blur and single-gradient masks. It leaves out shadows, conic gradients, other masks, rotation and
  `::before` / `::after`. A cross-origin image without CORS is left out.
- **Something to bend:** over a flat, empty surface clear glass reads as a grey pill. Put colour, imagery or text
  behind it.
- **Host:** a positioned element marked `data-glass-host`, with `GlassLayer` as its first child. The host keeps its CSS
  look until the first frame, then drops its background, border and shadow.
- **Moving content** behind the glass needs `live`, which repaints every frame. Otherwise the engine draws only when
  something moves or changes. Repainting the page is the costly step.
- **Fallback:** without WebGL2, or if the context is lost, the CSS look stays. It works beyond Chromium, unlike an SVG
  filter used as a `backdrop-filter`.
- **Accessibility:** upstream honours reduced motion. It has no handling for reduced transparency, forced colours or
  higher contrast, so Kiln must turn the glass off itself (`liquid/surfaces.tsx` does so for the first two) and check
  that text stays AA over the tint.
- **Moving selection** uses the internal `GlassLens` through `GlassSurfaces`. It sits beside the track canvas and reads the selected indicator and option labels without replacing the keyboard controls.
- Repository at the pinned commit: `LICENSE`, `README.md`, `package.json`, `AGENTS.md`, `src/components/liquid-glass/`
- Site: `/`, `/docs`, `/sponsors`, `/changelog`, `/llms.txt`, `/llms-full.txt`
- LICENSE files of https://github.com/0kzh/glisse, https://github.com/Glass-HQ/liquid-glass,
  https://github.com/iyinchao/liquid-glass-studio, https://github.com/Jakubantalik/Libraries.dev and
  https://github.com/ncdai/chanhdai.com; the `glimm` 0.5.0 and `@ui-sdk/*` 0.1.0-beta.13 npm packages
