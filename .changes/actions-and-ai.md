## Breaking

- ActionBar, ExpandingButtonGroup and FloatingButtonGroup are one `Toolbar`. Write `<Toolbar reveal="hover" variant="floating">` for ActionBar, `<Toolbar reveal="one" variant="outline">` for ExpandingButtonGroup and `<Toolbar shape="rounded">` for FloatingButtonGroup. Items run `onSelect` (was ActionBar's `onClick`), a toggle is an item's `pressed` (was `activeId`), `onAction` gets the id, `restingId` replaces ExpandingButtonGroup's `defaultExpanded`, and `tooltipSide` replaces `tooltipPlacement`.
- BookmarkButton, PinButton, LockToggle and MuteToggle are one `IconToggle`: `<IconToggle icon="bookmark" | "pin" | "lock" | "mute">`, or `icon={{ off, on }}` for your own pair. The state is `pressed` / `defaultPressed` / `onPressedChange` and the words are `label` and `pressedLabel`; `showLabel` is now off by default, and the lock starts unlocked.
- MetallicButton is `<Button variant="metallic">`.
- ToolCall, FileDiff, Message, PromptInput and Citations take their words in one `labels` object, with `{placeholders}`: ToolCall's `statusLabels`, `argumentsLabel`, `resultLabel`, `copyLabel`, `retryLabel` and `waitingLabel` are `labels={{ done, arguments, result, copy, retry, waiting }}`; FileDiff's `copyLabel`, `acceptLabel`, `rejectLabel`, `acceptedLabel`, `rejectedLabel`, `foldLabel` and `gapLabel` are `labels={{ copy, accept, reject, accepted, rejected, show, hide, gap }}`; Message's `copyLabel`, `regenerateLabel`, `editLabel`, `helpfulLabel`, `notHelpfulLabel` and `retryLabel` are `labels={{ copy, regenerate, edit, helpful, notHelpful, retry }}`; PromptInput's `sendLabel`, `stopLabel`, `attachLabel`, `removeLabel` and `dropLabel` are `labels={{ send, stop, attach, remove: "Remove {name}", drop }}`; Citations' and CitationsMarker's `newTabLabel` is `labels={{ newTab }}`.
- BellButton's and SplitButton's `ref` now reaches their element; what it used to give (`ring`, `open`, `close`, `highlight`) is `actionsRef`, typed `BellButtonActions` and `SplitButtonActions` (were `BellButtonHandle` and `SplitButtonHandle`). Both take native props, and BellButton's `onClick` gets the event and can `preventDefault()` the open.
- CitationsMarker, ContextMeter and PromptInputModelPicker take `side` instead of `placement`.
- The tokens `--kiln-ai-from` and `--kiln-ai-to` are gone; use `--kiln-ai`. VoiceOrb is a drop of the theme's ink instead of a glossy violet sphere, and GenerationProgress's bar is one flat colour.
- The `ai` tokens are plain ink instead of violet in both themes: message avatars, sparkles, spinners, running steps and progress bars now match the rest of the page. To keep a colour of your own, set `--kiln-ai`, `--kiln-ai-wash` and `--kiln-ai-ink`.

## Added

- Button takes `variant="danger"`; `"destructive"` still works.
- Button takes `href` (with `target`, `rel` and `download`) and renders a link that looks like a button; while disabled or loading it has no address.
- Toolbar items can confirm in place with `doneLabel`, which is spoken, and every Toolbar mode takes separators, badges, shortcuts, pressed toggles, a vertical orientation and a caller's `ref`.
- LikeButton, UpvoteButton, ClapButton, ContextMeter and GenerationProgress take `locale` for the numbers they write (default "en-US").
- HoldToConfirm takes `labels` and `locale` for the hint it gives screen readers; CopyButton takes `labels` for the words it says itself.
- CopyButton, ApprovalRequest, GenerationProgress and AiSparkle take native props and a caller's `ref`; CopyButton runs a caller's `onClick` first and copies nothing if it calls `preventDefault()`.
- SendButton, RefreshButton, DownloadButton, ActionButton and IconToggle keep the width of their longest label, so nothing beside them moves when the label changes.
- Actions and AI pieces mirror in right-to-left pages.
- ApprovalRequest and GenerationProgress take `labels` for every word they write and announce, and ApprovalRequest takes `onStatusChange`.
- BellButton and ConfirmButton take `labels` for the words they announce, and ActionSwap takes `workingLabel`.
- SendButton and RefreshButton take `status` and `onStatusChange`, so a parent can show the working face for its own request, take it back when the request fails, and say when it worked.
- Every button demo now shows the button at work in a recipe app, and the summaries of look-alikes (Like, Upvote and Clap; Confirm, Hold and Slide; Action button and Action swap; Button group, Toolbar and Overflow actions; Resend and Refresh) say when to pick each.
- StreamingResponse, and so Message and ChatPanel, draw a model's Markdown pipe tables as real tables with column headers and alignment; while streaming, a table appears only once its rule row is complete, so it never shows as text first.
- The AI agent demos follow a coding agent fixing a library catalogue's holds queue, with a failing test run, a timed-out fetch, a failed step and a 300-line diff that scrolls in its own box; the AI chat demos follow a research assistant answering questions about bees, with long answers, tables, code and a stopped reply.
- CitationsMarker has a 24 px hit area around its 20 px number.

## Fixed

- Message's hidden actions no longer leave an empty row under each message: they appear in the gap below it.
