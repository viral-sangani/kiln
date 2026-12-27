# UI Stacks license review

Checked on 2026-12-10 against the UI Stacks GitHub repository at commit `71248f2` (Dec 8, 2026) and the uistacks.dev License and Terms pages, both "Last updated December 9, 2026". This is a reading of the texts for planning Kiln, not legal advice.

## Where each source stands

| Source | What it says |
| --- | --- |
| `LICENSE` in [nazmijavier/uistacks](https://github.com/nazmijavier/uistacks) | Standard MIT License, "Copyright (c) 2026 UI Stacks (Meya Lab)". It covers the whole repository: `components/**` (the 72 free components), `styles/tokens.css` and the agent skill. |
| npm | There is no UI Stacks npm package. `uistacks`, `ui-stacks`, `@uistacks/ui`, `@uistacks/react` and similar names are all unpublished (404). Upstream distributes by copying files: from GitHub, through a shadcn registry (`https://uistacks.dev/r/<name>.json`), an MCP server, or an agent skill. |
| `package.json` | The repository has none at the root. The only one is `.github/typecheck/package.json`, a private CI manifest (`"private": true`, no name, no license field) that pins React 19.3, Motion 14.14, lucide-react 1.77 and TypeScript 7. |
| README | "This repository holds the free set: **72 components under the MIT license**". It also says Pro "adds 401 more components, 166 blocks and 21 full app templates … Pro code is not in this repository." |
| CONTRIBUTING | "By contributing, you agree that your contribution is licensed under the MIT License." |
| uistacks.dev/license | It separates **free components** (MIT) from **free blocks** and Pro (UI Stacks' own license). |
| uistacks.dev/terms | "Visiting uistacks.dev, using the free components or buying UI Stacks Pro means you accept these terms and the License." |

## What reuse is allowed for the free components

The free components are MIT licensed, and the site's own License page says so:

> Free components: open source under the MIT License: use, copy, change and share them, keeping the license notice.

Under MIT you may use, copy, modify, merge, publish, distribute, sublicense and sell copies. The one condition is that "the above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software." There is no warranty.

The site's prohibitions carve the free components out explicitly:

> Resell, share or give away the components, blocks or templates on their own or as part of a UI kit, template pack, library, theme or design system, paid or free. (The free components are the exception: they are MIT licensed.)

So porting the 72 free components into your own library is allowed, including restyling them, renaming them and mixing them with your own code, **as long as the MIT notice travels with every copy**.

**What Kiln does to comply:**
- Each ported file starts with a header naming UI Stacks, the source path and commit, the copyright line, and what Kiln changed. The header is a `/*!` legal comment, so compilers and minifiers keep it, and it survives into `dist/`.
- `packages/kiln/THIRD_PARTY_NOTICES.md` holds the full MIT text and ships in the package's `files`.
- The playground footer credits UI Stacks for the tiles marked "MIT port".

## Copies in the playground

Since 2026-12-13 `apps/playground/src/originals/uistacks/` holds upstream code so a component page can show the original beside Kiln's version. It is not part of `@kilnui/react`.

- `components/`: 72 free component files at commit `71248f2`. Each is byte-identical to upstream below an added header naming the source path, commit and copyright. No free blocks or Pro code.
- `tokens.upstream.css` (upstream `styles/tokens.css`) and `LICENSE` (the full MIT text) are unchanged copies. `uistacks.css` restates the token values under `.uistacks-original`.
- `previews/` and `wrapper.tsx` are Kiln's own code: the demo scenes and their scope.

The headers are ordinary comments, so a minified build drops them. If a built playground is ever hosted or shared, ship `uistacks/LICENSE` with it.

## What is not allowed, and how Kiln handles it

| Material | License | Kiln |
| --- | --- | --- |
| 72 free components (GitHub) | MIT | Ported, with attribution. |
| 10 free blocks (site only) | UI Stacks license: "Free blocks: for one person or a whole company, under the rules below." The rules forbid putting them in "a UI kit, template pack, library, theme or design system", and only the free components are exempt. | **Not ported.** Kiln's 10 blocks are original. They were designed from the catalog's one-line description of what each block shows and built from Kiln's own components. No block source code was fetched or used. |
| Pro: 401 components, 166 blocks, 21 templates | Paid; "Publish Pro code where anyone can take it" and "Use Pro code as a dataset to train or fine-tune AI models" are both forbidden. | **Left out entirely.** No Pro code was downloaded or used. A local note, `docs/local/pro-patterns.md`, lists only the UI patterns that their public catalog names and descriptions cover, as a brief for your own original designs. Git ignores it, so it is not in the public repository. |
| Brand names and logos in previews | Belong to their owners, "not part of the license". | Not used. Brand mark keeps its neutral letter tile, and all sample data is invented. |

## Two points to keep in mind

1. **"Use the components to build a product that competes with UI Stacks."** The License page forbids this, and its definitions say "components" covers components, blocks and templates "with their code, prompts, tokens and theme CSS". The MIT grant in the repository has no such restriction, and the not-allowed list itself calls the free components "the exception". Still, the Terms say that using the free components means accepting the License. Kiln as a **personal** SDK used in your own products is clearly fine. Publishing Kiln as a public or paid UI kit is the case where Meya Lab could argue it competes. If you ever plan that, get advice first. Kiln's own code is MIT, and since 2026-12-10 its repository has been public on GitHub. It is still a personal kit. It is not published to npm, not promoted, and not offered as a UI kit or product. The inventory of Pro patterns is also kept out of the public repository. If Kiln is ever promoted or published as a UI kit, get advice first.

   **Update, 2026-12-27.** Kiln is now being prepared for everyone: READMEs and a site written for strangers, a one-command install from GitHub Releases, and an npm release once a name is chosen. That is the case described above. This review's reading has not changed, and the advice stands: get it before the first release is announced or published.
2. **Fair use of the site.** The Terms ask visitors not to "scrape it in bulk, or copy Pro code out of the live previews". This work read a handful of public pages once (license, terms, pricing, docs, the component and block catalog) and took code only from the MIT GitHub repository.

## Sources

- Repository: https://github.com/nazmijavier/uistacks (LICENSE, README.md, CONTRIBUTING.md, `.github/typecheck/package.json`), commit `71248f2685ef3b2d70bb7eee8a51eb5d81ebfd71`.
- License: https://uistacks.dev/license
- Terms: https://uistacks.dev/terms
- Pricing and catalog (counts of free and Pro items): https://uistacks.dev/pricing, https://uistacks.dev/llms.txt
