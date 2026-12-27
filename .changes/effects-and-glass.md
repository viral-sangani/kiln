## Breaking

- CardDealer: `zoneLabels` is now `labels`, and each name is optional (`labels={{ pile: "learned" }}`).

## Fixed

- CardDealer: a `ref` passed to it reaches the table instead of stopping the cards from being laid out.
- CardDealer: in a right-to-left page the deck sits at the start and the pile at the end, and the hand fans the other way.
