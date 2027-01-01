# Changelog

What changed in each release of Kiln, newest first. What has changed since the last release is in [.changes/](.changes/), one file per area, until the next release gathers it here (`node scripts/changelog.mjs <version>`).

## 0.3.2 (2027-01-01)

### Fixed

- The Analytics dashboard no longer shows a vertical scrollbar beside the issue filters. Tabs still scroll horizontally when space runs out.
- The Social dashboard shows named platform rows with aligned follower counts and changes, and gives its weekday labels more room on phones.
- Appearance settings, chat suggestions and footer links use the full row when space is tight. Access request buttons stack on narrow screens, and Agent activity keeps filenames and timings legible.
- Bump charts fit more periods on a phone before horizontal scrolling is needed. The Usage meter lines up labels and values on narrow screens.
- The Agent activity and Todo list examples leave room for wrapped text. Todo titles can wrap on phones.

## 0.3.1 (2027-01-01)

### Fixed

- Action bar now opens its own demo and API page in every theme. The CLI no longer reports it as removed.
- The install instructions explain how to allow the GitHub release download on npm 12.

## 0.3.0 (2027-01-01)

### Breaking

- Studio now uses Projects and Canvas in place of the workflow tabs. Open live previews from a design menu, and use the avatar for agent settings and version history. Approved sections and controls remain available through MCP.
- Studio now uses your project conversation. Use Design brief and pinned comments in place of the built-in AI chat and its board chat endpoint.
- If you installed Stoneware, Terracotta, Raku, Celadon or Enamel from a checkout, switch the theme in your component, block and stylesheet imports to `porcelain`, then run `kiln install porcelain`.

### Added

