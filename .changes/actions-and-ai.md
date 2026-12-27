## Breaking

- ActionBar, ExpandingButtonGroup and FloatingButtonGroup are one `Toolbar`. Write `<Toolbar reveal="hover" variant="floating">` for ActionBar, `<Toolbar reveal="one" variant="outline">` for ExpandingButtonGroup and `<Toolbar shape="rounded">` for FloatingButtonGroup. Items run `onSelect` (was ActionBar's `onClick`), a toggle is an item's `pressed` (was `activeId`), `onAction` gets the id, `restingId` replaces ExpandingButtonGroup's `defaultExpanded`, and `tooltipSide` replaces `tooltipPlacement`.
- BookmarkButton, PinButton, LockToggle and MuteToggle are one `IconToggle`: `<IconToggle icon="bookmark" | "pin" | "lock" | "mute">`, or `icon={{ off, on }}` for your own pair. The state is `pressed` / `defaultPressed` / `onPressedChange` and the words are `label` and `pressedLabel`; `showLabel` is now off by default, and the lock starts unlocked.
- MetallicButton is `<Button variant="metallic">`.

## Added

- Button takes `variant="danger"`; `"destructive"` still works.
- Button takes `href` (with `target`, `rel` and `download`) and renders a link that looks like a button; while disabled or loading it has no address.
- Toolbar items can confirm in place with `doneLabel`, which is spoken, and every Toolbar mode takes separators, badges, shortcuts, pressed toggles, a vertical orientation and a caller's `ref`.
