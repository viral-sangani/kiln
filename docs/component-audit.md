# Kiln component audit

Keep **257** items as they are, consider **10** for consolidation and remove **none**. All **267** slugs and public imports stay available. The proposed merges would share implementation code behind the current APIs. Each needs an adapter or a new rendering option before it can preserve existing behavior.

| Layer | Keep | Merge | Remove | Total |
| --- | --- | --- | --- | --- |
| Primitive | 75 | 1 | 0 | 76 |
| Recipe | 138 | 9 | 0 | 147 |
| Block | 44 | 0 | 0 | 44 |
| **Total** | **257** | **10** | **0** | **267** |

## How to use the audit

Start with the **76 primitives** for reusable controls, layouts and data displays. Even complex controls such as a virtualized grid or a date range picker work across domains. Choose a **recipe** for a particular workflow, composition, gesture, effect or specialized visualization. A **block** is a complete section from the existing blocks category.

The audit counts Porcelain’s 223 components and 44 blocks once. Themes that re-export them share the same decisions. Each entry was checked against its [source](../packages/kiln/src/themes/porcelain) and [summary and live example](../apps/playground/src/demos/porcelain). The [interaction tests](../apps/playground/test) help distinguish controls with similar demos. The tables follow the [category list](../apps/playground/src/demos/types.ts) and demo order. Combine the category ID and slug to find the corresponding `category/slug` in the [layer map](../apps/playground/src/demos/layers.json).

**Keep** means the item has a distinct job worth maintaining. It can still share helpers. **Merge** means the named target could own the common behavior while the original export stays as a compatible wrapper. **Remove** would require a safe replacement with no remaining behavior or useful entry point to preserve. No item met that bar. Layer and verdict are independent. For example, a segmented control remains a useful primitive even if it shares its selection logic with a radio group.

## Migration risks

- Start with the visual treatments in `ArrowButton`, `TaskCheck` and `PriorityIcon`. Check actual sizes, native refs, label associations, form resets, decorative modes and reduced motion. Keep the task description clear of the strike and priority labels separate from workflow labels.
- Preserve defaults and submitted values. `SegmentedControl` selects the first enabled option by default while `RadioGroup` can begin empty. `StepSlider` submits a named level and reports its index. A numeric index alone would change form data.
- Keep callback contracts intact. `SendButton` and `RefreshButton` use `idle`, `busy` and `done`, block repeats through completion and return to idle on failure. `ActionButton` has explicit pending, success and error phases. Test quick resolutions, rejections, controlled updates and one announcement per outcome.
- Check the meaning of a count or callback. `UpvoteButton` adds the viewer’s vote to the supplied base once. `CopyPromptBox` calls `onCopy` even when blocked, while `CopyButton` has a separate error callback. A blocked attempt must never show Copied.
- Treat `PixelChart` as the highest-risk rendering change. Its keyboard slider exposes an active group, while `BarChart` uses focusable groups. Keep exact values and the accessible table independent of the rounded drawing, and test missing data at narrow widths.

For any merge, keep the existing module path, named and type exports, slug, demo and search terms across themes. Check controlled and uncontrolled use, focus, right-to-left layouts, both color modes and reduced motion before sharing the implementation.

## Actions