- Bisque brings black pill controls, rounded panels and a fired-clay accent to the full Kiln catalog in Light and Dark. Use `@kilnui/react/bisque` and `@kilnui/react/bisque/styles.css`.
- Build a mobile assistant with Agent home, or use Connection stack, Access request, Dot waveform, Amount, Dot tally, Action log and Action bar separately in any theme.
- Filter `kiln list` and `kiln search` by `--layer primitive`, `--layer recipe` or `--layer block`. The CLI and catalog report the layer alongside each item.
- Browse Primitives, Recipes and Blocks in the playground search, filter a category by layer and share the filtered link.
- Liquid Glass buttons and fields use a frosted surface with light that follows the pointer. Primary actions use the theme accent and destructive actions use red.
- Segmented controls and pill tabs lift the selection into a lens as it moves. Drag to select an option or use the arrow keys. The resting selection has no extra outline.
- Liquid Glass now refracts the backdrop in fields, primary actions, floating panels and moving selections. Blocks use frosted panels and rails to keep text, charts and tables readable.
- Project agent shows the most recently active client, its status and last activity in a single panel. Open Manage access to add or revoke a connection.
- Undo and redo canvas edits with Ctrl+Z or ⌘Z and Shift, or use the two new canvas buttons.
- Projects now opens a gallery of fanned previews. Search by project or screen with the slash key, then open a canvas in one click.
- Comment anywhere on an artboard and reply beside the pin. Drag a design into Final to approve it, or return it to Review without losing previous exports.
- Agents can publish a private review and return its link in a single MCP call. Local T3 workspaces can connect without manually creating a project or handling a token.
- Studio opens your first design automatically. Review links take you to the correct board after sign-in.
- Agents can request a first design example with `kiln_project({ guide: true })` before creating a board.
- Arrange, zoom, group, duplicate and comment on Studio artboards, or start with eight views of subscription analytics.
- Use nested layouts and live SDK examples in agent designs, with project-scoped setup for T3 Code.
- Send selected layouts, section requests and feedback to your project agent through MCP.
- Export approved screens, sections or controls and compare your implementation with local screenshots.
- Explore Kiln layouts in a private Studio workspace, connect a project agent over MCP, review alternatives and hand off approved React source. Run `pnpm studio` from a checkout.
- Start at [Kiln](https://kiln.sidemaxx.ing/) to browse the public [UI SDK](https://kiln.sidemaxx.ing/sdk) or open [Studio](https://kiln.sidemaxx.ing/studio/). Use your project agent to generate layouts and review them on the canvas.
- Compare eight variations each on the Button, Badge and Input pages. Edit the label, try another theme without losing your selection, keep favourites in your browser and copy TSX with matching imports.

### Fixed

- Apps that use `Button` or `IconButton` can now skip Motion’s animation engine. Both controls use browser animations and still respect reduced motion.
- The heatmap uses a round table toggle on phones. Select triggers keep a single rim, with a separate outline for keyboard focus and errors.
- Changing the system's reduced-motion preference now takes effect without a reload.
- Primary buttons retain their fill when React loads the glass renderer before the application stylesheet. Preview photos turn off with reduced transparency or forced colors.
- The site's pages come alive sooner on a phone, category pages most of all: what every page shares is one script instead of about fifty, category pages no longer load the Blocks page's code, and scripts and styles are sent without the headers meant for pages.
- Blocks puts preview controls on one line and uses the site theme switcher. Gallery and Studio pages drop repeated summaries and instructions.
- Preview frames now keep an even inset around examples when switching between Porcelain and Liquid Glass.
- Analytics dashboard aligns the sidebar and content, leaves space around the selected metric and keeps its highlight inside the tile. Sticky table headers follow their container corners.
- Select and Multi-select align labels, chips and menu rows with the field. Keyboard navigation keeps the active option in view above the footer.
- Dialog keeps its bottom padding when switching between views of different heights.
- Studio advertises both publishing tools to MCP clients that require one schema per array item. Records tables still require exactly two labels when custom columns are supplied.
- Controlled Input, PasswordInput, SearchInput and Textarea fields now keep typed characters, including on Studio’s sign-up and sign-in screens.
- Controls, menus, dashboards and phone layouts now keep more consistent insets and corner radii. Long titles, dates, file names and actions fit narrow screens more reliably.
- Glass buttons in a dialog or compact header no longer fuse with controls behind them.
- Sankey flows, labels and the first column of rank markers now appear when reduced motion is enabled.
- Gallery previews leave room for menus, notifications, search results and dialogs.

## 0.2.0 (2026-12-27)

### Breaking

- ActionBar, ExpandingButtonGroup and FloatingButtonGroup are one `Toolbar`. Write `<Toolbar reveal="hover" variant="floating">` for ActionBar, `<Toolbar reveal="one" variant="outline">` for ExpandingButtonGroup and `<Toolbar shape="rounded">` for FloatingButtonGroup. Items run `onSelect` (was ActionBar's `onClick`), a toggle is an item's `pressed` (was `activeId`), `onAction` gets the id, `restingId` replaces ExpandingButtonGroup's `defaultExpanded`, and `tooltipSide` replaces `tooltipPlacement`.
- BookmarkButton, PinButton, LockToggle and MuteToggle are one `IconToggle`: `<IconToggle icon="bookmark" | "pin" | "lock" | "mute">`, or `icon={{ off, on }}` for your own pair. The state is `pressed` / `defaultPressed` / `onPressedChange` and the words are `label` and `pressedLabel`; `showLabel` is now off by default, and the lock starts unlocked.
- MetallicButton is `<Button variant="metallic">`.
- ToolCall, FileDiff, Message, PromptInput and Citations take their words in one `labels` object, with `{placeholders}`: ToolCall's `statusLabels`, `argumentsLabel`, `resultLabel`, `copyLabel`, `retryLabel` and `waitingLabel` are `labels={{ done, arguments, result, copy, retry, waiting }}`; FileDiff's `copyLabel`, `acceptLabel`, `rejectLabel`, `acceptedLabel`, `rejectedLabel`, `foldLabel` and `gapLabel` are `labels={{ copy, accept, reject, accepted, rejected, show, hide, gap }}`; Message's `copyLabel`, `regenerateLabel`, `editLabel`, `helpfulLabel`, `notHelpfulLabel` and `retryLabel` are `labels={{ copy, regenerate, edit, helpful, notHelpful, retry }}`; PromptInput's `sendLabel`, `stopLabel`, `attachLabel`, `removeLabel` and `dropLabel` are `labels={{ send, stop, attach, remove: "Remove {name}", drop }}`; Citations' and CitationsMarker's `newTabLabel` is `labels={{ newTab }}`.
- BellButton's and SplitButton's `ref` now reaches their element; what it used to give (`ring`, `open`, `close`, `highlight`) is `actionsRef`, typed `BellButtonActions` and `SplitButtonActions` (were `BellButtonHandle` and `SplitButtonHandle`). Both take native props, and BellButton's `onClick` gets the event and can `preventDefault()` the open.
- CitationsMarker, ContextMeter and PromptInputModelPicker take `side` instead of `placement`.
- The tokens `--kiln-ai-from` and `--kiln-ai-to` are gone; use `--kiln-ai`. VoiceOrb is a drop of the theme's ink instead of a glossy violet sphere, and GenerationProgress's bar is one flat colour.
- The `ai` tokens are plain ink instead of violet in both themes: message avatars, sparkles, spinners, running steps and progress bars now match the rest of the page. To keep a colour of your own, set `--kiln-ai`, `--kiln-ai-wash` and `--kiln-ai-ink`.
- AnalyticsDashboard takes your daily numbers instead of finished figures: pass `dates` and give each metric `values` (with `aggregate`, `change`, `format`); the figure, its change against the range before and the chart are worked out from them. Metrics without `values` still take a fixed `value` and `delta`. `trend` and `deltaUnit` are gone (use `detail`, and `change: "points"`); `series` and `points` are gone (a metric's `values` is its series).
- AnalyticsDashboard's table takes your own rows: `rows` with `columns` (Data table columns), `rowKey`, `filters` for the tabs and `searchText`. The built-in campaign columns and the `AnalyticsDashboardRow`, `AnalyticsDashboardStatus` and `AnalyticsDashboardColumn` types are gone; `defaultHiddenColumns` takes column keys.
- Fewer blocks, named for what they are for (each listed in renamed.json):
  - removed SocialOverview (use SocialDashboard), WorkforceShowcase (use CommandHero), PasskeyLogin (use PasswordlessSignIn), PaintedLogin (use SignIn with your own `art`), SalesToday (use RevenueCard), CtaSection (use CtaBanner with `align="center"`), and the exported block parts Panel, Delta and Sparkline (use Card, StatCard and the Sparkline chart);
  - renamed WorkforceCommand to CommandHero, SignInSteps to PasswordlessSignIn, ResourceSidebar to DualSidebar, SalesKpiRow to KpiRow and CustomerSummary to TopCustomers, with the same props;
  - the three-step SignUp is now WorkspaceSignUp, and SignUp is the one-card form that was SignUpCard.
- KpiRow's `SalesKpi` type is now `KpiRowMetric`.
- SiteFooter no longer reads the clock for its copyright year: pass `year` (from your build or server), or the line reads "© Brand" without one.
- PlannerCalendar's event colour `"violet"` is now `"plum"`.
- `GroupedBar` is gone: use `<BarChart>`, which draws its series side by side unless `stacked` is set, with the same props.
- `ActivityHeatmap` is gone: use `<ContributionChart views={["calendar"]} stats={false}>` with the same `days`, `weeks`, `end` and `unit`.
- `DonutChart` is gone: use `<PieChart variant="donut">`; its `totalLabel` is now `labels={{ total: "…" }}`.
- Every chart's own words moved into a `labels` object with English defaults, exported as `<chart>Labels`: write `labels={{ empty: "…" }}` instead of `emptyLabel`, `labels={{ category: "…" }}` instead of `categoryName`, `labels={{ target: "…" }}` instead of Gauge's `targetLabel`, `labels={{ root: "…" }}` instead of Treemap's `rootLabel`, `labels={{ biggest, average }}` instead of CompareBars' `statLabels`, and `labels={{ filter: "…" }}` instead of LinkGraph's string `groupLabel`.
- `groupLabel` is now `categoryLabel` on LineChart, BarChart and PixelChart, and BumpChart's `periodLabel` is `categoryLabel` too.
- The list of x-axis names is `categories` everywhere: BumpChart's `periods`, SparklineChart's `labels` and CompareBars' `labels` are now `categories`.
- LinkGraph's `noun` is now `unit`.
- Ridgeline's `domain={[min, max]}` is now `min` and `max`.
- CompareBars no longer formats values as US dollars by default; pass `format` for a currency, or `locale` for the number style.
- Line and Bar charts show their legend whenever there is a reference line, and name the line there (`Flood alert 4.00 m`) instead of beside it; pass `legend={false}` for the old look.
- Rating: the words per star moved from `labels` to `levels`; `labels` now holds the words Rating writes itself, and `countLabel="reviews"` is `labels={{ count: "{count} reviews" }}`. A rating of 0 posts "" instead of "0".
- MorphSelect is gone: use `<Select opening="morph">`, which takes the same props plus Select's `hint`, `error`, sizes up to `xl` and `labels`. Its default placeholder is now Select's "Choose…".
- Select's `onValueChange` also gets the picked option, and is no longer called when the same option is picked again.
- TimeInput is gone: use `<TimePicker typeable>`, which has the same hour and minute boxes and opens the picker's list or columns as suggestions.
- Checkbox without `checked` no longer keeps React state: the native box holds it, as a plain check box does. Read it in `onCheckedChange` or from the form.
- ToggleGroup and FilterChips are 32, 36 and 40 px tall at sm, md and lg, as Button is (they were 36 and 40, and 28 and 32); ColorSwatches' sm and lg swatches are 32 and 40 px.
- DataGrid's body is now one Tab stop, as in the WAI-ARIA grid pattern: arrow keys, Home, End and Page Up/Down move between cells, and Enter, F2, a double click or typing opens an editable cell. Its table has `role="grid"`; tests that looked for `role="table"` should look for `grid`.
- DataGrid, DataTable: `rowKey` is required in the types when the rows have no `id`. Without either, rows used to share or shift keys. Pass `rowKey={(row) => row.sku}` (DataTable also takes a field name, `rowKey="sku"`).
- AvatarStack is merged into AvatarGroup (from the Avatar module). Write `<AvatarGroup size="xs">` for `<AvatarStack size={24}>` (`sm` 32, `md` 40); `people`, `max`, `spread`, `onPersonClick` and `onMoreClick` are the same.
- AudioPlayer and SortableList: `ref` now reaches the root element like every other component; their play/seek and lift/move controls moved to `actionsRef`, typed `AudioPlayerActions` and `SortableListActions` (were `AudioPlayerHandle` and `SortableListHandle`). Write `actionsRef={player}` for `ref={player}`.
- AudioPlayer: `transcriptLabel` moved into `labels`. Write `labels={{ transcript: "…" }}`.
- StatCard: the per-point names are `pointLabels` (was `labels`), and `labels` now replaces the card's own words, as elsewhere.
- Bookshelf's `tone="ai"` is now `tone="clay"`.
- CardDealer: `zoneLabels` is now `labels`, and each name is optional (`labels={{ pile: "learned" }}`).
- `palette="ai"` is gone from ShaderBackground, ChromaticText and WaveReveal: use `"signal"` or `"viz"`.
- `MetricStrip` is gone: use `<StatsBand variant="strip">`. Each metric's `delta: { text, trend }` becomes `delta` (a percent number), `deltaLabel` and `goodDirection`.
- `Spinner` keeps five looks: `ring`, `dots`, `bars`, `dot-matrix` and `glyphs`. `dither`, `morph`, `comet`, `scramble` (with `word`), `metaballs`, `newton` and `helix` are gone; `ring` or `dots` fit where they were.
- `Toaster`: `label` is now `labels.region`.
- `NotificationStack`: `label`, `viewAllLabel`, `collapseLabel` and `emptyLabel` are now `labels.title`, `labels.viewAll`, `labels.collapse` and `labels.empty`.
- `PullToRefresh`: the five `*Label` props are now `labels.pulling`, `labels.release`, `labels.refreshing`, `labels.done` and `labels.refresh`.
- `Reactions` and `ReactionPicker`: `placement` is now `side`, and `addLabel` is now `labels.add`.
- `ChangelogEntry`: `readMoreLabel`, `readLessLabel` and `kindLabels` are now one `labels` object (`readMore`, `readLess`, `new`, `improved`, `fixed`).
- `CopyPromptBox`: `copyLabel` and `copiedLabel` are now `labels.copy` and `labels.copied`.
- `TestimonialWall`: the default `aria-label` is now `labels.region`; `aria-label` still overrides it.
- `NewsletterSignup`: `placeholder`, `buttonLabel`, `successTitle`, `resetLabel` and `errorMessage` are now `labels.placeholder`, `labels.submit`, `labels.doneTitle`, `labels.restart` and `labels.failed`; `title` defaults to "Subscribe by email", and `description` and `privacy` have no default.
- `WaitlistForm`: no default `count`, `people`, `shareUrl` or `joinedNote`; pass your own, or the joined state leaves them out. Its words are in `labels`.
- `StickySignup`: its words are in `labels`, and `title` and `description` have no default.
- `NewsletterSignup`, `WaitlistForm` and `StickySignup` no longer pretend to succeed without `onSubscribe` / `onJoin` or `action`: they say the address couldn't be sent.
- MorphPopover is gone: use `<Popover entrance="reveal">`.
- MorphDialog is gone: use `<Dialog entrance="unfold">`, with `view`, `defaultView` and `onViewChange` for its views; `title` and `footer` take a function of the view. Its `placement="bottom"` has no replacement in Dialog: use BottomSheet.
- Popover and Tooltip: `placement` is now `side`, as on every other layer, and both take `align`. Tooltip's `TooltipPlacement` type is now `TooltipSide`.
- Drawer: `side="bottom"` is gone: use BottomSheet, which owns the bottom edge.
- Dialog, Drawer and BloomMenu: `closeLabel` is now `labels={{ close }}`. BottomSheet: `closeLabel`, `handleLabel` and `handleHint` are now `labels={{ close, handle, handleHint }}`.
- ExpandingSearch is gone: write `<SearchInput collapsible>`. Its `/` shortcut became ⌘ or Ctrl with a letter (`shortcut="k"`), and `variant="field" | "surface"` became `"filled" | "outline"`.
- QuantityStepper is gone: write `<NumberInput variant="pill">`, with `onRemove` for the remove button at the minimum.
- SearchInput's `ref` is now the input element, as Input's is, instead of a handle with `focus`, `setOpen` and `setActive`. It takes every native input prop, and `recentLabel` moved to `labels.recent`.
- NumberInput can be emptied: `value`, `defaultValue` and `onValueChange` take `number | null`. Write `onValueChange={(n) => setCount(n ?? 0)}` where you need a number.
- NumberInput's `md` is 36 px tall, as Input's; the old 40 px is `size="lg"`.
- In a percent NumberInput (`formatOptions={{ style: "percent" }}`), the default `step` is 0.01 (one percent).
- AttachmentUpload is gone: write `<FileDropzone>`, which now previews images in a dialog and locks at `maxFiles`. Link and voice-clip rows are not uploads and were dropped.
- PhoneInput's `ref` is now the number input instead of a handle; `PhoneInputHandle` is gone.
- CopyField's and InlineEdit's `ref` is now the element (CopyField's input, InlineEdit's root); their handles moved to `actionsRef`. CopyField's `copyLabel` and `copiedLabel` moved to `labels.copy` and `labels.copied`.
- MentionInput: `placement` is now `side`, as on every other layer: `"top"` or `"bottom"`, the default, and it always flips when there is no room there. Drop `placement="auto"`.

### Added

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
- Every block passes `ref` and the native props of its root on; AppShell, AppearanceSettings, ApprovalWithHistory, BalanceCard, BuildHealth, ChatPanel, DataTests, ErrorBudget, KpiRow, PlannerCalendar, ProfitAndLoss, PromptCache, RevenueCard, TaskTable, TopCustomers, TrendsCard, WorkspaceSidebar and WorkspaceSignUp did not.
- BuildHealth, DataTests and ErrorBudget take a `locale` for the numbers they write.
- Loading and error states for the data cards and RecordsTable: `loading` shows placeholders, `error` shows a message with a retry button when you pass `onRetry`, and `stateLabels` replaces their words. On BalanceCard, BuildHealth, DataTests, ErrorBudget, ProfitAndLoss, PromptCache, RevenueCard, TopCustomers, TrendsCard and RecordsTable. ApprovalWithHistory takes `labels` for the words it writes and a `locale` for the time it stamps on a decision.
- AnalyticsDashboard: metrics pick what the chart draws (`metric`, `defaultMetric`, `onMetricChange`), and the chart dashes the period before underneath; `loading`, `error` with `onRetry`, an empty table state, `labels` for every word it writes, `ref` and the native props of its root.
- Every chart takes `locale` for its numbers, percentages and dates (default `"en-US"`). Plots keep time running left to right on a right-to-left page; text, legends and tooltips follow the page.
- PieChart's `variant="donut"`, with `thickness`, `values` and the total in the middle.
- ContributionChart's `views` (calendar, 3D or both) and `description`.
- Long axis names are spaced out and shortened to fit instead of running into each other, on Line, Bar, Brush, Bump, Composition, Pixel and Streamgraph.
- Combobox takes `size` (sm, md, lg, xl, as Input and Select), `required`, `form`, `labels` and the native props of its text field, which also gets the `ref`.
- DatePicker, DateRangePicker and TimePicker take `size="lg"` and `size="xl"`, `required` and `form`.
- Every choice and date field that posts (Switch, RadioGroup, Select, Combobox, MultiSelect, SegmentedControl, Rating, WheelPicker, Slider, RulerSlider, StepSlider, ArcPicker, ColorPicker and the date and time fields) takes `form` and goes back to its default when its form is reset. Those without a value of their own (RadioGroup, Select, Combobox, MultiSelect, Rating, Switch, the date and time fields) take `required`, which stops the form with the browser's message at the field.
- ColorPicker takes `name` and posts the colour as hex.
- Switch takes `name`, `value` (default "on") and `required`, and posts like a check box.
- MultiSelect, Rating and Combobox take `labels`; ColorSwatches takes `unavailableLabel`; Slider takes `locale`.
- Select takes `opening="morph"` (the field grows into its list in place, with search for long lists), `hideLabel` and `labels`; options take `meta` and `keywords` for it.
- TimePicker takes `typeable`: hour and minute boxes to type the time into, with the list beside them, and a message when the typed time is outside `min` and `max`.
- Calendar, DatePicker, DateRangePicker and TimePicker take `labels` for every word they write or read out; month, weekday and AM/PM names come from `locale`.
- ToggleGroup and FilterChips take `size="lg"`; RulerSlider takes `locale`.
- FilterChips takes a `ref` and the native props of its root.
- RadioGroup, Rating and StepSlider take a `ref` and the native props of their root.
- AvatarGroup: name tags on hover and focus with a second line (`meta`), faces and the +N chip as buttons (`onPersonClick`, `onMoreClick`), arrow keys between faces, and `labels`.
- AudioPlayer, BrandMark, CodeBlock, Leaderboard, RollingNumber, SortableList, StatCard and Timeline take `className`, `style`, `id`, `data-*`, `aria-*` and event handlers on their root.
- FilterToolbar's counts, JsonViewer, Leaderboard, RollingNumber, StatCard, TimelineScrubber and UsageMeter take `locale` (RollingNumber also `currency`) for the numbers and dates they format.
- AudioPlayer, CardFolder, Carousel, CodeBlock, DataTable, FilterToolbar, JsonViewer, Leaderboard, SortableList, StatCard, SwipeActionsRow, TreeTable and UsageMeter take `labels`, so every word they show or announce can be translated.
- DataTable, DataGrid and TreeTable take `error`: true, a message or your own node shows an error in place of the rows.
- ContentResolve takes native div props and a `ref` (`id`, `style`, `data-*`, handlers).
- IconMorph takes a `ref` to its svg.
- Effects: each example now shows its effect doing a job on a small observatory's site, and each summary says what it does and when to use it.
- A colour token, `sheet` (`bg-sheet`): a card lying on other cards, opaque in every theme. Swipe deck, Card dealer and Newsletter signup use it, so in Liquid Glass the cards underneath no longer show through.
- Liquid Glass: `theme.json` says glass needs a photo or real content behind it, with a line on how to add one.
- The site's previews act themselves out: effects play, menus, dialogs and pickers open inside their preview, charts show a tooltip, and gestures and small buttons run once. Reduced motion shows where they end.
- `NewsletterSignup`, `WaitlistForm`, `StickySignup` and `FeedbackWidget` post as real forms: `action` takes a URL or a React form action, with `name`, `method` (POST by default), `error` for the server's message, `status` / `defaultStatus` / `onStatusChange`, and they reset with their form.
- `CookieConsent`: `action` sends each choice to your server first (FormData with `choice` and the allowed categories), shows its error and keeps the bar open if it fails; `error` shows a server message; a screen reader hears when the choice is saved.
- `StatsBand`: `variant="strip"`, per-stat `delta`, `deltaLabel`, `goodDirection` and `comparison`, and `locale`.
- `labels` with English defaults on `Toaster`, `NotificationStack`, `NotificationCenter`, `OnboardingChecklist`, `PullToRefresh`, `ReactionPicker`, `Reactions`, `Countdown`, `DateChip`, `AnnouncementBar`, `AnnouncementPill`, `ChangelogEntry`, `CopyPromptBox`, `TestimonialWall`, `CookieConsent` (`saved`, `failed`) and the sign-up forms; each exports its defaults (`toasterLabels`, `countdownLabels`, ...).
- `locale` on `Countdown`, `DateChip` (words now follow its plural rules), `Progress`, `NotificationCenter`, `AnnouncementBar`, `Reactions`, `ReactionPicker`, `WaitlistForm` and `StatsBand`.
- `AlertBanner`, `EmptyState`, `AnnouncementPill`, `ChangelogEntry`, `CopyPromptBox`, `CtaBanner`, `FeatureTabs` and `TestimonialWall` pass `id`, `style`, `data-*`, `aria-*`, event handlers and (where they have one node) `ref` to their root.
- `Progress`: `fallbackLabel` for the name read when there is no label.
- Popover: `side="left"` and `side="right"`, `align` that follows the writing direction, `entrance="reveal"`, a `labels` prop, and native props and a `ref`, which go on the panel.
- Tooltip: `align`, and native props and a `ref`, which go on the inline wrapper around the trigger.
- Dialog: views (`view`, `defaultView`, `onViewChange`, and `setView` in the render function), with the panel springing to each view's height and focus following; `entrance="unfold"`.
- `LayerContainer` (from `@kilnui/react`): menus, popovers, tooltips, select lists, pickers, dialogs, drawers, sheets, the command palette and toasts opened inside it stay inside its box, for previews, phone mock-ups and embedded panels. A dialog there covers only the container, the page keeps scrolling and keeps focus, and Escape or a press on the page leaves its layers open.
- `useLayerDismiss` (from `@kilnui/react`): Floating UI's `useDismiss` for layers of your own that should respect a `LayerContainer`.
- `labels` for the words a component writes itself, with English defaults: CommandPalette, Lightbox, Pagination, Stepper, Breadcrumbs, MorphingTabs, UserMenu (status and theme names too), BottomSheet (its announcements too), Dialog, Drawer and BloomMenu.
- Native props and a `ref`: Tabs on its root, DropdownMenu on its panel, AlertDialog on its dialog, Breadcrumbs on its nav, Pagination on its root.
- Right to left: arrow keys follow the writing direction in Tabs, Dock, ExpandableTabs, MorphingTabs (Alt+arrows to reorder too), TreeView, Pagination, UserMenu's switches and BloomMenu; DropdownMenu opens submenus to the left; chevrons, connectors, close buttons, padding and Tabs' scroll fade mirror.
- A production build now ships only the styles of the Kiln components the project imports: about 5.6 KB of compressed CSS for one Button, 10.6 KB for ten components, instead of 44 KB for every theme. Dev servers still get the whole theme. `KILN_STYLES=all` turns this off; `KILN_STYLES_DEBUG=1` prints what was chosen.
- Install with one command, no clone: `npx -y https://github.com/viral-sangani/kiln/releases/latest/download/kiln-ui.tgz install porcelain`. It adds Kiln by its versioned release address (the lockfile pins it, nothing large is committed), works with npm, pnpm, Yarn and Bun, sets up Tailwind CSS 4 in a Vite or Next.js app that has none, stops with an explanation when React 19 or Tailwind 4 is missing, and is safe to run again.
- `kiln show <old name>` and `kiln search` say what replaced a component that was removed or merged (from `renamed.json`, which ships in the package).
- The READMEs, `llms.txt`, the site's Copy prompt and its install steps are written for anyone: install from a release, a first component, themes, styles, dark mode, forms, server rendering and browsers.
- Component pages say what the component does, link its source on GitHub, and copy a short prompt for your coding agent ("Copy for your agent").
- Component pages show the import line and every prop (name, type, default, what it does, which are required), readable on a phone.
- The home page shows Porcelain and Liquid Glass side by side; picking one changes the prompt and the whole site. It also lists the steps to add Kiln by hand.
- The header has the theme, Light or Dark, and a link to GitHub, and a menu with every category on phones and tablets.
- Category tiles say what each component does, and the grid has no gaps.
- An address that names nothing suggests the nearest components and opens the search; a renamed component's old address points to its successor.
- The Tokens page says what each token is for under its swatch.
- Liquid Glass previews stand on a photograph of a fjord, in morning fog in Light and at night in Dark, so you see the glass bend something real.
- Every page of the site arrives as finished HTML, built ahead of time for both themes, and shows whole before any script runs. Each page carries the styles it paints with, so on a mid-range phone on slow 4G its content appears in about 0.8 seconds instead of 3.3 to 5.7, and a component page answers clicks in 3 seconds instead of 3.9 (4.9 in Liquid Glass); on a desktop, pages are complete in about a tenth of a second instead of 0.4.
- A category page's previews start their code only when they come within a screen of view, so a phone no longer downloads and starts 35 previews at once.
- Back and Forward return to where you were on the page, and a tab left open across an update reloads once instead of breaking.
- Each page has its own title, description, canonical address and share image; the site has a sitemap.xml and robots.txt.
- An agent can read the catalog without installing anything: https://kiln.sidemaxx.ing/llms.txt and /catalog/<theme>/<slug>.md, as plain text.
- Addresses of renamed components lead to the new ones, in both themes.
- `size` (`sm`, `md`, `lg`) on CurrencyInput, ChipInput and OtpInput (which also has `xl`, its default), and `lg` on NumberInput and SearchInput.
- `name`, `form` and `required` on ChipInput; `form` and `required` on NumberInput, OtpInput and CurrencyInput; `currencyName` on CurrencyInput to post the currency code.
- `labels` on SearchInput, NumberInput, CurrencyInput, OtpInput and ChipInput, for every word they show or say; `locale` on SearchInput for the result count.
- SearchInput shows a result count (`results`), and has `variant` (`outline`, `filled`, `ghost`).
- NumberInput, OtpInput and ChipInput take native props and a `ref`.
- `name`, `form` and `required` on FileDropzone (it posts the files themselves), RichTextEditor (it posts the HTML), SignaturePad (it posts the signature as SVG) and ShortcutRecorder; `name` and `form` on InlineEdit; `form` on CopyField, PhoneInput and MorphingSearch. Each goes back to its default on a form reset, also when it sits outside its form and is tied to it by `form`.
- `labels` on Input, Textarea, PasswordInput, PhoneInput, FileDropzone, MorphingSearch, CopyField and InlineEdit; `lg` on CopyField and PhoneInput; `size` (`sm`, `md`, `lg`) on PasswordInput and `sm` on Textarea.
- MorphingSearch, SignaturePad, ShortcutRecorder, CopyField and InlineEdit take native props and a `ref`.
- `labels` on ClapButton, IconToggle, ShareButton, SlideToConfirm, AgentActivity, TodoList, ContextMeter, ImageGeneration, MessageList, Reasoning, ArcPicker, BillingTogglePrice, ColorPicker, FilterChips, Poll, RulerSlider, Slider, StepSlider, Switch, ThemeToggle, WheelPicker, PriorityIcon, Skeleton layouts, StatusIcon, ResizablePanels, DropdownMenu and the others that already had it now covers every word they show or say.
- `locale` on Poll and ResizablePanels; Context meter and Generation progress write percentages in theirs.
- `labels` on AudioPlayer, Bracket, CardFolder, Carousel, CodeBlock, FilterToolbar, Kbd and KbdCombo, Leaderboard, Masonry, ProjectFolder, QrCode, SeatMap, SwipeDeck, Timeline, UsageMeter, MentionInput, MorphingSearch, RichTextEditor, ScrubInput, SearchInput, ShortcutRecorder and SignaturePad now covers every word they show or say, screen-reader announcements and key names included. SwipeDeck's `labels` takes any of its keys, not only both `left` and `right`. `shortcutRecorderKeys` and `shortcutRecorderFormat` take the key names as an optional third argument.
- `locale` on Bracket, for the list of round names it announces, and on MentionInput, for channel member counts.
- Appointment calendar and Planner calendar take `labels`: every word they write, shown or read aloud, including announcements, the booking dialog's, and the words of the Select, Date picker and Time picker inside the booking dialog.
- Appointment calendar and Planner calendar take `locale` (default "en-US") for weekdays, months, times, ranges and prices; times follow its clock unless Planner's `hour24` says otherwise. Appointment calendar also takes `weekStartsOn`, which defaults to the locale's first day of the week when a `locale` is given, and to Monday without one, as before.
- Appointment calendar and Planner calendar work right to left: the time gutter, bookings, panels and arrows mirror, and the arrow keys follow the writing direction.
- Dispatch board and Week dashboard take `labels`, and Task table takes `wordLabels` (its `labels` already lists the tags tasks carry), for every word they write themselves, including what screen readers hear, the menus, empty states and forms, and the words of the Dialog, Drawer, Select, Time picker, Input, Textarea, Date chip, Data table and Pagination inside them.
- Dispatch board, Week dashboard and Task table take `locale` (default "en-US") for their dates, times and numbers: Task table no longer writes English month names, and Dispatch board's hour axis and new visit form follow the locale's clock.
- Company record, Contact record, Designer profile and Social dashboard take `labels`: every word they write themselves, on screen and for screen readers, in menus, dialogs, empty states and announcements, can be replaced, and they pass the close and "Show more" words on to their dialogs, drawer, popovers and breadcrumbs.
- Company record and Designer profile take `locale` for the counts they write; Designer profile lists its featured links the locale's way ("A, B, and C" in English), and Social dashboard writes its shares as the locale's percentages.
- Sign in, Sign up, Workspace sign up, Passwordless sign in, Appearance settings, Contact section, App shell, Workspace sidebar and Dual sidebar take `labels`, so every word they write themselves can be translated, including what they announce to screen readers and the words of the fields, menus and buttons inside them. The four sign-in blocks use the same keys for the same words (`email`, `emailRequired`, `continueWith`, ...).
- Appearance settings takes `locale` for the largest logo size it writes ("Up to 1.5 MB" becomes "Bis 1,5 MB" in `de-DE`).
- Every word these blocks write themselves can be replaced through a `labels` prop: BalanceCard, BlogGrid, BuildHealth, ChangelogFeed, ChatPanel, CommandHero, ComparisonTable, DataTests, ErrorBudget, FaqSection, HeroSection, NotFound, PageHeader, PlanComparison, ProfitAndLoss, PromptCache, RecordsTable, RevenueCard, SiteFooter, SiteHeader, TopCustomers and TrendsCard; AnalyticsDashboard's labels also name its sidebar (`sidebar`).
- These blocks pass words on to the Kiln components inside them: `chartLabels` (BalanceCard, ProfitAndLoss, RevenueCard, TrendsCard), `paginationLabels` (BlogGrid, RecordsTable), `tableLabels` and `toolbarLabels` (RecordsTable), `messageLabels` and `promptLabels` (ChatPanel), `breadcrumbsLabels` (PageHeader) and `copyLabels` (HeroSection).
- PlanComparison takes a `locale` for its default prices.
- ChangelogFeed, FaqSection, HeroSection, PageHeader, SiteFooter and SiteHeader read right to left: their arrows turn around, and the header's current-link bar and the feed's bullets and notes sit on the reading side.

### Fixed

- Message's hidden actions no longer leave an empty row under each message: they appear in the gap below it.
- Blocks lay out right to left: their padding, margins, borders, corners and text alignment follow the writing direction.
- A `ref` passed to AppointmentCalendar, BlogGrid, CompanyRecord, ComparisonTable, ContactRecord, DualSidebar, SiteHeader or WeekDashboard no longer replaces the block's own, which stopped things like a press inside SiteHeader keeping its menu open.
- BuildHealth works out how far under target it is from the rounded figure it shows, so 88% against 90% reads "2 pts under", not "1.9".
- A `ref` passed to a chart no longer breaks it: Gauge read 0%, and PieChart, SparklineChart and HourHeatmap drew nothing.
- On touch screens a tooltip stays after the finger lifts, until the next tap elsewhere, on LineChart and ten other charts.
- A LineChart with 3,000 points answers the pointer at once; moving over it took 40 ms a step.
- HourHeatmap and every chart with computed positions now match between the server and the browser, so pages built ahead of time no longer fail hydration.
- Streamgraph only names a band where the name fits inside it.
- WaffleChart sits beside its legend once there is room, instead of leaving empty space, and long legend names wrap in WaffleChart and PieChart.
- BumpChart fits every period on a phone, and SankeyChart fades its edge while more of it is scrolled out of view.
- Gauge's scale ends, SlopeChart's column names, FunnelChart's large counts and CompareBars' long names no longer wrap onto two lines or overlap.
- RingStats with no rings shows "No data yet" instead of crashing.
- BrushChart draws negative values below zero instead of flattening them onto it.
- A LineChart value with a gap on both sides shows as a dot instead of disappearing.
- Ridgeline's axis writes large numbers short ("1.2B") unless you pass `format` or `formatAxis`.
- PieChart's biggest slice wears the accent, as the donut's does, and its slices stay solid in Liquid Glass.
- Any accent hue works: in Porcelain the first chart series now stays apart from the second at every `--kiln-signal-hue`, as it does in Liquid Glass, and text on Treemap tiles and the accent on menus keep their contrast.
- Checkbox, Switch, RadioGroup, TaskCheck, ChipInput, MentionInput and ShortcutRecorder: when disabled, the description or hint stays readable instead of fading with the control, since that is where the reason stands.
- Date ranges and times are written with plain spaces, so a DateRangePicker or TimePicker with a value no longer fails hydration when the page is built on a server. New helpers `sameSpaces`, `formatDate` and `formatRangeWith` in `core/dates` do the same for your own formats.
- Checkbox and TaskCheck show what react-hook-form's `register` writes, and a form reset. TaskCheck's `ref` reaches its checkbox.
- Switch posts its `name`.
- RadioGroup, Combobox and the date and time fields post nothing while disabled.
- Combobox inside a Dialog shows its list: it is portalled and placed like Select's.
- MultiSelect with `searchable={false}` moves through its options with the arrow keys, Home and End; Enter and Space pick the highlighted one instead of pressing "Select all".
- Slider with `defaultValue={40}` is typed as a number, not as `40`, and the positions it writes into the page are rounded.
- Switch, and Checkbox without a label, have 24 px targets.
- Calendar keeps its arrow keys when the caller passes a `ref`.
- Calendar's month arrows and range highlight point the right way in a right-to-left layout.
- SegmentedControl's, Rating's and ToggleGroup's arrow keys follow a right-to-left layout, and ToggleGroup's joined fills sit the right way round in one.
- ToggleGroup keeps its keyboard when the caller passes a `ref`.
- Select's list never runs past the edge of a phone: long descriptions wrap.
- DataGrid: text typed into a cell is saved when its row scrolls out of view, instead of being lost.
- DataGrid: column resize handles are 24 px wide (were 10), and the reorder grip 24 px.
- DataGrid: right-to-left layouts mirror the arrow keys, the resize edge and the drop marker.
- CommentThread no longer lets a caller's `ref` replace its own, which stopped it moving focus after Resolve, Edit and Delete.
- Card: media that comes first reaches the card's top edge in Liquid Glass too, instead of leaving a gap above it.
- Bookshelf, ExpandableText, RollingNumber, StatCard, SwipeActionsRow and TimelineScrubber pass a caller's `ref` on instead of dropping it.
- TimelineScrubber keeps a caller's `aria-describedby` next to its own hint; CommentThread keeps a caller's `aria-label`.
- DataTable, FilterToolbar, JsonViewer, Leaderboard, Timeline, TimelineScrubber and TreeTable mirror in right-to-left layouts, arrow keys included.
- Liquid Glass in Light: secondary buttons and other glass controls no longer look disabled; their glass is white over 80%.
- Liquid Glass: a button, icon button or card on a faint well (`bg-inset`, `bg-tint`) no longer comes out dark in Light or white in Dark. The glass now reads the colour behind it through see-through surfaces, instead of taking the nearest one as solid.
- CardDealer: a `ref` passed to it reaches the table instead of stopping the cards from being laid out.
- CardDealer: in a right-to-left page the deck sits at the start and the pile at the end, and the hand fans the other way.
- TextShimmer, TextMorph, ContentResolve and ScrollProgress follow a right-to-left page: the shimmer and the wipe run from the right, TextMorph's soft edge and ScrollProgress's fill start there.
- `CookieConsent`, `FeedbackWidget`, `NotificationStack`, `OnboardingChecklist`, `PullToRefresh` and `ReactionPicker` pass your `ref` to their root and keep working, instead of dropping it.
- `AnnouncementBar` on a narrow screen (below 35rem) shows its message again, instead of an empty band with the controls on the left.
- A toast with one very long word wraps it instead of overflowing the card.
- Right-to-left pages: padding, close buttons, arrows, progress fills and arrow keys in the feedback and marketing components follow the writing direction.
- `NotificationStack`'s cards have their shadows, so the folded stack reads as cards and not as one block.
- Popover: closed by its parent (`open` set to false) while focus is inside, it hands focus back to the trigger instead of dropping it on the page.
- ContextMenu: a right-click or long press inside a nested ContextMenu opens only the inner menu. It also takes `onContextMenu`, and a caller's `ref` no longer replaces its own.
- Tabs: a tab whose value has a space or other character not allowed in an id, such as "Free plan", now names its panel.
- Drawer and BottomSheet: a drag that asks to close springs back when the parent keeps `open` true, instead of leaving the panel gone over a page that stays blocked.
- Popover: a date picker, time picker, multi-select, select, menu or dialog opened inside it no longer closes it. Escape closes the innermost layer first.
- Drawer: the panel no longer sits about 44 px off its edge once focus moves into it.
- ExpandableTabs, MorphingTabs, PreviewRail and BloomMenu: a caller's `ref` now reaches the root element; before it was dropped.
- UserMenu: the highlight in the status and theme switches slides the right way right to left.
- MorphingTabs: the open tab and its panel are one shape, without a double edge between them in Liquid Glass or square corners behind the rounded ones.
- Select: the list stays inside the screen, or the `LayerContainer` it opens in, when its options are wider than that.
- Tabs: keeping the selected tab in view no longer throws where `scrollBy` is missing.
- Popover: `entrance="reveal"` draws no arrow with reduced motion either, so it looks the same both ways.
- The package is 2.4 MB instead of 4.7 MB: it no longer ships its TypeScript sources or source maps. Imports stay the same.
- `LICENSE` is the plain MIT text, so GitHub and package tools read it as MIT; the other projects' notices stay in `THIRD_PARTY_NOTICES.md`.
- Names and values with `$$` or `$&` in them, such as a file called "Cash $$.pdf", are read out and shown as written in every label.
- `kiln install` stops before changing anything when React is older than 19.2 or Tailwind CSS older than 4.1, and prints the command that updates them.
- `kiln install` handles a Vite config whose imports span several lines, steps over broken links and never writes outside the project; `--no-write` leaves every file alone; package.json keeps its indentation. On Windows, npm, pnpm and Yarn now start.
- `richTextEditorToMarkdown` reads an HTML string without loading or running anything in it, and Planner calendar's Join button opens web addresses only.
- On right-to-left pages, animated numbers and words keep their order: Rolling number, Slot text, Text morph, Text reveal, Scroll reveal, Chromatic text and the buttons whose label rolls. Arabic and other joined scripts move word by word, so their letters stay joined.
- Tree view, Comment thread, Image compare, Timeline scrubber, Avatar groups, Copy field and Phone input follow the page's direction. Charts, JSON and phone numbers stay left to right on every page.
- Carousel can be dragged and flicked on right-to-left pages, and its arrows, arrow keys and cylinder turn around. The thumbs of Switch and Theme toggle, Usage meter's bar, Reasoning's side line and Arc picker's brackets sit on the right side.
- Code block, File diff, Audio player, Step slider, card numbers, countdowns and key hints read left to right on every page.
- Blocks write the change beside a figure in their `locale`.
- The `rtl:` and `ltr:` styles follow the nearest `dir`, so a left-to-right part of a right-to-left page is not mirrored.
- A component page's theme switch offers only Kiln's themes; another library's original is under "Compare with …" instead.
- Category covers on the home page wear the chosen theme (Liquid Glass showed Porcelain's).
- The Blocks page has the block in its HTML, and full screen still keeps what was typed in it.
- One search on the home page instead of two.
- Liquid Glass pages no longer flash in Porcelain's look while they load.
- The site is served with a content security policy, HSTS and the other usual security headers, and hashed files are cached for a year.
- Input, Textarea, PasswordInput and SearchInput leave the field to the browser unless `value` is passed, so react-hook-form's `register`, `reset()` and `setValue()`, autofill and a form reset show in the field, and the clear button, the counter and the height follow what is really in it. Clearing runs `onChange`, so a form library hears it.
- A caller's `ref` no longer breaks CurrencyInput, which kept losing digits.
- CurrencyInput keeps a minus sign, and posts a plain number (1234.50) instead of the formatted text.
- NumberInput reads typed numbers in the locale's own marks (2,75 in German), and typing 60 in a percent field gives 60%, not 6,000%.
- NumberInput, OtpInput, CurrencyInput, ChipInput, PhoneInput, MorphingSearch and CopyField post nothing while disabled, and go back to their default on a form reset, including after a React form action.
- ChipInput adds what was typed on Enter, not the first suggestion, unless one was picked with the arrow keys; its remove buttons catch the pointer over 24 px.
- Text fields lay out right to left: padding, margins and the phone country menu follow the writing direction, and the password meter fills from the start.
- Fields placed outside a form with `form="id"` now go back to their first value when that form resets.
- Sliders, ratings, pickers, the signature pad and the file drop zone turn off inside a disabled `<fieldset>`, as native controls do.
- ⌘K moves to one place only when a search field and a command palette share a page.
- A Checkbox kept at `checked="mixed"` stays mixed after a click its parent ignores.
- In a right-to-left page, AudioPlayer, CardFolder, Carousel, CodeBlock's header, ProjectFolder, SeatMap's passenger list, RichTextEditor's quotes and lists, ScrubInput's multiplier and SignaturePad's baseline now sit on the reading side.
- Appointment calendar and Planner calendar: times and prices rendered on a server now match the browser's, which writes different invisible spaces.
- Social dashboard: in a right-to-left page the activity grid's left and right arrow keys now move the way the days run.
- Contact record: a pinned local time writes plain spaces, so a page built ahead of time matches the browser's.
- Right to left, the arrow keys in Appearance settings' swatches, Contact section's channel list and Workspace sidebar's groups follow the writing direction, and App shell's drawer, Workspace sidebar's and Dual sidebar's badge dots and Passwordless sign in's check sit on the correct side.
- SiteHeader's ← and → follow the writing direction on a right-to-left page.
- ProfitAndLoss's chart, BlogGrid's pager and filter counts, and TrendsCard's default figures now follow `locale` instead of always writing en-US numbers.

### Changed

- The package is called `@kilnui/react`; it was `@kiln/ui`. Run `kiln install <theme>` again to move a project: it swaps the dependency and the stylesheet import, and tells you to change `@kiln/ui` to `@kilnui/react` in your code.
