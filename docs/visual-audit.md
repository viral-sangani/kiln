# Kiln visual audit · 29 December 2026

[Review the 267 items](visual-audit.csv). The inventory covers 76 primitives, 147 recipes and 44 blocks. Each row is one catalog entry shared by Porcelain and Liquid Glass. The notes identify what was inspected and where a fix landed.

| Area | Reviewed | Updated |
| --- | ---: | ---: |
| Primitives | 76 | 27 |
| Recipes | 147 | 33 |
| Blocks | 44 | 26 |
| **Total** | **267** | **86** |

49 entries received SDK fixes, 44 received example changes and 12 received preview changes. These groups overlap. A change in a shared component can also affect other entries.

## What was checked

- Chrome rendered the live component page for each item at 1440 and 390 CSS pixels, in light and dark mode for both themes. That makes eight initial views per item, 2,136 per pass.
- Reviewers inspected screenshots in groups, opening individual images for detail. They checked nested corners, surrounding space, alignment, missing content, label wrapping, contrast over the photograph and whether controls obscured one another.
- Separate interaction checks sampled menus, dialogs, toolbars, calendar entries, drawers, chart selections and error states. The gallery also has scripted checks at 320px for the dashboard. The inventory counts resting views only.
- The second pass repeated the captures and layout measurements. Examples with fixes received additional visual checks. The checks cover Chrome with emulated widths and reduced motion. They do not establish behavior on every device, browser, text size or interaction path.

## Remaining review flags

Both runs completed without a page or preview scrolling horizontally outside its frame. The frame check also found matching left and right insets and concentric preview corners. Those checks alone would have missed the missing chart marks and obscured buttons.

The number of distinct examples where text exceeded a clipped element fell from 43 to 8. The eight still use shortened text in limited space. Check these when adapting the demos to longer content.

- Copy button, AI sidebar and Morphing tabs shorten URLs, conversation names and tab titles.
- Planner calendar and Treemap constrain labels inside narrow time slots and small areas.
- JSON viewer, Swipe actions and Timeline shorten long values, mail excerpts and attachment names.

The measurement pass also flagged ten examples with controls outside the initial viewport of a scroll area or swipe row. Seven had a nested shape whose radius differed from the simple concentric formula. These include standalone icons and controls inside a padded panel. A freestanding icon need not follow the panel’s curve.

## Examples of changes

- Separated glass controls in different containers. A dialog button could blend with its trigger through the scrim, and folded actions could erase part of the add button in a compact page header.
- Restored Sankey paths and labels and the first column of the bump chart when the browser requests reduced motion. The charts had dimensions even when their contents stayed invisible.
- Adjusted calendar labels to the width of each appointment. Kept content out from under floating panels and made space for complete time rows.
- Gave filenames and long titles room to wrap, and kept the moon away from the heading in the parallax example.

## Repeat the checks

From a checkout with dependencies installed, run `pnpm catalog` and `pnpm check`. The browser checks include nested corners, dashboard gutters, table alignment, open selection menus, rank markers, Sankey rendering and optical controls.

To capture the current build, run the following from the repository root.

```sh
pnpm --filter @kiln/playground exec node scripts/audit-visual.mjs
```

The default output is `apps/playground/.cache/visual/`. Use a different directory for each build you intend to compare. Each example has a PNG per mode and a JSON measurement file per width and theme. For a smaller pass, set the category or slug pattern and widths.

```sh
KILN_VISUAL_ONLY='^(charts|blocks)/' KILN_VISUAL_WIDTHS=390,1440 KILN_VISUAL_OUT=.cache/charts-and-blocks \
  pnpm --filter @kiln/playground exec node scripts/audit-visual.mjs
```

`KILN_VISUAL_JOBS` controls the number of concurrent pages. `KILN_VISUAL_SETTLE_MS` sets the wait after each mode change. `KILN_VISUAL_RESUME=1` reuses complete pairs in the same directory when resuming an interrupted run.

Inspect measurement flags in context. A clipped label might be a long URL with an accessible copy action. A control outside the visible area might be a tab in a scrollable strip. Dense calendars, diagrams, diffs and tables retain internal scrolling. Confirm that the content can be reached and that the surrounding page stays within its viewport.