| Slug | Layer | Verdict | Rationale |
| --- | --- | --- | --- |
| `button` | primitive | keep | Links, form submission, loading and icon slots share one control with consistent disabled behavior. |
| `icon-button` | primitive | keep | A required accessible name and a fixed glyph target make this useful even in dense toolbars. |
| `toolbar` | primitive | keep | One tab stop, arrow navigation past disabled actions and per-action confirmations serve groups of commands. |
| `icon-toggle` | recipe | keep | Paired glyphs, changing text and a steady accessible name support a toggle that can own its pressed state. |
| `split-button` | primitive | keep | The primary action runs immediately while the chevron owns a separate menu and receives focus back. |
| `bell-button` | recipe | keep | An increase in unread count triggers an announcement and a ring even when the caller supplies a custom panel. |
| `copy-button` | primitive | keep | Clipboard failure can leave text selected for manual copying and announce the right keyboard shortcut. |
| `action-button` | primitive | keep | One asynchronous command can report pending, success or error and reset while retaining keyboard focus. |
| `action-swap` | recipe | keep | Named states can cycle or revert on a timer, including after a failed transition. |
| `arrow-button` | recipe | merge | `Button` could offer the chevron effect as a visual variant. Preserve the 48 and 56 px pills, expansion on hover and keyboard focus, touch behavior and reduced motion. |
| `button-group` | primitive | keep | Joined links and actions can collapse labels, reserve space for new words and keep disabled segments reachable by arrow keys. |
| `confirm-button` | recipe | keep | Inline cancel, retry and undo form a decision flow that can include a countdown or a second press held down. |
| `expandable-control` | recipe | keep | A pressed filter reveals its label, while the companion chip reveals a separate action and returns focus to the trigger. |
| `hold-to-confirm` | recipe | keep | One sustained key or pointer press commits directly. Early release cancels and rewinds the fill. |
| `slide-to-confirm` | recipe | keep | Release past a drag threshold commits, with Enter or Space as alternatives and an optional timed reset. |
| `like-button` | recipe | keep | A reversible reaction adds the viewer once to an optional base count and describes the total separately from the name. |
| `upvote-button` | recipe | merge | `LikeButton` uses the same reversible count. Preserve the required base count, vote callbacks and wording, both orientations, rising arrow and +1 cue. |
| `follow-button` | recipe | keep | After a follow, the pointer must leave and return before hovering can offer Unfollow. |
| `clap-button` | recipe | keep | Holding repeats applause up to a personal cap, with separate personal and total counts. |
| `share-button` | recipe | keep | Arrow keys traverse a fan of choices that stays open on failure and confirms a successful selection. |
| `send-button` | recipe | merge | `ActionButton` can run the send task. Preserve `onSend`, controlled phases, flight timing, repeat suppression, the Sent announcement and immediate retry on failure. |
| `download-button` | recipe | keep | A progress callback drives a real percentage and progress bar throughout the transfer. |
| `refresh-button` | recipe | merge | `ActionButton` can run the reload task. Preserve `onRefresh`, controlled phases, spin and settle timing, the Updated announcement and retry after rejection. |
| `add-to-cart` | recipe | keep | At zero the stepper becomes an add action, with focus following the swap in both directions. |
| `resend-button` | recipe | keep | A cooldown gates another request, announces availability and restarts only after a successful resend. |
| `back-to-top` | recipe | keep | Scroll depth determines visibility and ring progress for a page or a specific scroll container. |
| `overflow-actions` | recipe | keep | Extra actions expand inline. Folding on Escape restores focus to More without opening a menu. |

## Text entry

| Slug | Layer | Verdict | Rationale |
| --- | --- | --- | --- |
| `chip-input` | primitive | keep | Free text and pasted lists produce removable, individually validated values that submit under one field name. |
| `copy-field` | recipe | keep | A read-only field can show a shortened link or masked secret while copying the underlying value. |
| `currency-input` | recipe | keep | Changing currency adjusts the symbol and decimal precision while the form submits amount and currency separately. |
| `inline-edit` | primitive | keep | A draft can be validated, saved asynchronously on Enter or blur, or abandoned without changing the saved value. |
| `input` | primitive | keep | Native text entry, descriptions, validation and clearing work with form libraries and reset. |
| `number-input` | primitive | keep | Locale-aware parsing, step limits and optional units turn formatted input into a plain submitted number. |
| `otp-input` | recipe | keep | Pasting across cells, split groups and a complete-code callback give verification its own editing rules. |
| `password-input` | recipe | keep | A visibility toggle, configurable strength rules and remaining-character counts serve password entry and creation. |
| `phone-input` | recipe | keep | Country selection and dial-code detection produce a formatted local display and an international number. |
| `search-input` | primitive | keep | A native query field supports shortcut focus, removable recent queries and result announcements independently of the results view. |
| `textarea` | primitive | keep | Multiline selection, bounded growth and character counts work with an optional caller-supplied toolbar. |
| `file-dropzone` | primitive | keep | Browsing and dropping share file checks, with progress, retry and removal tracked per file. |
| `scrub-input` | recipe | keep | Dragging the label, evaluating typed sums and adjusting precision with modifiers support inspector-style editing. |
| `mention-input` | recipe | keep | People and channel tokens retain their identity and positions inside otherwise editable prose. |
| `shortcut-recorder` | recipe | keep | Capturing key combinations requires platform normalization, reserved key checks and conflict handling. |
| `signature-pad` | recipe | keep | Stroke history, a typed alternative and image export let either signing method complete the same form. |
| `rich-text-editor` | primitive | keep | Selection-aware formatting and conversion between HTML and Markdown serve notes, articles and form responses. |
| `morphing-search` | recipe | keep | Choosing a result and building a query from removable terms need distinct keyboard handling, including two-step Backspace. |

## Choice

