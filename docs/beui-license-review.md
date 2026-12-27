# beUI: license review

I checked this on 2026-12-10, to decide whether to add beUI's components to Kiln.

- **Maker:** Saurabh Chauhan, a single developer based in India.
- **Free library:** https://beui.dev, with the source at https://github.com/starc007/ui-components.
- **Paid beUI Pro:** https://pro.beui.dev

**Verdict:** the free library is MIT. Port what Kiln needs into Porcelain, keeping the MIT notice. Leave beUI Pro out entirely.

## What each part allows

| Material | License | Kiln |
| --- | --- | --- |
| Free library: 243 items. That is 87 components, 28 micro-interactions, 22 AI agent components, 17 charts, 34 blocks, 6 casino games and 49 sounds. | MIT, "Copyright (c) 2026 Saurabh Chauhan". The terms say: "The components on beui.dev are released under the MIT License. You can use, copy, change and ship them in personal and commercial projects, as long as you keep the license notice." | Port allowed, with attribution. |
| beUI Pro: about 360 web items | Paid. The terms say: "You can't redistribute, resell or sublicense the Pro source on its own, or as part of a component library, UI kit, template or theme, and you can't publish it in a public or open-source repository." | **Left out entirely.** |
| beUI Native | MIT | Out of scope, because Kiln is for React on the web. |

The free tier has no further restrictions, so it is fine in a public repository.

## Notes for the port

- **Stack:** beUI matches Kiln: React 19, Tailwind CSS 4 and `motion/react`. It is on Motion 12 and Kiln on Motion 14. Map its shadcn-style token names onto Kiln's.
- **Pro overlap:** free and Pro items share names, such as Command Palette, Data Table, Tool Approval and File Upload. Take code only from the public repository, never from `pro.beui.dev/r`.
- **Shared helpers:** these come along or get replaced:
  - easing;
  - translation (`useMessages` and `labels`);
  - presence and focus hooks;
  - `@floating-ui/dom`.
- **Tokens:**
  - Radii and shadows are hard-coded per component. Replace them with Porcelain's tokens.
  - Input outlines are a 6% hairline, about 1.1:1. That is below the 3:1 rule for non-text contrast, and Kiln's tokens fix it.
- **Out of scope for Kiln:** the casino games, interface sounds, and crypto and trading pieces.
- **Pinning:** one person maintains the library and it changes quickly, so pin the commit you port from.

## Playground comparison previews

The playground can show beUI's own preview beside Kiln's on a component page (`apps/playground/src/originals/beui.tsx`). Checked 2026-12-13.

- **What runs:** beUI's free previews at commit `76c1804`, and the files they import. `beui/port.mjs` vendors them into `beui/upstream`, and the MIT notice is in `beui/LICENSE-beui.txt`. This is playground-only and never ships in `@kilnui/react`. No Pro code is included, and nothing comes from `pro.beui.dev`.
- **Coverage:** 157 Kiln slugs. A slug gets a preview only when Kiln ported that beUI component, or beUI's free tier has a component that does the same job. `port.mjs` `MAP` keeps the two groups apart.
- **Sample content:** kept as upstream wrote it. Some previews hotlink free photos (Unsplash, picsum.photos), flags (flagcdn.com) and site favicons, so those previews load images from those hosts.
- **Packages:** `react`, `motion`, `lucide-react`, `@floating-ui/dom` (MIT) and `uqr` (MIT) are playground dependencies. The two MIT packages are pinned to the versions Kiln already resolves. clsx, tailwind-merge, @tanstack/react-virtual, lenis, next-themes and shiki are replaced by small stand-ins in `beui/shims`. Each stand-in says what it drops.

### Paper Shaders (shader background and carousel)

beUI's shader background, and the slides of its cylinder carousel, draw with `@paper-design/shaders-react`. That package depends on `@paper-design/shaders`, which holds the GLSL.

| Version | License | Kiln |
| --- | --- | --- |
| 0.0.76, the version beUI's `bun.lock` pins (`^0.0.76` allows only that version) | **PolyForm Shield 1.0.0**, in both packages' LICENSE and in `package.json`: "SEE LICENSE IN https://github.com/paper-design/shaders/blob/main/LICENSE". It is not a permissive license, and its noncompete clause bars "any product that competes with the software". | Not used. |
| 0.0.77 and later. The repository's LICENSE changed in commit `931beca` (2026-06-27), "Switching to Apache 2.0 open source license". | **Apache-2.0** for both packages, with a NOTICE: "Paper Shaders / Copyright 2026 Paper / Powered by Paper Shaders: https://shaders.paper.design". | Used, at **0.0.82** exactly. |

- **Why 0.0.82:** it is the newest release more than a few weeks old (published 2026-10-21; 0.0.83 and 0.0.84 came out in December). It exports all 21 shaders beUI uses, under the same names.
- **Where it loads:** only in the chunks of those two previews, which load when someone picks beUI on the Carousel or Shader background page. `beui/shims/paper-shaders.tsx` passes the real components through. Where WebGL 2 is missing (jsdom, some locked-down browsers), it draws a still gradient labelled "Still stand-in: WebGL 2 is unavailable". Paper would otherwise throw from an effect, and no error boundary can catch that.
- **Notices:** the build's `third-party-notices.txt` (`apps/playground/vite.config.ts`) carries the LICENSE and NOTICE files of every npm package in the bundle, found from the module graph: Paper's LICENSE and NOTICE from both packages, every `@floating-ui` package, `uqr`, and the rest. A bundled package without a licence file fails the build.
- **Shader code:** each shipped file is headed only "Paper Shaders, https://github.com/paper-design/shaders" and carries no third-party copyright. Three shaders name an "Original algorithm" in their type declarations, which are not shipped: Perlin noise (shadertoy.com/view/NlSGDz), Voronoi (shadertoy.com/view/ldl3W8) and Neuro noise (an x.com post by @zozuar). Paper licenses the code as Apache-2.0 and credits these as sources of the technique, not as copied code under another license. This review takes Paper's license at its word. The Shadertoy pages were not checked. If one of those authors objects, drop that variant from the previews.
- **Not in `@kilnui/react`:** Kiln's own Shader background draws its own WebGL shader and does not use Paper.

## Sources

- Repository: https://github.com/starc007/ui-components (LICENSE, README.md, package.json, AGENTS.md, CONTRIBUTING.md)
- Terms: https://beui.dev/terms (updated 2026-11-15)
- FAQ: https://beui.dev
- Refunds: https://beui.dev/refunds
- Pro site: https://pro.beui.dev
- Paper Shaders: npm tarballs of `@paper-design/shaders` and `@paper-design/shaders-react` at 0.0.76 and 0.0.82 (LICENSE, NOTICE, package.json); https://github.com/paper-design/shaders (LICENSE and its history)
