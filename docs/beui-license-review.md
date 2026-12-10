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

## Sources

- Repository: https://github.com/starc007/ui-components (LICENSE, README.md, package.json, AGENTS.md, CONTRIBUTING.md)
- Terms: https://beui.dev/terms (updated 2026-11-15)
- FAQ: https://beui.dev
- Refunds: https://beui.dev/refunds
- Pro site: https://pro.beui.dev