| Slug | Layer | Verdict | Rationale |
| --- | --- | --- | --- |
| `checkbox` | primitive | keep | Native form state, mixed selection and validation support standalone choices and parent boxes. |
| `combobox` | primitive | keep | Typing directly in the field filters grouped options by label, description or keyword before committing a choice. |
| `filter-chips` | primitive | keep | Filtering needs counts, clearing and a fold that keeps selected options visible even when space runs out. |
| `radio-group` | primitive | keep | A required choice can start empty, explain disabled options and switch between list, card and tile layouts. |
| `rating` | primitive | keep | A read-only average can show fractional scores, while an editable rating supports keyboard steps and clearing. |
| `step-slider` | recipe | merge | `Slider` could map each step to a named level. Preserve submitted strings, both callback arguments, help, clickable ends and spoken recommendations. |
| `switch` | primitive | keep | An immediate on or off setting has switch semantics and native form submission and reset behavior. |
| `theme-toggle` | recipe | keep | Applying a mode can coordinate a page transition or update immediately when the browser lacks that capability. |
| `segmented-control` | primitive | merge | `RadioGroup` shares exclusive selection and arrow behavior. Preserve the first enabled default on reset, sliding thumb, equal widths, icon tooltips and accessories. |
| `toggle-group` | primitive | keep | Arrows move focus independently of selection, and single or multiple pressed buttons can allow deselection. |
| `slider` | primitive | keep | One or two numeric thumbs share stepping, bounds, marks and commit events, with spacing enforced for ranges. |
| `select` | primitive | keep | A trigger opens a list with typeahead, optional search inside the panel and form validation for the committed value. |
| `multi-select` | primitive | keep | Removable choices, a maximum, select all and clear require set-based selection and repeated form values. |
| `color-picker` | primitive | keep | The color plane, opacity, eyedropper and editable formats all update one color value. |
| `poll` | recipe | keep | A vote reveals whole percentages and identifies the viewer’s choice. A closed poll can show results immediately. |
| `task-check` | recipe | merge | `Checkbox` already handles native form state. Preserve the input ref, reset behavior, round check and animated strike through the task label alone. |
| `ruler-slider` | recipe | keep | A moving scale coasts under a fixed marker and snaps to unit steps, including a final uneven stop. |
| `wheel-picker` | recipe | keep | The drum reports choices as they coast past the center and supports listbox typeahead. |
| `arc-picker` | recipe | keep | A curved radio group supports sideways or vertical gestures with direction-specific instructions and disabled stops. |
| `color-swatches` | recipe | keep | Named native radios in a fieldset preserve unavailable finishes and submit palette identifiers independently of color values. |
| `billing-toggle` | recipe | keep | A period change rewrites the savings note. The companion price display can announce the new price and label the old one. |

## Date and time

| Slug | Layer | Verdict | Rationale |
| --- | --- | --- | --- |
| `calendar` | primitive | keep | One keyboard grid handles single, multiple and range selection, including disabled dates a range cannot cross. |
| `date-picker` | primitive | keep | The field opens on the chosen day, returns focus after picking and submits a clearable local date. |
| `date-range-picker` | primitive | keep | Presets and two endpoints share a draft that can be applied, canceled or committed immediately. |
| `time-picker` | primitive | keep | A typed time can show a bounds error while the list and columns offer permitted times at configured intervals. |

## Navigation

| Slug | Layer | Verdict | Rationale |
| --- | --- | --- | --- |
| `accordion` | primitive | keep | A set of headings can coordinate exclusive or simultaneous expansion, with one value tracking the open sections. |
| `tree-view` | primitive | keep | Branch expansion and item selection stay independent as the keyboard moves through visible nodes. |
| `breadcrumbs` | primitive | keep | Long paths fold middle ancestors into a keyboard menu while keeping the current location visible. |
| `tabs` | primitive | keep | Sibling views have linked tabs and panels. A panel joins the Tab order only when it has no focusable content. |
| `pagination` | primitive | keep | Page size, visible range and page jumps need to remain consistent across short and long result sets. |
| `user-menu` | recipe | keep | Account status, theme choices and asynchronous sign-out share an identity trigger and an optional phone sheet. |
| `scroll-to-button` | recipe | keep | Section navigation targets a page or panel, applies an offset and can hand keyboard focus to the destination. |
| `collapsible` | primitive | keep | A standalone disclosure lets callers place its trigger, indicator and content separately without coordinating a group. |
| `resizable-panels` | primitive | keep | Drag and keyboard resizing respect adjoining pane limits and allow panes to snap closed. |
| `expandable-tabs` | recipe | keep | All panels can be closed. Arrows move focus without opening a tab, and Escape folds the bar back down. |
| `morphing-tabs` | recipe | keep | Drag or Alt+Arrow reorders tabs. Delete closes a tab and selects its neighbor when the active tab closes. |
| `dock` | recipe | keep | Links and tool buttons share an active marker, keyboard navigation, tooltips and optional pointer magnification. |
| `preview-rail` | recipe | keep | Custom previews let readers inspect a section at a tick before committing to navigation. |
| `bounce-nav` | recipe | keep | A standalone list of links or buttons tracks the current page without requiring a sidebar provider or tab panels. |
| `stepper` | primitive | keep | A sequence distinguishes current, complete and errored steps and can allow navigation back to earlier work. |
| `sidebar` | primitive | keep | A shared provider coordinates folding groups, a desktop icon rail, shortcuts and independent mobile visibility. |

