## Breaking

- DataGrid's body is now one Tab stop, as in the WAI-ARIA grid pattern: arrow keys, Home, End and Page Up/Down move between cells, and Enter, F2, a double click or typing opens an editable cell. Its table has `role="grid"`; tests that looked for `role="table"` should look for `grid`.
- DataGrid, DataTable: `rowKey` is required in the types when the rows have no `id`. Without either, rows used to share or shift keys. Pass `rowKey={(row) => row.sku}` (DataTable also takes a field name, `rowKey="sku"`).

- AvatarStack is merged into AvatarGroup (from the Avatar module). Write `<AvatarGroup size="xs">` for `<AvatarStack size={24}>` (`sm` 32, `md` 40); `people`, `max`, `spread`, `onPersonClick` and `onMoreClick` are the same.
- AudioPlayer and SortableList: `ref` now reaches the root element like every other component; their play/seek and lift/move controls moved to `actionsRef`, typed `AudioPlayerActions` and `SortableListActions` (were `AudioPlayerHandle` and `SortableListHandle`). Write `actionsRef={player}` for `ref={player}`.
- AudioPlayer: `transcriptLabel` moved into `labels`. Write `labels={{ transcript: "…" }}`.
- StatCard: the per-point names are `pointLabels` (was `labels`), and `labels` now replaces the card's own words, as elsewhere.
- Bookshelf's `tone="ai"` is now `tone="clay"`.

## Added

- AvatarGroup: name tags on hover and focus with a second line (`meta`), faces and the +N chip as buttons (`onPersonClick`, `onMoreClick`), arrow keys between faces, and `labels`.
- AudioPlayer, BrandMark, CodeBlock, Leaderboard, RollingNumber, SortableList, StatCard and Timeline take `className`, `style`, `id`, `data-*`, `aria-*` and event handlers on their root.
- FilterToolbar's counts, JsonViewer, Leaderboard, RollingNumber, StatCard, TimelineScrubber and UsageMeter take `locale` (RollingNumber also `currency`) for the numbers and dates they format.
- AudioPlayer, CardFolder, Carousel, CodeBlock, DataTable, FilterToolbar, JsonViewer, Leaderboard, SortableList, StatCard, SwipeActionsRow, TreeTable and UsageMeter take `labels`, so every word they show or announce can be translated.

- DataTable, DataGrid and TreeTable take `error`: true, a message or your own node shows an error in place of the rows.

## Fixed

- DataGrid: text typed into a cell is saved when its row scrolls out of view, instead of being lost.
- DataGrid: column resize handles are 24 px wide (were 10), and the reorder grip 24 px.
- DataGrid: right-to-left layouts mirror the arrow keys, the resize edge and the drop marker.
- CommentThread no longer lets a caller's `ref` replace its own, which stopped it moving focus after Resolve, Edit and Delete.
- Card: media that comes first reaches the card's top edge in Liquid Glass too, instead of leaving a gap above it.
- Bookshelf, ExpandableText, RollingNumber, StatCard, SwipeActionsRow and TimelineScrubber pass a caller's `ref` on instead of dropping it.
- TimelineScrubber keeps a caller's `aria-describedby` next to its own hint; CommentThread keeps a caller's `aria-label`.
- DataTable, FilterToolbar, JsonViewer, Leaderboard, Timeline, TimelineScrubber and TreeTable mirror in right-to-left layouts, arrow keys included.
