## Breaking

- CardDealer: `zoneLabels` is now `labels`, and each name is optional (`labels={{ pile: "learned" }}`).
- `palette="ai"` is gone from ShaderBackground, ChromaticText and WaveReveal: use `"signal"` or `"viz"`.

## Added

- ContentResolve takes native div props and a `ref` (`id`, `style`, `data-*`, handlers).
- IconMorph takes a `ref` to its svg.
- Effects: each example now shows its effect doing a job on a small observatory's site, and each summary says what it does and when to use it.
- Liquid Glass: `theme.json` says glass needs a photo or real content behind it, with a line on how to add one.
- The site's previews act themselves out: effects play, menus, dialogs and pickers open inside their preview, charts show a tooltip, and gestures and small buttons run once. Reduced motion shows where they end.

## Fixed

- Liquid Glass in Light: secondary buttons and other glass controls no longer look disabled; their glass is white over 80%.
- CardDealer: a `ref` passed to it reaches the table instead of stopping the cards from being laid out.
- CardDealer: in a right-to-left page the deck sits at the start and the pile at the end, and the hand fans the other way.
- TextShimmer, TextMorph, ContentResolve and ScrollProgress follow a right-to-left page: the shimmer and the wipe run from the right, TextMorph's soft edge and ScrollProgress's fill start there.