## Overlays

| Slug | Layer | Verdict | Rationale |
| --- | --- | --- | --- |
| `popover` | primitive | keep | A trigger anchors interactive content with initial focus, dismissal and focus return inside or outside a modal. |
| `tooltip` | primitive | keep | Brief descriptions appear after hover or focus and preserve any description the trigger already has. |
| `dialog` | primitive | keep | A modal can change views, update its accessible name and move focus while keeping Tab within the active task. |
| `alert-dialog` | primitive | keep | Confirmation starts on the safer action, ignores backdrop presses and stays open when the action fails. |
| `drawer` | primitive | keep | A side or top panel combines modal focus management with optional drag dismissal that a controlled parent can refuse. |
| `bottom-sheet` | primitive | keep | Snap positions, flick dismissal and a keyboard-operable handle make partial heights part of the interaction. |
| `command-palette` | primitive | keep | A global shortcut opens searchable commands, puts recent choices first and supports nested command pages. |
| `dropdown-menu` | primitive | keep | One keyboard model handles submenus, ordinary commands and checkbox or radio choices that can stay open. |
| `context-menu` | primitive | keep | A pointer location, long press or Shift+F10 supplies the anchor and determines which nested target owns the menu. |
| `hover-card` | primitive | keep | Rich previews open on hover or focus while touch keeps the trigger’s normal action. |
| `lightbox` | recipe | keep | Thumbnail selection leads to a modal image viewer with zoom, panning, swipe navigation and captions. |
| `bloom-menu` | recipe | keep | A two-dimensional action grid needs row and column navigation and returns focus to its expanding trigger. |

## Feedback

| Slug | Layer | Verdict | Rationale |
| --- | --- | --- | --- |
| `alert-banner` | primitive | keep | The message tone determines announcement urgency, with an optional inline action and dismissal. |
| `badge` | primitive | keep | Status labels, counts and loading indicators can opt into announcements when their text changes. |
| `date-chip` | recipe | keep | A due date changes meaning at midnight or on completion and needs localized relative and spoken dates. |
| `empty-state` | primitive | keep | First visits, failed loads and searches without results share a heading, explanation and recovery actions. |
| `priority-icon` | recipe | merge | `StatusIcon` shares sizing and accessible naming. Preserve the priority scale, bars, urgent and unset shapes, translated labels and `data-priority`. |
| `progress` | primitive | keep | Known values and unknown durations share progress semantics across bars, segmented displays and rings. |
| `skeleton` | primitive | keep | Placeholder groups reserve layout and announce loading once while their individual shapes stay decorative. |
| `status-icon` | recipe | keep | Distinct shapes and localized names communicate workflow and sync states even without color. |
| `toast` | primitive | keep | A shared queue follows the active modal, pauses dismissal and can update a pending message when a promise settles. |
| `reactions` | recipe | keep | Multiple counted responses can be added or withdrawn independently under the same post. |
| `reaction-picker` | recipe | keep | A single choice can be replaced or cleared through a keyboard tray that other reaction controls also reuse. |
| `notification-stack` | recipe | keep | A bounded stack expands to preview recent items while leaving read state and inbox actions to the host. |
| `notification-center` | recipe | keep | An inbox tracks read state, filters unread items and supports dismissal and bulk changes behind its bell. |
| `spinner` | primitive | keep | A compact activity cue can announce loading or stay decorative inside a busy control with its own name. |
| `pull-to-refresh` | recipe | keep | Refresh starts only after a pull at the top crosses a threshold, with a button for keyboard users. |
| `dynamic-island` | recipe | keep | Live activities switch between compact and expanded views and can suppress announcements around embedded controls. |
| `feedback-widget` | recipe | keep | A corner trigger opens a posting form that keeps server errors available for retry and closes after thanks. |
| `cookie-consent` | recipe | keep | Required and optional categories, persisted choices and a way to reopen preferences make this a continuing decision. |
| `onboarding-checklist` | recipe | keep | Steps can complete by hand or through asynchronous actions, with failures kept open and completed steps grouped. |

## Data display

