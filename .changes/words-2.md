## Added

- `labels` on AudioPlayer, Bracket, CardFolder, Carousel, CodeBlock, FilterToolbar, Kbd and KbdCombo, Leaderboard, Masonry, ProjectFolder, QrCode, SeatMap, SwipeDeck, Timeline, UsageMeter, MentionInput, MorphingSearch, RichTextEditor, ScrubInput, SearchInput, ShortcutRecorder and SignaturePad now covers every word they show or say, screen-reader announcements and key names included. SwipeDeck's `labels` takes any of its keys, not only both `left` and `right`. `shortcutRecorderKeys` and `shortcutRecorderFormat` take the key names as an optional third argument.
- `locale` on Bracket, for the list of round names it announces, and on MentionInput, for channel member counts.

## Fixed

- In a right-to-left page, AudioPlayer, CardFolder, Carousel, CodeBlock's header, ProjectFolder, SeatMap's passenger list, RichTextEditor's quotes and lists, ScrubInput's multiplier and SignaturePad's baseline now sit on the reading side.
