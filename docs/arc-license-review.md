# Arc (uiarc.dev): license review

I checked this on 2026-12-10, to decide whether to add Arc's components to Kiln.

- **Maker:** Elia Kuratli, a sole proprietorship in Switzerland trading as Arc.
- **Site:** https://uiarc.dev
- **Free source:** https://github.com/kuratlielia/uiarc

**Verdict:** the free components and blocks are plain MIT. Port them into Porcelain, keeping the MIT notice. Leave Arc Pro out entirely.

## What each part allows

| Material | License | Kiln |
| --- | --- | --- |
| Free tier: 123 components and 22 blocks, on GitHub, on the site and in the `@uiarc` registry | MIT, "Copyright (c) 2026 Elia Kuratli". The license page says: "Free: MIT. Use, change and share it, commercially or not." The terms say: "Nothing in these terms limits what the MIT license allows." | Port allowed, with attribution. |
| Arc Pro: 141 components, 114 blocks, 14 screens and a template | Paid. Among other things it forbids: "Use Pro source to build a product whose main value is the components themselves, such as a UI kit, component library, design system, template, theme or page builder that you sell or give away". | **Left out entirely.** Kiln is exactly that kind of product, and its repository is public. |
| The sample content in previews (names, photos, brand marks), and the Arc name and mark | The terms say the sample content "is not licensed for your product". | Not used. Demos use Kiln's own invented data. |

Unlike UI Stacks, Arc puts no restriction at all on the free tier, so it is fine in a public repository.

## Notes for the port

- **Styling:**
  - Arc styles with CSS modules over its own CSS variables, not Tailwind.
  - A port keeps the behaviour, the markup and the Motion code, and rewrites the styling as Kiln's token utilities.
  - Arc's tokens miss AA in places: muted text is about 4.1:1 and input borders about 1.75:1. Kiln's tokens replace both.
- **API:** Arc uses `forwardRef` and `value` / `onChange`. Normalise each component to Kiln's rules: `value` / `defaultValue` / `onValueChange`, `ref` as a prop, and a JSDoc line on every prop.
- **Dependencies:**
  - About 25 free items use Radix primitives (dialog, dropdown menu, popover, select and others).
  - Arc uses Motion 13; Kiln uses Motion 14.
- **Known bugs:** fix the open GitHub issues on the way: #31 (date picker clipped inside dialogs), #34 (Select pulls focus back), #37 (keyboard users can't reach the sortable table's scroll area), #38 (Tag input announces refused tags) and #43 (Segmented control has no disabled state).
- **Source:**
  - The GitHub repository is generated from Arc's private source. It was last synced on 2026-11-01.
  - A few newer free items exist only on the site and in the `@uiarc` registry. The license page says these are MIT too, but the `@uiarc-pro` registry is Pro.
  - Pin the commit you port from.
- **Never** use `WheatXie/uiarc-pro-reverse`, or any other reconstruction of Arc Pro.

## Sources

- Repository: https://github.com/kuratlielia/uiarc (LICENSE, README.md, package.json, CONTRIBUTING.md)
- License: https://uiarc.dev/license (updated 2026-11-23)
- Terms: https://uiarc.dev/terms (updated 2026-11-23)
- Pricing: https://uiarc.dev/pricing
- Catalog: https://uiarc.dev/llms.txt