| Slug | Layer | Verdict | Rationale |
| --- | --- | --- | --- |
| `audio-player` | recipe | keep | A seekable waveform, playback speed, skip controls and transcript callbacks address recorded audio specifically. |
| `avatar` | primitive | keep | Image fallback, initials, presence and an overflow group cover individual and collective identity. |
| `code-block` | primitive | keep | Language-aware highlighting, selectable snippets, marked lines and copying the active code work in many documentation and product views. |
| `kbd` | primitive | keep | Readable names for symbol keys and externally supplied pressed states make single keys and combinations reusable. |
| `brand-mark` | recipe | keep | A provider resolves names against a supplied logo set and falls back to a letter tile for unknown brands. |
| `stat-card` | recipe | keep | Scrubbing a miniature trend reveals readings for both periods alongside a headline metric and directional change. |
| `rolling-number` | recipe | keep | Locale formatting, masking, a change chip and final-value announcements add meaning beyond animated digit reels. |
| `leaderboard` | recipe | keep | Period-specific ranks, movement and a way to find the viewer’s row form a ranking workflow. |
| `usage-meter` | recipe | keep | A fixed allowance needs a category breakdown, remaining capacity and explicit warnings near and above the limit. |
| `sortable-list` | primitive | keep | Keyboard lift, move, drop and cancel mirror dragging and restore order and focus when canceled. |
| `timeline` | primitive | keep | Grouping events by day, folding older entries and announcing additions fit histories across domains. |
| `data-table` | primitive | keep | Responsive columns and stable selection across pages let readers sort and act on records without editing cells. |
| `filter-toolbar` | recipe | keep | Search, field filters, sort and view controls coordinate a result count and transfer focus after chip removal. |
| `tree-table` | primitive | keep | Siblings sort within branches and parent selection cascades through a keyboard-navigable tree grid. |
| `json-viewer` | recipe | keep | Searching keys and values opens matching branches, pages long arrays and supports copying either a value or its path. |
| `expandable-text` | primitive | keep | Measuring whether text actually exceeds the line limit avoids a redundant disclosure on short content. |
| `swipe-actions` | recipe | keep | Rows expose leading and trailing commands by gesture and provide equivalent actions through a keyboard menu. |
| `comment-thread` | recipe | keep | Nested replies, mentions, reactions, edits and resolution update one discussion tree. |
| `expandable-card` | recipe | keep | Details grow inline and become inert when closed. The general card’s quick look opens a separate dialog. |
| `aspect-ratio` | primitive | keep | A ratio constraint and source-aware cropping keep content proportional as the frame resizes. |
| `card` | primitive | keep | Composable content regions support a plain surface, a single interactive target or a title-triggered quick look. |
| `scroll-area` | primitive | keep | Native scrolling, edge detection and conditional keyboard focus work for arbitrary content on either axis. |
| `qr-code` | recipe | keep | Encoding a value, drawing the modules and reporting when the code settles serve a specific scanning use case. |
| `carousel` | primitive | keep | Drags, arrow keys, indicators and optional rotation share a slide index for arbitrary children. |
| `swipe-deck` | recipe | keep | Each swipe records a directional decision with undo and restart, beyond movement between slides. |
| `image-compare` | recipe | keep | A keyboard-adjustable divider reveals a percentage of aligned before and after images in either orientation. |
| `bookshelf` | recipe | keep | Browsing spines can move focus independently of pulling a book out, and Escape returns the open book. |
| `project-folder` | recipe | keep | A preview fan and a full collection overlay have separate open states and focus behavior. |
| `card-folder` | recipe | keep | Lifting the payment card and revealing the number and security code are independent choices. |
| `masonry` | primitive | keep | Variable-height cards, keyboard navigation between articles and one request per pending page serve many kinds of feed. |
| `timeline-scrubber` | recipe | keep | A fixed playhead selects the event that a drag, flick or key brings into position along a dated ruler. |
| `data-grid` | primitive | keep | Virtual rows, editable cells and movable columns need cell focus and draft handling when rows scroll away. |
| `bracket` | recipe | keep | Knockout rounds, winners and a third-place match share tournament structure across paged and radial views. |
| `seat-map` | recipe | keep | Passenger assignment, seat availability, aisle-aware navigation and price totals depend on the cabin layout. |

## Charts

