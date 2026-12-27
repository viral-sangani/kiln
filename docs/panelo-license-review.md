# Panelo UI: license review

I checked this on 2026-12-10, to decide whether to add Panelo UI's items to Kiln.

- **Maker:** Raycanvas AI.
- **Site:** https://www.paneloui.com
- **Source:** https://github.com/raycanvas-ai/paneloui

**Verdict:** the free items are MIT. Port selected ones into Porcelain as blocks, keeping the MIT notice, and leave out the third-party material listed below. Leave Panelo Pro out entirely.

## What each part allows

| Material | License | Kiln |
| --- | --- | --- |
| Free tier: 28 page-level items (dashboards, tables, calendars, settings, CRM pages, logins, sidebars and charts), each in a UI SDK edition and a Base UI edition | MIT, "Copyright (c) 2026 Raycanvas". The licence page says: "Free components and the free template. MIT licensed, like the repository. Use them anywhere, for anything, including client and commercial work." | Port allowed, with attribution. |
| Panelo Pro: 17 items, plus the Pro templates and style skills | Paid. "Don't redistribute or resell the Pro source itself: not as a component library, UI kit, template or theme, not in a public repository, and not through a tool that generates code from it." | **Left out entirely.** |
| Third-party material inside the free repository | See the list below the table. | Not copied. Kiln uses lucide-react and its own motion. |

The third-party material in the free repository:
- **Transitions.dev snippet:** the "Texts reveal" snippet in `styles/globals.css` keeps the Transitions.dev license. That license requires a paid plan to use the transitions "inside templates, themes, starter kits, and UI kits".
- **Remix Icon:** under the Remix Icon License v1.0.
- **Keyline icons.**
- **App logos:** the Split Login Page shows other companies' logos, which are trademarks.

The free tier has no further restrictions, so it is fine in a public repository.

## Notes for the port

- **Shape of the items:** the free items are whole pages with demo data and their own token names, such as `text-text-primary`. Porting means splitting each page into Kiln blocks built on Kiln's components and tokens.
- **Edition:** prefer the Base UI edition. The UI SDK edition pins the pre-release `@ui-sdk/*` 0.1.0-beta.2.
- **Motion:** Panelo animates with CSS only. Kiln's blocks use Motion and `useReduceMotion`.
- **Pinning:** the project is about three weeks old and has one committer, so pin the commit you port from.

## The playground's Panelo previews

The playground's component pages can show Panelo's own free items next to Kiln's ports, under the Panelo look. The items come from the Base UI edition at commit e619cf0 under MIT. `apps/playground/src/originals/panelo/build.mjs` compiles them into `panelo/bundle`. The licences of everything in that bundle are in `bundle/LICENSES.txt`, and `panelo.tsx` carries the attribution header. The logos, photos and Transitions.dev snippet are left out, and stand-ins replace them. Each preview runs in a sandboxed frame with no network access. The bundle (about 1.8 MB) loads only when a Panelo preview is shown, and it ships only in the playground, never in `@kilnui/react`. The code panel beside a preview always shows Kiln's code, labelled with Kiln's theme, never Panelo's.

## Sources

- Repository: https://github.com/raycanvas-ai/paneloui (LICENSE, README.md, package.json, AGENTS.md, styles/globals.css)
- Licence: https://www.paneloui.com/legal/licence (updated 2026-11-24)
- Terms: https://www.paneloui.com/legal/terms
- Refunds: https://www.paneloui.com/legal/refunds
- Catalog: https://www.paneloui.com/llms.txt
