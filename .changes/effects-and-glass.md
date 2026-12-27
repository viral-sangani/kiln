## Breaking

- CardDealer: `zoneLabels` is now `labels`, and each name is optional (`labels={{ pile: "learned" }}`).

## Added

- ContentResolve takes native div props and a `ref` (`id`, `style`, `data-*`, handlers).
- IconMorph takes a `ref` to its svg.

## Fixed

- CardDealer: a `ref` passed to it reaches the table instead of stopping the cards from being laid out.
- CardDealer: in a right-to-left page the deck sits at the start and the pile at the end, and the hand fans the other way.
- TextShimmer, TextMorph, ContentResolve and ScrollProgress follow a right-to-left page: the shimmer and the wipe run from the right, TextMorph's soft edge and ScrollProgress's fill start there.