| Slug | Layer | Verdict | Rationale |
| --- | --- | --- | --- |
| `line-chart` | primitive | keep | Shared scales, missing-point gaps, reference lines and a controllable crosshair support continuous series. |
| `bar-chart` | primitive | keep | Grouped and stacked comparisons support either axis and positive and negative amounts around zero. |
| `pie-chart` | primitive | keep | Pie and donut layouts share slice selection, a keyboard legend and totals for parts of a whole. |
| `sparkline` | primitive | keep | An inline trend has a compact text summary and optional point inspection without needing full chart axes. |
| `gauge` | primitive | keep | A single bounded reading has meter semantics, named threshold bands and a target independent of task completion. |
| `ring-stats` | recipe | keep | Each concentric ring has its own goal, unit and completion state, so the rings need independent scales. |
| `compare-bars` | recipe | keep | Comparing an unfinished period uses only corresponding days from the previous period and reports partial totals. |
| `status-bar` | recipe | keep | Each interval holds a named state and incident details, with counts by state and keyboard inspection. |
| `contribution-chart` | recipe | keep | Calendar navigation moves by day or week and supports streak calculations across both flat and raised views. |
| `hour-heatmap` | recipe | keep | Hourly aggregation, forecast boundaries and a table alternative distinguish it from a daily activity calendar. |
| `treemap` | recipe | keep | Nested areas can be explored by zooming into a branch and returning along its breadcrumb path. |
| `funnel-chart` | recipe | keep | Stage counts yield conversion from the start and from the previous stage, including losses and gains. |
| `waffle-chart` | recipe | keep | Allocating whole cells to proportional shares requires rounding and reporting both actual values and cell counts. |
| `sankey-chart` | recipe | keep | Weighted links connect stages and let readers trace a node’s incoming and outgoing quantities. |
| `slope-chart` | recipe | keep | A paired comparison computes absolute changes and rank movement and follows the final ordering by keyboard. |
| `bump-chart` | recipe | keep | Readers can follow one series across periods, move between ranks and pin a line from the legend. |
| `streamgraph` | recipe | keep | Hiding a series recomputes the flowing baseline and layers, preserving the visible mix over time. |
| `ridgeline` | recipe | keep | Sample distributions need density estimation, quartiles and a cursor that reads the share below a value. |
| `composition-chart` | recipe | keep | Normalizing complete periods to 100% and flagging missing periods avoids misleading shares in both bars and areas. |
| `brush-chart` | recipe | keep | An overview with keyboard-adjustable range handles and a minimum span controls the separate detail plot. |
| `pixel-chart` | recipe | merge | `BarChart` could draw its stacks as squares. Preserve grid sizing and rounding, exact totals, missing values, controlled crosshair, keyboard slider and data table. |
| `link-graph` | recipe | keep | Search, filters and zoom let readers explore connected nodes and inspect a selection in both map and 3D views. |

## AI chat

| Slug | Layer | Verdict | Rationale |
| --- | --- | --- | --- |
| `generation-progress` | recipe | keep | A queued job can expose stage, time, tokens and partial output, then offer cancellation, retry or result copying. |
| `prompt-input` | recipe | keep | A chat composer sends text and attachments, respects ongoing input method composition and offers Stop during streaming. |
| `message` | recipe | keep | Author-specific layout, files, editing, feedback and retry attach actions to one conversation turn. |
| `message-list` | recipe | keep | The log stops following when readers scroll up, counts missed messages and preserves position as history loads. |
| `streaming-response` | recipe | keep | Incomplete Markdown must stay readable as tokens arrive, including unfinished list markers and table headers. |
| `reasoning` | recipe | keep | A timed disclosure transitions from active thinking to elapsed duration while keeping the steps available. |
| `citations` | recipe | keep | A numbered marker previews its source and can expand the source list before jumping to the matching row. |
| `context-meter` | recipe | keep | Token categories, two warning thresholds and a compaction action address a model’s finite context window. |
| `voice-orb` | recipe | keep | An input level or audio analyser drives the picture while a separate text label conveys the voice state. |
| `message-status` | recipe | keep | Sending, sent, delivered and read have ordered transitions, overlapping receipt marks and optional visible wording. |
| `image-generation` | recipe | keep | The prompt and generation stage name the placeholder until an image arrives or a retry is offered. |
| `voice-note` | recipe | keep | A recording timer can discard on Escape or send at the duration limit while the host controls microphone capture. |

## AI agents

| Slug | Layer | Verdict | Rationale |
| --- | --- | --- | --- |
| `approval-request` | recipe | keep | High-risk requests hide persistent approval, leaving a choice between allowing one action and denying it. |
| `tool-call` | recipe | keep | Inspectable arguments, formatted output, elapsed time and retry belong to one tool invocation that stays open on failure. |
| `file-diff` | recipe | keep | Paired line numbers and folded context support review, with acceptance or rejection deferred until streaming ends. |
| `agent-activity` | recipe | keep | The run summarizes timed steps, failures and file changes while keeping individual details expandable. |
| `todo-list` | recipe | keep | A plan tracks pending, active, skipped and completed work and can fold itself after the last step. |
| `ai-sidebar` | recipe | keep | In-place renaming, keyboard moves and rollback after a failed move make this an editable project tree. |

## Marketing

| Slug | Layer | Verdict | Rationale |
| --- | --- | --- | --- |
| `announcement-pill` | recipe | keep | A tagged link or action resizes as notices change and can tell readers when a new tab will open. |
| `changelog-entry` | recipe | keep | A release groups dated, tagged changes and lets readers expand its longer notes independently. |
| `cta-banner` | recipe | keep | A closing pitch groups primary and secondary actions with supporting copy and a separately pausable border effect. |
| `feature-tabs` | recipe | keep | Timed preview rotation stops on a manual choice and stays off when the reader prefers reduced motion. |
| `copy-prompt-box` | recipe | merge | `CopyButton` can handle the copy action. Preserve selectable text, assistant names and icons, reset timing, failure wording and `onCopy` even when blocked. |
| `newsletter-signup` | recipe | keep | Optional issue previews lead to an email form that moves focus to the inbox confirmation and supports restarting. |
| `stats-band` | recipe | keep | A responsive group of figures counts up on entry and can combine units, comparisons and small visualizations. |
| `sticky-signup` | recipe | keep | Visibility depends on hero and footer positions, with special handling to keep a focused email field on screen. |
| `testimonial-wall` | recipe | keep | Independently moving quote columns share pause controls and keep each quote attached to its author. |
| `waitlist-form` | recipe | keep | The server can return a queue position and referral link, which need a distinct success view and copy fallback. |
| `announcement-bar` | recipe | keep | Rotating messages can carry deadlines and actions, and a storage key can persist dismissal across visits. |
| `countdown` | recipe | keep | A target date, time zone and choice of units produce a spoken remaining time and a single completion event. |

## Effects

| Slug | Layer | Verdict | Rationale |
| --- | --- | --- | --- |
| `confetti` | recipe | keep | An event can launch and clear a configurable particle display from an element, container or page corners. |
| `content-resolve` | recipe | keep | Placeholder bars follow the actual content layout, then reveal measured pieces in a chosen order as loading ends. |
| `icon-morph` | recipe | keep | Paired glyph paths can animate inside any named control while leaving pressed state to the caller. |
| `magnetic` | recipe | keep | The whole child moves toward the pointer and springs home while retaining its original action and name. |
| `click-burst` | recipe | keep | A click emits local sparks, centers keyboard activations and avoids a second burst from a forwarded label click. |
| `text-reveal` | recipe | keep | A heading or paragraph can enter by word or character on mount or in view while screen readers get the full text once. |
| `scroll-reveal` | recipe | keep | Arbitrary sections can watch a nested scroll root and reveal immediately when keyboard focus lands inside. |
| `text-morph` | recipe | keep | Matching letters keep their identity across edits while the container follows the changing word width. |
| `text-shimmer` | recipe | keep | A busy line keeps its wording readable while the highlight runs and settles when work finishes. |
| `text-scramble` | recipe | keep | Temporary glyphs replay on focus or hover without changing layout or exposing intermediate characters to readers. |
| `chromatic-text` | recipe | keep | A fixed prefix and timed sequence of colored endings can pause, loop or settle on the final phrase. |
| `slot-text` | recipe | keep | Character reels handle strings and formatted numbers with independent spin timing, alignment and optional announcements. |
| `wave-reveal` | recipe | keep | Switching screens transfers focus and exposes only the active content while the wave travels from its source. |
| `parallax` | recipe | keep | Content layers move at different scroll rates along a chosen axis and stay in place under reduced motion. |
| `scroll-progress` | recipe | keep | Page or article scroll distance drives a decorative reading indicator without announcing a background task. |
| `tilt-card` | recipe | keep | Pointer position determines surface rotation and glare while touch leaves the card flat. |
| `marquee` | recipe | keep | A looping strip hides duplicate items from keyboard and screen readers and supports pausing or a static list. |
| `hover-highlight` | recipe | keep | A shared marker tracks pointer and keyboard focus across existing children without changing their roles. |
| `shader-background` | recipe | keep | A themed WebGL layer draws behind content, with adjustable intensity and a speed setting that lets the host pause it. |
| `card-dealer` | recipe | keep | Cards move between deck, hand and pile with custom faces, selectable cards in hand and announced moves. |

## Blocks

| Slug | Layer | Verdict | Rationale |
| --- | --- | --- | --- |
| `app-shell` | block | keep | A signed-in layout connects navigation, search and a breadcrumb header with a scrolling work area and responsive drawer. |
| `approval-with-history` | block | keep | A permission decision becomes a timed history entry alongside the run that prompted it. |
| `kpi-row` | block | keep | Responsive columns keep several independently formatted metrics, changes and trends together under one heading. |
| `top-customers` | block | keep | Spend ranking sits beside customer count, repeat rate and average order, each with its own comparison. |
| `profit-and-loss` | block | keep | Monthly revenue and costs determine profit and margin alongside the paired sales and cost bars. |
| `prompt-cache` | block | keep | Net savings subtract write costs from read savings and appear with separate request and token hit rates. |
| `error-budget` | block | keep | The objective and time window translate past and current consumption into remaining budget and burn warnings. |
| `build-health` | block | keep | Daily first-pass rates, the target gap, reruns and median duration put build reliability and speed side by side. |
| `data-tests` | block | keep | Failures and warnings lead to affected models and row counts, with a separate all-passing state. |
| `chat-panel` | block | keep | Model selection, suggested prompts, streaming history and a composer share new-chat, edit and stop actions. |
| `sign-in` | block | keep | Existing accounts need credential checks, remembered sessions, recovery links and a choice of providers. |
| `workspace-sign-up` | block | keep | Account details, workspace URL, plan and invitations survive navigation and validation across three steps. |
| `appearance-settings` | block | keep | Logo, color, density and layout preferences share a saved baseline for tracking edits, resetting and retrying. |
| `workspace-sidebar` | block | keep | Switching workspaces, searching nested groups and creating items make this a complete navigation workflow. |
| `planner-calendar` | block | keep | Personal events, replies, upcoming meetings and to-dos stay coordinated across day, week and month views. |
| `records-table` | block | keep | Saved views, matching rows, bulk actions and CSV export turn a general table into a records workspace. |
| `dual-sidebar` | block | keep | Choosing a space controls a separate resizable navigation panel that can hide or float on small screens. |
| `task-table` | block | keep | Project-specific groupings, per-group paging and multiple views let people examine the same tasks by different criteria. |
| `revenue-card` | block | keep | Changing the date span recalculates the total and comparison while the crosshair exposes individual days. |
| `trends-card` | block | keep | A shared scale around zero and synchronized daily readouts let readers compare percentage changes across metrics. |
| `balance-card` | block | keep | Account totals for a chosen month stay visible as readers switch between stacked history and a table. |
| `company-record` | block | keep | Relationship strength, deals, guests and team details accompany a filterable company history and responsive details drawer. |
| `contact-record` | block | keep | Editable personal details, rearrangeable panels and task creation make the contact record a distinct working view. |
| `designer-profile` | block | keep | Skills filter the portfolio, and a selected case study can lead into a message or hiring request. |
| `week-dashboard` | block | keep | Sprint effort and delivery goals connect to personal issue filters and activity that jumps to the relevant issue. |
| `dispatch-board` | block | keep | Travel, absences and coverage shape visit scheduling, with timelines regrouped by worker or client. |
| `appointment-calendar` | block | keep | Staffing, booking conflicts, editable appointment states and filling free slots from a waitlist require a booking workflow. |
| `social-dashboard` | block | keep | Channel selection links daily goals, engagement trends, active hours and audience breakdowns for a chosen period. |
| `command-hero` | block | keep | An embedded search runs an agent or task and handles failed or superseded requests within the landing page. |
| `site-header` | block | keep | Website navigation switches from keyboard-accessible link panels to a grouped mobile sheet and responds to scrolling. |
| `site-footer` | block | keep | Grouped navigation, legal and social destinations, system status and a newsletter form complete the site footer. |
| `hero-section` | block | keep | A product introduction combines headline actions, a copyable install command, a media window and customer logos. |
| `page-header` | block | keep | An app page’s actions fold into a menu as space shrinks, and its condensed title returns focus to the heading. |
| `contact-section` | block | keep | A validated inquiry, selectable support channels and office hours in local time provide different routes to help. |
| `faq-section` | block | keep | Topic tabs, accent-insensitive search and matching text highlights help readers find an answer before contacting support. |
| `comparison-table` | block | keep | Grouped feature differences narrow to one chosen competitor alongside the main product on small screens. |
| `plan-comparison` | block | keep | Switching billing periods updates and announces prices while visitors compare features and select or clear a plan. |
| `blog-grid` | block | keep | Category filtering resets pagination and the inline reader restores focus to the originating post. |
| `changelog-feed` | block | keep | Month navigation, release filters and a subscription with undo coordinate the entire update history. |
| `passwordless-sign-in` | block | keep | Email verification, resend timing, passkeys and provider sign-in lead to a welcome step through different paths. |
| `sign-up` | block | keep | Name, password confirmation and terms checks lead to a single-account welcome state without workspace setup. |
| `empty-scenes` | block | keep | A scene picker and asynchronous action states change the illustration, message and available recovery action together. |
| `not-found` | block | keep | A missing route needs a path, error code and recovery destinations alongside the chosen 404 treatment. |
| `analytics-dashboard` | block | keep | Changing range or metric recomputes the current and prior series alongside a searchable, selectable records table. |
