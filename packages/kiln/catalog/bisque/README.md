# Bisque

Flat white surfaces, near-black pill buttons and a fired-clay orange accent for touch-first apps.

Best for: Mobile assistants and voice interfaces; App connections and permissions; Payments and approvals; Daily activity and progress.

275 of its items are Porcelain's implementations, re-exported, with the same slugs, names, exports, props and examples. Switching a project between the two means changing the import path and the stylesheet.

## Look

- **Surfaces**: White panels on white pages, with pale grey wells for grouped rows. Dark mode layers charcoal panels over near-black pages.
- **Colour**: Near-black ink and a fired-clay orange accent. Green, amber and crimson indicate status. Charts pair the accent with sky blue, ochre, violet and teal.
- **Shape**: Pill controls with radii of 14 to 24 px, 22 px inner corners and 28 to 36 px panels.
- **Depth**: Hairlines separate flat cards. Menus and sheets cast a soft shadow.
- **Type**: System sans with compact labels, tightly spaced headings and tabular figures.
- **Motion**: Short springs for selection and quick changes of state. Reduced motion keeps changes immediate.

## Setup

In the root stylesheet, right after Tailwind:

```css
@import "tailwindcss";
@import "@kilnui/react/bisque/styles.css";
```

```tsx
import { Button } from "@kilnui/react/bisque";
import { AppShell } from "@kilnui/react/bisque/blocks";
import { springs, useReduceMotion } from "@kilnui/react";
```

Modes: light, dark. Dark mode: put the `dark` class on `<html>` (or any ancestor).

## Dials

Set on `:root` (or any element, to change only its subtree):

- `--kiln-signal-hue` (default 41): Sets the accent hue in OKLCH degrees from 0 to 360. Try 41 for fired clay, 150 for green or 232 for blue.
- `--kiln-roundness` (default 1): Scales corner radii from square at 0 through the default at 1 to extra round at 1.8.

## Styling your own markup

- Start with bg-page text-ink. Group related rows in a rounded-panel bg-inset surface. Use bg-panel shadow-resting for a card and bg-float shadow-floating for a menu or sheet.
- Use text-label for supporting details and text-body for interface text. Pair a short text-display-sm heading with font-semibold and use tabular-nums for changing figures.
- Give the main action a solid pill. Use secondary for a grey alternative. Keep one action within thumb reach at the foot of a mobile screen.
- Reserve signal for the current item, focus and selection. Use text-signal-ink for accent text. Status colours carry meaning and AI text stays in plain ink. Use viz-1 through viz-5 in order for data.
- Use rounded-control for 36 to 40 px fields, rounded-control-lg for 48 px controls and rounded-nested inside a rounded-panel. Space items in multiples of 4 px.
- Show keyboard focus with focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 and a ring offset that matches the surface.
- Use springs.glide from @kilnui/react for movement and springs.snap for small changes. Check useReduceMotion() and skip movement when requested.

## Tokens

### Colours

Use with any colour utility: `bg-*`, `text-*`, `border-*`, `divide-*`, `ring-*`, `outline-*`, `fill-*`, `stroke-*`.

| Name | Role |
| --- | --- |
| `page` | app background |
| `backdrop` | area behind a group of panels |
| `panel` | cards, fields and sheets |
| `sheet` | a card lying on other cards: opaque in every theme, so none of them shows through |
| `float` | menus and popovers over a panel |
| `inset` | sunken area inside a panel |
| `tint` | neutral control fill, hover wells |
| `rail` | tracks for bars, sliders and meters |
| `rail-strong` | off-state tracks, emphasised rails |
| `ink` | primary text and icons |
| `ink-muted` | secondary text |
| `ink-faint` | hints, placeholders, tertiary text |
| `line` | control outlines and dividers |
| `line-soft` | outline buttons, subtle separators |
| `line-faint` | hairlines on floating layers |
| `signal` | the one accent: selection, focus, current item, first data series |
| `signal-wash` | accent background tint |
| `signal-ink` | accent text, readable on signal-wash |
| `positive` | success: icons, dots, bars |
| `positive-wash` | success background tint |
| `positive-ink` | success text, readable on positive-wash |
| `caution` | warning: icons, dots, bars |
| `caution-wash` | warning background tint |
| `caution-ink` | warning text, readable on caution-wash |
| `critical` | error: icons, dots, bars |
| `critical-wash` | error background tint |
| `critical-ink` | error text, readable on critical-wash |
| `critical-solid` | destructive button fill, under white text |
| `contrast` | inverted fill: primary buttons, tooltips |
| `on-contrast` | text on contrast |
| `spotlight` | dark feature band that stays dark in both modes |
| `on-spotlight` | text on spotlight |
| `scrim` | dims the page behind a dialog or drawer |
| `shade` | the colour shadows and dark edges are cast in, mixed with transparent |
| `glint` | highlights and sheens: a lit top edge, a shimmer, mixed with transparent |
| `ai` | generated content and model activity: plain ink, unless a project gives it a hue |
| `ai-wash` | AI background tint |
| `ai-ink` | AI text, readable on ai-wash |
| `viz-1` | chart series 1 (the accent) |
| `viz-2` | chart series 2 |
| `viz-3` | chart series 3 |
| `viz-4` | chart series 4 |
| `viz-5` | chart series 5 |
| `code-keyword` | code keywords |
| `code-string` | code strings |

### Radius

`rounded-*`; every radius scales with `--kiln-roundness`.

| Name | px | Use |
| --- | --- | --- |
| `micro` | 3 | ticks, chart bars |
| `mini` | 5 | swatches, small marks |
| `key` | 7 | keycaps |
| `chip` | 10 | chips and tags |
| `control-xs` | 14 | 28 px controls |
| `control-sm` | 16 | 32 px controls |
| `control` | 20 | 36 to 40 px controls |
| `control-lg` | 24 | 48 px controls |
| `menu` | 22 | menus and popovers |
| `nested` | 22 | cards inside cards |
| `panel` | 28 | cards and panels |
| `panel-lg` | 36 | large sheets |

### Shadows

`shadow-*`.

| Name | Use |
| --- | --- |
| `resting` | cards and panels at rest |
| `floating` | menus, popovers, dialogs |
| `control` | outlined fields and controls |
| `hairline` | a 1 px edge on floating layers |
| `button` | secondary buttons |
| `button-primary` | the primary button |

### Type sizes

`text-*`, in rem; set line height with `leading-*`.

`micro` 11 · `caption` 12 · `label` 13 · `body` 14 · `body-lg` 15 · `lead` 16 · `title-sm` 18 · `title` 20 · `heading` 24 · `display-sm` 28 · `display` 32 · `display-lg` 36

### Easing

`ease-*`.

- `glide`: things arriving or settling
- `sway`: things moving from one place to another

## Contents

The links below open the shared API reference. Run `kiln show <slug> --theme bisque` for the example with Bisque imports.

### Actions

Buttons and other things you press to make something happen.

- [Button](../porcelain/button.md) (Button) · primitive · The everyday button: primary, secondary, outline, ghost, danger or metallic, in five sizes, with icons, a loading state, or as a link.
- [Icon button](../porcelain/icon-button.md) (IconButton) · primitive · A glyph-only button in four styles, round or square, that can act as a toggle or carry an unread dot.
- [Toolbar](../porcelain/toolbar.md) (Toolbar) · primitive · A row of related actions with one tab stop and arrow keys: labels always shown, slid out on hover, or one at a time, and actions that confirm in place.
- [Icon toggle](../porcelain/icon-toggle.md) (IconToggle) · recipe · An on/off button whose glyph moves between its states, ready-made for save, pin, lock and mute, or with your own pair of icons.
- [Split button](../porcelain/split-button.md) (SplitButton) · primitive · One main action with a chevron beside it for its variants, like Print with Save as PDF or Email a copy.
- [Bell button](../porcelain/bell-button.md) (BellButton) · recipe · A notification bell that rings when the unread count goes up and opens a panel of recent activity.
- [Copy button](../porcelain/copy-button.md) (CopyButton) · primitive · Puts a value on the clipboard and confirms it in place, as a bare icon in a row or as a labelled button.
- [Action button](../porcelain/action-button.md) (ActionButton) · primitive · Runs one async task, like Save or Publish, and reports it in place: working, then done or failed, then back to rest.
- [Action swap](../porcelain/action-swap.md) (ActionSwapText, ActionSwap) · recipe · Steps through states you name, like Follow then Following, each press moving to the next, with a morph, blur, roll or cascade.
- [Arrow button](../porcelain/arrow-button.md) (ArrowButton) · recipe · A large pill call to action whose knob of chevrons stretches across it on hover or focus.
- [Button group](../porcelain/button-group.md) (ButtonGroup) · primitive · Two to four labelled actions joined into one pill, like Copy and Share, with a chevron for more.
- [Confirm button](../porcelain/confirm-button.md) (ConfirmButton) · recipe · Asks a yes-or-no question in place before a destructive action, then shows the result with Undo; no dialog needed.
- [Expandable control](../porcelain/expandable-control.md) (ExpandableControl, ExpandableControlChip) · recipe · A filter chip that grows to show its label while on, like Vegetarian, and a chip that reveals remove.
- [Hold to confirm](../porcelain/hold-to-confirm.md) (HoldToConfirm) · recipe · Commits only after it is pressed and held, with a fill that rewinds if let go early; no question asked.
- [Slide to confirm](../porcelain/slide-to-confirm.md) (SlideToConfirm) · recipe · Commits when its handle is dragged to the end, a deliberate gesture for touch screens, like paying.
- [Like button](../porcelain/like-button.md) (LikeButton) · recipe · A heart that says you like something: on or off, one per person, with an optional count.
- [Upvote button](../porcelain/upvote-button.md) (UpvoteButton) · recipe · One vote up for ranking a list, with its count, stacked or as a pill.
- [Follow button](../porcelain/follow-button.md) (FollowButton) · recipe · A follow toggle that confirms with a check, reads Following, and offers Unfollow on hover.
- [Clap button](../porcelain/clap-button.md) (ClapButton) · recipe · Applause one reader can give many times, by pressing or holding, up to a cap, with a running total.
- [Share button](../porcelain/share-button.md) (ShareButton) · recipe · A share button that fans out a few round options, like copy link or email, and confirms the one you pick.
- [Send button](../porcelain/send-button.md) (SendButton) · recipe · A send button whose paper plane flies off while the message sends, then lands a check with Sent.
- [Download button](../porcelain/download-button.md) (DownloadButton) · recipe · A download button that fills with real progress and its percentage, then settles on Downloaded.
- [Refresh button](../porcelain/refresh-button.md) (RefreshButton) · recipe · Reloads data on demand: the arrows spin while it loads and it says Updated.
- [Add to cart](../porcelain/add-to-cart.md) (AddToCart) · recipe · An add-to-cart button that morphs into a quantity stepper once the item is in the cart.
- [Resend button](../porcelain/resend-button.md) (ResendButton) · recipe · Resend code: waits out a cooldown before it can send again, as on a sign-in screen.
- [Back to top](../porcelain/back-to-top.md) (BackToTop) · recipe · A round scroll-to-top button with a progress ring that shows once the reader is partway down.
- [Overflow actions](../porcelain/overflow-actions.md) (OverflowActions) · recipe · A few main actions as buttons, with the rest sliding out of a More button in the same row instead of a menu.
- [Action bar](../porcelain/action-bar.md) (ActionBar) · recipe · A dark pill that states one live fact, like four apps being open, with the one button that changes it.

### Text entry

Fields people type or drop into: text, numbers, money, codes, tags, phone numbers, search, mentions, rich text, shortcuts, signatures, files.

- [Chip input](../porcelain/chip-input.md) (ChipInput) · primitive · Turns typed or pasted emails into removable chips, suggests teammates as you type and marks bad addresses in red.
- [Copy field](../porcelain/copy-field.md) (CopyField) · recipe · A read-only field for a link or a secret key, with a copy button and an eye that reveals the secret.
- [Currency input](../porcelain/currency-input.md) (CurrencyInput) · recipe · An amount field that groups digits as you type, with a currency menu that switches the symbol and decimals.
- [Inline edit](../porcelain/inline-edit.md) (InlineEdit) · primitive · Text that becomes an input when clicked and saves on Enter or blur, with Saving and Saved feedback.
- [Input](../porcelain/input.md) (Input) · primitive · A labelled text field with a hint, an icon, a prefix and suffix, a clear button and error or success states; shown in a small booking form that checks, posts and clears.
- [Number input](../porcelain/number-input.md) (NumberInput) · primitive · A number field with steppers, limits and a unit that reads numbers in the locale's own way; its pill look is a cart line's quantity.
- [OTP input](../porcelain/otp-input.md) (OtpInput) · recipe · One cell per character for a one-time code, with paste support, a split layout and a shake when it is wrong.
- [Password input](../porcelain/password-input.md) (PasswordInput) · recipe · A password field with an animated show toggle, a four-step strength meter and rules that tick off as you type.
- [Phone input](../porcelain/phone-input.md) (PhoneInput) · recipe · A phone field that formats the number for the chosen country and reports it in E.164 form.
- [Search input](../porcelain/search-input.md) (SearchInput) · primitive · A search field with a ⌘K shortcut, a spinner, a result count and recent searches, or a round button that opens into one.
- [Textarea](../porcelain/textarea.md) (Textarea) · primitive · A multi-line field that grows with its text, with a character counter and room for a formatting toolbar.
- [File dropzone](../porcelain/file-dropzone.md) (FileDropzone) · primitive · Drag files in or browse for them, then watch each one's upload progress, errors and thumbnails in a list you can retry or remove from.
- [Scrub input](../porcelain/scrub-input.md) (ScrubInput) · recipe · A number field you change by dragging its label, as in design tools, that still takes typing, sums and arrow keys.
- [Mention input](../porcelain/mention-input.md) (MentionInput, mentionInputSerialize) · recipe · A comment box where @ suggests people and # suggests channels, turning picks into tokens with a structured value.
- [Shortcut recorder](../porcelain/shortcut-recorder.md) (ShortcutRecorder) · recipe · Records a key combination for a settings page, shows it as key caps and warns about clashes and reserved keys.
- [Signature pad](../porcelain/signature-pad.md) (SignaturePad, signaturePadIsEmpty, signaturePadToSvg) · recipe · Sign with a mouse, pen or finger in smooth ink, or type your name instead, with undo, clear and PNG or SVG export.
- [Rich text editor](../porcelain/rich-text-editor.md) (RichTextEditor) · primitive · A small WYSIWYG editor with a formatting toolbar, Markdown shortcuts and clean HTML or Markdown output.
- [Morphing search](../porcelain/morphing-search.md) (MorphingSearch) · recipe · A search bar that widens when focused and grows a panel of results, or turns search terms into filter chips.

### Choice

Picking from options: checkboxes, radios, selects and multi-selects, switches, segmented controls, sliders, steppers, ratings, colours.

- [Checkbox](../porcelain/checkbox.md) (Checkbox) · primitive · On or off choices, with a dash on a parent box when only some of its items are on.
- [Combobox](../porcelain/combobox.md) (Combobox) · primitive · A searchable select that filters grouped options as you type, matching details and keywords too.
- [Filter chips](../porcelain/filter-chips.md) (FilterChips) · primitive · Pill toggles with counts that narrow a list, several at a time or just one, with extras folded behind “+N more”.
- [Radio group](../porcelain/radio-group.md) (RadioGroup) · primitive · Exactly one pick from a short list, as plain radios, as cards with a price, or as icon tiles with a gliding ring.
- [Rating](../porcelain/rating.md) (Rating) · primitive · Stars that show an average score or let someone leave their own, with a word for each level.
- [Step slider](../porcelain/step-slider.md) (StepSlider) · recipe · A slider that snaps to a few named levels, with a recommended stop and labelled ends.
- [Switch](../porcelain/switch.md) (Switch) · primitive · A setting that turns on or off the moment it is flipped, with a label and a hint.
- [Theme toggle](../porcelain/theme-toggle.md) (ThemeToggle) · recipe · A Light and Dark picker with a sliding thumb or a single icon button, that can repaint the page with a reveal, eclipse, split or rise.
- [Segmented control](../porcelain/segmented-control.md) (SegmentedControl) · primitive · One choice from a few options side by side, with a thumb that slides under the chosen one, for views, periods and modes.
- [Toggle group](../porcelain/toggle-group.md) (ToggleGroup, ToggleGroupItem) · primitive · A toolbar of toggle buttons, either several on at once (bold, italic) or one at a time (alignment), with arrow-key navigation.
- [Slider](../porcelain/slider.md) (Slider) · primitive · Picks a number or a range by dragging along a track, with marks, a value bubble, a histogram for range filters, an elastic feel, and inset, fluid and wave looks.
- [Select](../porcelain/select.md) (Select) · primitive · A field that opens a list of options and shows the one picked, with groups, descriptions and form support; it can also grow into its own list in place, with search for long lists.
- [Multi-select](../porcelain/multi-select.md) (MultiSelect) · primitive · A field for picking several options, shown as removable chips, with search, select all, clear and a maximum.
- [Color picker](../porcelain/color-picker.md) (ColorPicker) · primitive · Picks a colour on a saturation area with hue and opacity sliders, hex, RGB or HSL fields, swatches and an eyedropper.
- [Poll](../porcelain/poll.md) (Poll) · recipe · A question with options to vote on that turns into result bars with percentages once you vote.
- [Task check](../porcelain/task-check.md) (TaskCheck) · recipe · A round to-do checkbox whose label is struck through with a drawn line when the task is done.
- [Ruler slider](../porcelain/ruler-slider.md) (RulerSlider) · recipe · Picks a precise number on a tape measure that slides under a fixed needle, with momentum, a rolling readout and a unit.
- [Wheel picker](../porcelain/wheel-picker.md) (WheelPicker) · recipe · Picks one option on a turning 3D drum, like a phone's date wheels, by flick, scroll, tap, keys or typing.
- [Arc picker](../porcelain/arc-picker.md) (ArcPicker) · recipe · Picks one option from a short list laid along a curve that you drag or scroll like a dial, with brackets around the choice.
- [Color swatches](../porcelain/color-swatches.md) (ColorSwatches) · recipe · Picks one colour from a small palette of swatches, such as a product's finishes, with a ring that hops to the choice.
- [Billing toggle](../porcelain/billing-toggle.md) (BillingToggle, BillingTogglePrice) · recipe · A Monthly and Yearly switch for pricing, with a savings note and a price that counts to its new amount.

### Date and time

Calendars, date and date-range pickers, and time pickers.

- [Calendar](../porcelain/calendar.md) (Calendar) · primitive · A month grid for picking one day, several days or a range, with unavailable days, locales and full keyboard support.
- [Date picker](../porcelain/date-picker.md) (DatePickerField, DatePicker) · primitive · A form field that opens a calendar to pick one day, with limits, days that can't be picked, a hint and a clear button.
- [Date range picker](../porcelain/date-range-picker.md) (DateRangePicker) · primitive · A field for a start and end date, such as a trip or a report period: two months side by side, optional presets, then Apply.
- [Time picker](../porcelain/time-picker.md) (TimePicker) · primitive · A field for one time of day: pick it from a list or hour and minute columns, or type it into hour and minute boxes, with a step, limits and times that are taken.

### Navigation

Moving around an app: tabs, breadcrumbs, trees, accordions, pagination.

- [Accordion](../porcelain/accordion.md) (Accordion) · primitive · Stacked headers that open to show their content, one at a time or several together.
- [Tree view](../porcelain/tree-view.md) (TreeView) · primitive · Nested folders and files that open, close and select by pointer or keyboard, with status badges.
- [Breadcrumbs](../porcelain/breadcrumbs.md) (Breadcrumbs) · primitive · The trail from the root to the current page, folding its middle into a menu when it runs long.
- [Tabs](../porcelain/tabs.md) (Tabs) · primitive · Switches between sibling views in one spot, with a sliding indicator and optional counts.
- [Pagination](../porcelain/pagination.md) (Pagination) · primitive · Steps through a long list a page at a time, with a rows-per-page picker and the visible range.
- [User menu](../porcelain/user-menu.md) (UserMenu) · recipe · The account menu behind a person's photo, with their status, theme switch, shortcuts and sign out.
- [Scroll-to button](../porcelain/scroll-to-button.md) (ScrollToButton) · recipe · A button that glides the page or a panel to a section, such as Jump to pricing, and moves keyboard focus there.
- [Collapsible](../porcelain/collapsible.md) (Collapsible, CollapsibleTrigger, CollapsibleContent, CollapsibleIndicator, useCollapsible) · primitive · One trigger that shows and hides a section with a smooth height animation, for advanced options or extra detail.
- [Resizable panels](../porcelain/resizable-panels.md) (ResizablePanel, ResizablePanels) · primitive · Side-by-side panes with draggable, keyboard-operable dividers, minimum widths and panes that snap closed.
- [Expandable tabs](../porcelain/expandable-tabs.md) (ExpandableTabs) · recipe · A bottom tab bar whose tabs open a panel that grows out of the bar, as on a phone.
- [Morphing tabs](../porcelain/morphing-tabs.md) (MorphingTabs) · recipe · Tabs that join their panel in one liquid shape, and can be dragged to reorder or closed like browser tabs.
- [Dock](../porcelain/dock.md) (Dock, DockItem, DockSeparator) · recipe · A floating bar of tool or app icons with tooltips, a gliding highlight on the open one, and optional magnification, for switching between a few main tools.
- [Preview rail](../porcelain/preview-rail.md) (PreviewRail) · recipe · A rail of thin ticks for jumping between sections, which previews each section in a card as you point at it.
- [Bounce nav](../porcelain/bounce-nav.md) (BounceNav) · recipe · A short vertical list of sections whose small dot hops along an arc to the current one, for a sidebar with a handful of places.
- [Stepper](../porcelain/stepper.md) (Stepper) · primitive · Numbered steps joined by a line that fills as you go, for a checkout or setup flow, with finished steps you can go back to.
- [Sidebar](../porcelain/sidebar.md) (SidebarProvider, Sidebar, SidebarTrigger, SidebarRail, SidebarInset, SidebarHeader, SidebarContent, SidebarFooter, SidebarGroup, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarMenuSub, SidebarMenuSubItem, SidebarMenuSubButton, useSidebar) · primitive · A composable app sidebar that folds to an icon rail with tooltips (⌘B), has folding groups and a gliding highlight, and becomes a slide-over sheet on phones.

### Overlays

Layers over the page: dialogs, alert dialogs, drawers, bottom sheets, a command palette, menus, hover cards, popovers, tooltips.

- [Popover](../porcelain/popover.md) (Popover) · primitive · A small panel anchored to a button, for a quick choice or a short form, that pops in from its arrow or is revealed from the corner nearest the button, and hands focus back when it closes.
- [Tooltip](../porcelain/tooltip.md) (Tooltip) · primitive · A short hint with an optional shortcut that appears on hover or keyboard focus.
- [Dialog](../porcelain/dialog.md) (Dialog) · primitive · A modal window with a title, a scrolling body and footer actions, for a focused task such as a short form or a few steps in one panel.
- [Alert dialog](../porcelain/alert-dialog.md) (AlertDialog) · primitive · A confirmation that interrupts before a destructive or important action, with a spinner while it runs.
- [Drawer](../porcelain/drawer.md) (Drawer) · primitive · A panel that slides in from the side or top of the screen, for details or settings beside the page.
- [Bottom sheet](../porcelain/bottom-sheet.md) (BottomSheet) · primitive · A mobile sheet that rises from the bottom, rests at snap points and closes with a flick down.
- [Command palette](../porcelain/command-palette.md) (CommandPalette) · primitive · A searchable list of commands that opens with ⌘K, with groups, shortcuts, recent picks and nested pages.
- [Dropdown menu](../porcelain/dropdown-menu.md) (DropdownMenu) · primitive · A menu of actions behind a button, with icons, shortcuts, checkbox and radio rows, submenus and a danger row.
- [Context menu](../porcelain/context-menu.md) (ContextMenu) · primitive · A menu that opens where you right-click or long-press an item, or on Shift+F10, with the same rows as Dropdown menu.
- [Hover card](../porcelain/hover-card.md) (HoverCard, HoverCardProfile) · primitive · A rich preview of a person, a link or a repository that opens after a short hover or on keyboard focus.
- [Lightbox](../porcelain/lightbox.md) (Lightbox) · recipe · A grid of thumbnails that grow into a full-screen viewer with captions, paging, swipes and zoom.
- [Bloom menu](../porcelain/bloom-menu.md) (BloomMenu) · recipe · A button that blooms into a grid of actions from its own centre, such as a Create menu.

### Feedback

Status and system state: alerts, toasts, badges, progress, skeletons, empty states.

- [Alert banner](../porcelain/alert-banner.md) (AlertBanner) · primitive · A full-width notice that can carry an action, switch tone as things resolve, and fold away when dismissed.
- [Badge](../porcelain/badge.md) (Badge) · primitive · A small label for a status, count or plan, with tone icons, a loading spinner, a live pulse and a mode that announces when its text changes.
- [Date chip](../porcelain/date-chip.md) (DateChip) · recipe · A due date that reads as upcoming, due soon, overdue or done, worked out from today's date.
- [Empty state](../porcelain/empty-state.md) (EmptyState) · primitive · Explains why a view is empty and offers the next step, for a first visit, a search with no hits or a failed load.
- [Priority icon](../porcelain/priority-icon.md) (PriorityIcon) · recipe · A compact glyph for an issue's priority whose bars rise and fall as the level changes.
- [Progress](../porcelain/progress.md) (Progress) · primitive · Shows how far a task has got, as a bar, a row of steps or a ring, with an indeterminate mode for unknown lengths.
- [Skeleton](../porcelain/skeleton.md) (Skeleton, SkeletonGroup, SkeletonLayout) · primitive · Placeholder shapes that hold the layout while content loads and tell screen readers it is on its way.
- [Status icon](../porcelain/status-icon.md) (StatusIcon) · recipe · A distinct shape for each step of an issue workflow, plus sync states that morph from a spinning arc into done, warning or failed, so status reads without relying on colour.
- [Toast](../porcelain/toast.md) (Toaster, toast) · primitive · Short, non-blocking messages about what just happened, stacked in a corner, with an action such as Undo and a promise mode for work in progress.
- [Reactions](../porcelain/reactions.md) (Reactions) · recipe · A row of reaction pills with counts under a post or comment, plus a button that opens a picker to add one.
- [Reaction picker](../porcelain/reaction-picker.md) (ReactionPickerGlyph, ReactionPickerTray, ReactionPicker) · recipe · One reaction button that opens a tray of choices and flies the picked one back into the button, Facebook style.
- [Notification stack](../porcelain/notification-stack.md) (NotificationStack) · recipe · Recent notifications stacked like cards that fan out into a list on hover or tap, with an optional View all link.
- [Notification center](../porcelain/notification-center.md) (NotificationCenterPanel, NotificationCenter) · recipe · A bell with an unread count that opens an inbox of updates with All and Unread views, mark read and dismiss.
- [Spinner](../porcelain/spinner.md) (Spinner) · primitive · A loading indicator in five styles: a ring, dots, bars, a dot matrix, or the braille glyphs of a command line, announced as a status.
- [Pull to refresh](../porcelain/pull-to-refresh.md) (PullToRefresh) · recipe · A scroll area that reloads its content when pulled down from the top, with a Refresh button for keyboards.
- [Dynamic island](../porcelain/dynamic-island.md) (DynamicIsland, DynamicIslandView) · recipe · A dark pill that springs open into the live activity that is running, such as a call, a timer or a download.
- [Feedback widget](../porcelain/feedback-widget.md) (FeedbackWidget) · recipe · A corner button that grows into a short feedback form that posts like a real form, shows the server's error, and thanks the person before closing.
- [Cookie consent](../porcelain/cookie-consent.md) (CookieConsent) · recipe · A cookie banner that opens into a preferences panel and folds into a small button that reopens it, with refusing as easy as accepting and an optional server action for each choice.
- [Onboarding checklist](../porcelain/onboarding-checklist.md) (OnboardingChecklist) · recipe · A getting-started checklist with a progress ring, steps that strike through and fold into a completed group, and step actions that can fail.

### Data display

Showing data and people: tables and tree tables, filters, JSON, avatars, numbers, code, lists, timelines, media.

- [Audio player](../porcelain/audio-player.md) (AudioPlayer) · recipe · Plays recordings like talks, calls and voice notes, with a waveform you can click or drag to seek.
- [Avatar](../porcelain/avatar.md) (Avatar, AvatarGroup) · primitive · A person's photo or initial, or a workspace logo, with a presence dot, and AvatarGroup for overlapping faces with name tags and a count for the rest.
- [Code block](../porcelain/code-block.md) (CodeBlock) · primitive · Displays code with light syntax colour, line numbers, highlighted lines, language tabs and a copy button.
- [Kbd](../porcelain/kbd.md) (Kbd, KbdCombo) · primitive · Draws keys and shortcuts, and can show a key held down as the person presses it.
- [Brand mark](../porcelain/brand-mark.md) (BrandLogoProvider, BrandMark, useBrandLogo) · recipe · Shows a company or tool's logo from your own set, and a neutral letter tile when you haven't added one.
- [Stat card](../porcelain/stat-card.md) (StatCard) · recipe · One headline number with its change and a small trend line you can scrub point by point.
- [Rolling number](../porcelain/rolling-number.md) (RollingNumber) · recipe · A figure that counts or rolls its digits to a new value, counts up in view, can hide behind dots, and shows the change in a chip.
- [Leaderboard](../porcelain/leaderboard.md) (Leaderboard) · recipe · Ranks people by score for a chosen period, shows who moved, and keeps your own row in sight.
- [Usage meter](../porcelain/usage-meter.md) (UsageMeter) · recipe · Shows how much of a fixed allowance, such as storage, seats or bench space, each category takes, what is left and how far over the limit it has gone.
- [Sortable list](../porcelain/sortable-list.md) (SortableList) · primitive · A list people can put in their own order by dragging or with the keyboard, and remove rows from.
- [Timeline](../porcelain/timeline.md) (Timeline) · primitive · A record's history as dated events, grouped by day, with attachments and a fold for older entries.
- [Data table](../porcelain/data-table.md) (DataTable, sortDataTableRows) · primitive · A table of records to read, sort and select a page at a time, with a sticky header, columns that drop out on narrow screens, and loading, empty and error states.
- [Filter toolbar](../porcelain/filter-toolbar.md) (FilterToolbar) · recipe · The bar above a list or table with search, filter chips, an add-filter menu, sort and view controls and a result count.
- [Tree table](../porcelain/tree-table.md) (TreeTable) · primitive · A table whose rows nest, with expand and collapse, indentation guides, sorting within each level and selection that cascades.
- [JSON viewer](../porcelain/json-viewer.md) (JsonViewer) · recipe · A collapsible tree of a JSON value with search, values coloured by type, long arrays folded into pages, and copy value or path.
- [Expandable text](../porcelain/expandable-text.md) (ExpandableText) · primitive · Long text clamped to a few lines with a soft fade, and a Read more toggle that opens it smoothly to its full height.
- [Swipe actions](../porcelain/swipe-actions.md) (SwipeActions, SwipeActionsRow) · recipe · A list whose rows slide sideways to reveal actions such as archive and delete, with a menu for keyboards.
- [Comment thread](../porcelain/comment-thread.md) (CommentThread) · recipe · A threaded discussion with nested replies, reactions, mentions, edit and delete, that folds away when resolved.
- [Expandable card](../porcelain/expandable-card.md) (ExpandableCard) · recipe · A compact summary card that springs open in width and height to show its details, and closes on Escape.
- [Aspect ratio](../porcelain/aspect-ratio.md) (AspectRatio, AspectRatioImage) · primitive · A frame that holds its content to a width-to-height ratio and glides when the ratio changes.
- [Card](../porcelain/card.md) (Card, CardMedia, CardHeader, CardTitle, CardDescription, CardAction, CardContent, CardFooter, CardStatus) · primitive · A panel for one item, made of media, header, content and footer parts, that can lift as one target or open a quick look that grows out of it.
- [Scroll area](../porcelain/scroll-area.md) (ScrollArea) · primitive · A scrolling box with soft faded edges and a thin overlay scrollbar that appears while you scroll.
- [QR code](../porcelain/qr-code.md) (QrCode) · recipe · A scannable QR code drawn on a canvas that can build itself piece by piece in one of four styles.
- [Carousel](../porcelain/carousel.md) (Carousel) · primitive · A slideshow you can swipe, flick or step through, as a row of slides or a turning 3D cylinder, with dots and optional autoplay.
- [Swipe deck](../porcelain/swipe-deck.md) (SwipeDeck) · recipe · A stack of cards you swipe left or right, or decide with buttons and arrow keys, with undo.
- [Image compare](../porcelain/image-compare.md) (ImageCompare) · recipe · Two images stacked with a divider you drag, or move with the arrow keys, to compare before and after.
- [Bookshelf](../porcelain/bookshelf.md) (Bookshelf) · recipe · A row of book spines where picking one slides it off the shelf and turns it to show its cover.
- [Project folder](../porcelain/project-folder.md) (ProjectFolder) · recipe · A folder whose files fan out on hover and fly into an overlay showing them all when pressed.
- [Card folder](../porcelain/card-folder.md) (CardFolder) · recipe · A payment card in a sleeve that lifts out when pressed, with an eye button to show the full number and code.
- [Masonry](../porcelain/masonry.md) (Masonry) · primitive · A feed of cards in columns that loads more as you near the end, with loading, error and empty states.
- [Timeline scrubber](../porcelain/timeline-scrubber.md) (TimelineScrubber) · recipe · A horizontal timeline of event cards around a fixed playhead that you drag, flick, swipe or step through with the arrow keys.
- [Data grid](../porcelain/data-grid.md) (DataGrid) · primitive · A spreadsheet-like table that draws only the rows in view and loads more as you scroll, with editable cells, renamable, resizable and reorderable columns, and row and column menus; Data table is lighter for a page of records.
- [Bracket](../porcelain/bracket.md) (Bracket) · recipe · A knockout tournament as columns of match cards you page through, or as a wheel around the final.
- [Seat map](../porcelain/seat-map.md) (SeatMap) · recipe · A 3D aircraft cabin for choosing a seat for each passenger on a booking, with prices, taken seats and a total.
- [Amount](../porcelain/amount.md) (Amount) · primitive · A sum of money set large, with a small raised currency symbol and quieter cents, in any currency and locale.
- [Connection stack](../porcelain/connection-stack.md) (ConnectionStack) · recipe · Connected apps as overlapping cards in their own colours, each with its state and a Connect button.

### Charts

Charts for dashboards and reports: lines, bars, sparklines, donuts, gauges, funnels, heatmaps, treemaps, streamgraphs and more.

- [Line chart](../porcelain/line-chart.md) (LineChart) · primitive · One or more series over time, with a crosshair and tooltip, gaps for missing values and reference lines.
- [Bar chart](../porcelain/bar-chart.md) (BarChart) · primitive · Bars for one or more series, side by side or stacked, vertical or horizontal, for comparing amounts across categories.
- [Pie chart](../porcelain/pie-chart.md) (PieChart) · primitive · Shares of a whole as a pie, or a donut with the total in the middle, with a legend that lifts and pins a slice.
- [Sparkline chart](../porcelain/sparkline.md) (SparklineChart) · primitive · A tiny inline trend as a line, an area or bars, with a dot on the latest point and a text alternative.
- [Gauge](../porcelain/gauge.md) (Gauge) · primitive · A reading on a half or three-quarter arc, with status bands, a target tick and a label.
- [Ring stats](../porcelain/ring-stats.md) (RingStats) · recipe · Progress towards two or three goals as nested rings, with a check once a goal is met.
- [Compare bars](../porcelain/compare-bars.md) (CompareBars) · recipe · Daily bars for one period at a time, with the period before drawn as dashed outlines to compare against.
- [Status bar](../porcelain/status-bar.md) (StatusBar) · recipe · One bar per day coloured by status, like an uptime history on a status page, with a legend and incident notes.
- [Contribution chart](../porcelain/contribution-chart.md) (ContributionChart) · recipe · A year of daily counts as a calendar grid, or 3D towers, with active days, the busiest day and streaks.
- [Hour heatmap](../porcelain/hour-heatmap.md) (HourHeatmap) · recipe · Counts per hour of each day as a grid, by day, week, month or year, with a forecast for hours still to come and a table view.
- [Treemap](../porcelain/treemap.md) (Treemap) · recipe · Nested values as tiles sized by their share, with detail on hover and focus and zooming into a branch.
- [Funnel chart](../porcelain/funnel-chart.md) (FunnelChart) · recipe · Stages that narrow from the first to the last, with each stage's count and the share that carries on to the next.
- [Waffle chart](../porcelain/waffle-chart.md) (WaffleChart) · recipe · A 10 × 10 grid of cells where each part of a whole fills its share, one cell per percent.
- [Sankey chart](../porcelain/sankey-chart.md) (SankeyChart) · recipe · Weighted flows from sources through stages to outcomes, such as rain through soil and river to the sea, with each node's in and out.
- [Slope chart](../porcelain/slope-chart.md) (SlopeChart) · recipe · Before and after values for several items joined by lines, showing who rose, who fell and how ranks changed.
- [Bump chart](../porcelain/bump-chart.md) (BumpChart) · recipe · How items rank against each other over time, one line per item, with rank changes and a pinnable highlight.
- [Streamgraph](../porcelain/streamgraph.md) (Streamgraph) · recipe · Stacked areas flowing around a centre line, showing how the mix of several parts changes over time.
- [Ridgeline](../porcelain/ridgeline.md) (Ridgeline) · recipe · Overlapping distribution curves, one per category, to compare the shape of many groups at a glance.
- [Composition chart](../porcelain/composition-chart.md) (CompositionChart) · recipe · Each part's share of a whole over time, as 100% stacked bars or areas, with a crosshair and a share legend.
- [Brush chart](../porcelain/brush-chart.md) (BrushChart) · recipe · A detail line chart over an overview of the whole series, with a window you drag or resize to zoom.
- [Pixel chart](../porcelain/pixel-chart.md) (PixelChart) · recipe · Stacked columns drawn as a grid of small square pixels, with a crosshair, a tooltip per group and a total.
- [Link graph](../porcelain/link-graph.md) (LinkGraph) · recipe · A network of nodes around a few hubs, such as stations on a rail map, with zoom, a 3D view, search, filters and a selection card.
- [Dot tally](../porcelain/dot-tally.md) (DotTally) · primitive · A count out of a total as one dot per thing, with the newest in the accent, to sit beside a big number.

### AI chat

Pieces of AI chat and generation screens: the prompt box, messages, streaming text, reasoning, citations, a context meter.

- [Generation progress](../porcelain/generation-progress.md) (AiSparkle, GenerationProgress) · recipe · A status card for a long AI job: its place in the queue, the stages, live output, then the result.
- [Prompt input](../porcelain/prompt-input.md) (PromptInput, PromptInputModelPicker) · recipe · The message box of an AI chat: it grows with the text, sends on Enter, takes files as chips, and turns Send into Stop while a reply streams.
- [Message](../porcelain/message.md) (Message) · recipe · One chat message: a bubble for the person, flowing text for the assistant, with avatar, name, time, attachments, actions and an error state.
- [Message list](../porcelain/message-list.md) (MessageList) · recipe · The scrolling conversation: it follows a streaming reply, lets go when you scroll up, offers Jump to latest with a count, and holds its place when older messages load.
- [Streaming response](../porcelain/streaming-response.md) (StreamingResponse) · recipe · An AI reply that streams in behind a caret, reading paragraphs, lists and inline code safely while they are half written.
- [Reasoning](../porcelain/reasoning.md) (Reasoning) · recipe · A fold for a model's reasoning: “Thinking…” with a shimmer while it works, then “Thought for 12 s” with the steps inside.
- [Citations](../porcelain/citations.md) (CitationsFavicon, CitationsMarker, CitationsStack, Citations) · recipe · Numbered source markers for an AI answer that preview their source, with the list of sources underneath.
- [Context meter](../porcelain/context-meter.md) (ContextMeter) · recipe · Shows how full an AI chat's context window is, what fills it, and warns with an offer to compact near the limit.
- [Voice orb](../porcelain/voice-orb.md) (VoiceOrb) · recipe · An animated orb for voice mode that shows whether the assistant is idle, listening, thinking or speaking.
- [Message status](../porcelain/message-status.md) (MessageStatus) · recipe · The ticks under a chat message that go from sending to sent, delivered and read, with an optional word.
- [Image generation](../porcelain/image-generation.md) (ImageGeneration) · recipe · A placeholder for an image a model is making, with a moving dot field, a status line and the prompt.
- [Voice note](../porcelain/voice-note.md) (VoiceNote) · recipe · A mic button that springs open into a recording bar with a timer, a live waveform, discard and send, and folds back into the mic when you finish.
- [Dot waveform](../porcelain/dot-waveform.md) (DotWaveform) · recipe · A voice level as rising and falling hills of dots, for a listening or dictation screen.

### AI agents

Pieces of AI agent screens: approvals, tool calls, file diffs, run activity, to-do lists.

- [Approval request](../porcelain/approval-request.md) (ApprovalRequest) · recipe · Asks a person to allow or deny an action an AI agent wants to take, with its risk and the details.
- [Tool call](../porcelain/tool-call.md) (ToolCall) · recipe · One call an AI agent makes to a tool, with its status and timing, and its arguments and result folded underneath.
- [File diff](../porcelain/file-diff.md) (FileDiff, fileDiffLines) · recipe · An agent's change to one file as a unified diff, with line numbers, folded unchanged lines and accept or reject.
- [Agent activity](../porcelain/agent-activity.md) (AgentActivity) · recipe · What an AI agent is doing, step by step and as it happens, that folds into a one-line summary when the run ends.
- [Todo list](../porcelain/todo-list.md) (TodoList) · recipe · An agent's plan as a checklist whose tasks move from to do to in progress to done, with a running count.
- [AI sidebar](../porcelain/ai-sidebar.md) (AiSidebar) · recipe · A tree of an agent's projects, folders, files and bookmarks that you can drag into place, move with the keyboard, rename in place and act on from a row menu.
- [Access request](../porcelain/access-request.md) (AccessRequest) · recipe · Choose which permissions to grant an assistant and how long access lasts.
- [Action log](../porcelain/action-log.md) (ActionLog) · recipe · What an assistant did on your behalf, newest first, with Undo on what can still be taken back.

### Marketing

Landing page sections and parts: announcement pills, CTAs, signups, stats, testimonials, changelogs.

- [Announcement pill](../porcelain/announcement-pill.md) (AnnouncementPill) · recipe · A small tagged line above a hero that links to the news; change its text and the new line rolls in as the pill resizes.
- [Changelog entry](../porcelain/changelog-entry.md) (ChangelogEntry) · recipe · One release with its version, date, tagged changes and longer notes behind Read more.
- [CTA banner](../porcelain/cta-banner.md) (CtaBanner) · recipe · The closing call to action of a page, on a card with a soft light travelling around its edge, aligned to the start or centred.
- [Feature tabs](../porcelain/feature-tabs.md) (FeatureTabs) · recipe · A list of features beside a large preview that moves on by itself until someone picks a tab.
- [Copy prompt box](../porcelain/copy-prompt-box.md) (CopyPromptBox) · recipe · A ready-made prompt for AI assistants with a one-click copy and a short Copied state.
- [Newsletter signup](../porcelain/newsletter-signup.md) (NewsletterSignup) · recipe · An email signup that posts like a real form, checks the address, shows server errors and settles into Check your inbox, optionally under a stack of past issues.
- [Stats band](../porcelain/stats-band.md) (StatsBand) · recipe · Big numbers that count up once in view, as a wide band beside a heading or a compact strip, each with an optional change line and small chart.
- [Sticky signup](../porcelain/sticky-signup.md) (StickySignup) · recipe · A floating email signup that slides up once the hero has scrolled away, tucks back near the footer, and posts like a form.
- [Testimonial wall](../porcelain/testimonial-wall.md) (TestimonialWall) · recipe · Columns of short quotes from real customers drifting at their own pace, held while pointed at, with a pause button.
- [Waitlist form](../porcelain/waitlist-form.md) (WaitlistForm) · recipe · A waitlist signup that posts like a form and then shows the place in line, with an optional share link to copy.
- [Announcement bar](../porcelain/announcement-bar.md) (AnnouncementBar) · recipe · A slim band across the top of a page that rotates short announcements, with a call to action, an optional countdown and a dismissal it can remember.
- [Countdown](../porcelain/countdown.md) (Countdown) · recipe · A countdown to a date with rolling digits, in large type, as a compact pill, or inline in a sentence, that says when it reaches zero.

### Effects

Moments of motion: confetti, reveal effects.

- [Confetti](../porcelain/confetti.md) (Confetti, useConfetti) · recipe · Throws confetti from a button or the corners of its box; use it once, for a real milestone such as a booking or a first sale.
- [Content resolve](../porcelain/content-resolve.md) (ContentResolve) · recipe · Holds generated content as skeleton bars in its real layout, then wipes each piece in; use it when an AI writes or refreshes a section.
- [Icon morph](../porcelain/icon-morph.md) (IconMorph) · recipe · Turns one icon into another, such as menu into close or play into pause; use it on toggle buttons so the change reads as one control.
- [Magnetic](../porcelain/magnetic.md) (Magnetic) · recipe · Pulls a button a little toward the pointer and springs it back; use it on the one call to action of a landing page.
- [Click burst](../porcelain/click-burst.md) (ClickBurst) · recipe · Pops a small burst of sparks from a control as it is clicked; use it for small wins like ticking off a task or liking a post.
- [Text reveal](../porcelain/text-reveal.md) (TextReveal) · recipe · Brings a heading in word by word or letter by letter out of a soft blur; use it for the opening line of a page or section.
- [Scroll reveal](../porcelain/scroll-reveal.md) (ScrollReveal, ScrollRevealTitle) · recipe · Lifts sections and their titles into place as they scroll into view; use it on long pages so content arrives as the reader gets there.
- [Text morph](../porcelain/text-morph.md) (TextMorph) · recipe · Changes a short label into the next in place, keeping the letters they share; use it for buttons and statuses that change as work goes on.
- [Text shimmer](../porcelain/text-shimmer.md) (TextShimmer) · recipe · Sweeps a soft light across a status line while work goes on, then settles to plain text; use it for thinking and generating steps.
- [Text scramble](../porcelain/text-scramble.md) (TextScramble) · recipe · Scrambles text through random letters before it settles; use it for codes, keys and short nav labels that should feel technical.
- [Chromatic text](../porcelain/chromatic-text.md) (ChromaticText) · recipe · Cycles the last word of a headline through several words behind an edge of colour; use it for a hero that names several audiences or uses.
- [Slot text](../porcelain/slot-text.md) (SlotText) · recipe · Rolls prices, counts and short words to their new value on reels; use it where a value changes after a choice, such as a ticket price.
- [Wave reveal](../porcelain/wave-reveal.md) (WaveReveal) · recipe · Carries in a second screen on a wave from the pressed button; use it to go from an action to its confirmation, such as pay to booked.
- [Parallax](../porcelain/parallax.md) (Parallax) · recipe · Moves layers at different speeds as the page scrolls; use it for depth in a hero image or between sections.
- [Scroll progress](../porcelain/scroll-progress.md) (ScrollProgress) · recipe · Shows how far the reader is through a page or article as a thin bar or a small ring; use it on long reads and guides.
- [Tilt card](../porcelain/tilt-card.md) (TiltCard) · recipe · Leans a card toward the pointer in 3D with a soft glare; use it for a ticket, pass or product card worth picking up.
- [Marquee](../porcelain/marquee.md) (Marquee) · recipe · Scrolls a strip of logos or short items without end, with a pause button; use it for a logo wall or a live ticker.
- [Hover highlight](../porcelain/hover-highlight.md) (HoverHighlight) · recipe · Glides one soft pill between the items of a list or nav under the pointer and keyboard focus; use it for menus and side navs.
- [Shader background](../porcelain/shader-background.md) (ShaderBackground) · recipe · Draws a quiet animated WebGL background of colour, ribbons or dots from the theme; use it behind a hero or a banner, with a way to pause it.
- [Card dealer](../porcelain/card-dealer.md) (CardDealer) · recipe · Deals cards between a deck, a fanned hand and a pile with arcing moves; use it for flashcards, card games or picking from a set.

### Blocks

Whole page sections built from components: an app shell and sidebar, dashboard panels, sign in and sign up, settings, a planner, a records table, a chat panel, plus the parts to build more.

- [App shell](../porcelain/app-shell.md) (AppShell) · block · Sidebar with search, sections of links and the signed-in person; a breadcrumb header with actions; a content area that scrolls.
- [Approval with run history](../porcelain/approval-with-history.md) (ApprovalWithHistory) · block · An agent's request for permission next to the steps its run took. The decision is written into the history.
- [KPI row](../porcelain/kpi-row.md) (KpiRow) · block · A row of headline numbers, each with a trend line and its change against the last period. Four, two or one across by the row's width.
- [Top customers](../porcelain/top-customers.md) (TopCustomers) · block · Customers, repeat rate and average order over the top customers ranked by spend.
- [Profit and loss](../porcelain/profit-and-loss.md) (ProfitAndLoss) · block · Net sales, costs, profit and margin with trends, over month-by-month net sales against costs.
- [Prompt cache](../porcelain/prompt-cache.md) (PromptCache) · block · This month's net savings from prompt caching, the requests and input tokens it served, and the reads and writes behind it.
- [Error budget](../porcelain/error-budget.md) (ErrorBudget) · block · A 30-day SLO's budget: what's left, what went before today and today, and the burn rate over a few windows.
- [Build health](../porcelain/build-health.md) (BuildHealth) · block · How often CI goes green on the first try, as a week of daily columns against a target, with re-runs and median run time.
- [Data tests](../porcelain/data-tests.md) (DataTests) · block · Last night's data tests: how many failed of how many ran, and each failing test with its model and failed rows.
- [Chat panel](../porcelain/chat-panel.md) (ChatPanel) · block · A complete AI chat: a header with the model and New chat, suggested prompts when empty, the streaming conversation and the message box, as a sidebar or a full pane.
- [Sign in](../porcelain/sign-in.md) (SignIn) · block · A sign-in page with email and password, Remember me, Forgot password, provider buttons and an art panel beside the form.
- [Workspace sign up](../porcelain/workspace-sign-up.md) (WorkspaceSignUp) · block · A three-step sign-up: the account, the workspace and its URL, then a plan and teammate invites, with a progress rail and a summary.
- [Appearance settings](../porcelain/appearance-settings.md) (AppearanceSettings) · block · A settings section for logo, brand colour, theme and density, with layout toggles and Save and Reset that follow unsaved changes.
- [Workspace sidebar](../porcelain/workspace-sidebar.md) (WorkspaceSidebar) · block · An app sidebar with a workspace switcher, a search that filters every item (press /), folding groups and badges, that collapses to an icon rail.
- [Planner calendar](../porcelain/planner-calendar.md) (PlannerCalendar) · block · An event calendar with day, week and month views, a now-line, a next-up card, event cards and a to-do sidebar.
- [Records table](../porcelain/records-table.md) (RecordsTable) · block · A database-style table section with saved views as tabs, search, column filters, header sort, bulk actions on selected rows and CSV export.
- [Dual sidebar](../porcelain/dual-sidebar.md) (DualSidebar) · block · An icon rail of spaces beside a resizable panel of pages, a More menu and collections, which hides with [ and floats over the page on a narrow screen.
- [Task table](../porcelain/task-table.md) (TaskTable) · block · A project tracker section with search (⌘K), filters, sort and Overview, List and Table views of tasks grouped by label, assignee, status, parent or priority, each group paged.
- [Revenue card](../porcelain/revenue-card.md) (RevenueCard) · block · A period's revenue total and change over a daily line drawn against the period before, with a 7, 14 or 28 day switch.
- [Trends card](../porcelain/trends-card.md) (TrendsCard) · block · Several metrics' percentage changes on one band around zero, with each value read out above at the crosshair.
- [Balance card](../porcelain/balance-card.md) (BalanceCard) · block · A balance split into accounts, month by month as stacked bars or a table, with the latest month's figures on top.
- [Company record](../porcelain/company-record.md) (CompanyRecord) · block · A CRM company page: the company with how close you are, tabs over a filterable activity timeline with meeting guests, the team, and its facts, deal and lists.
- [Contact record](../porcelain/contact-record.md) (ContactRecord) · block · A CRM contact page: the person with quick actions, contact, about and company panels you can rearrange, and a tabbed history of activity, tasks, calls, deals and email.
- [Designer profile](../porcelain/designer-profile.md) (DesignerProfile) · block · A creative’s public profile: cover and avatar with follow, hire and message, an about card that expands, details with skills that filter the case studies, and a case-study carousel.
- [Week dashboard](../porcelain/week-dashboard.md) (WeekDashboard) · block · A personal work page with sprint hours, delivery against a goal, the latest activity and tabs for issues on you, opened by you and watched.
- [Dispatch board](../porcelain/dispatch-board.md) (DispatchBoard) · block · A day timeline of visits by person or by client, with travel links, a coverage row, a week summary, a visit card and a new visit form that avoids clashes.
- [Appointment calendar](../porcelain/appointment-calendar.md) (AppointmentCalendar) · block · A booking calendar with day, week, month and staff views, stat cards, a details card, a booking form that warns about clashes and a waitlist that books the next free slot.
- [Social dashboard](../porcelain/social-dashboard.md) (SocialDashboard) · block · A social channels dashboard: today's tally on a goal gauge, audience growth with engagement lines, the busiest hours, and the audience by age and country.
- [Command hero](../porcelain/command-hero.md) (CommandHero) · block · A landing section with a command palette in the page that searches AI agents and tasks, runs one with Enter and reports the hand-off.
- [Site header](../porcelain/site-header.md) (SiteHeader) · block · A website header that sticks and turns solid on scroll, with mega menu panels and a menu sheet on narrow screens.
- [Site footer](../porcelain/site-footer.md) (SiteFooter) · block · A website footer with link columns, a newsletter signup, legal and social links and a system status.
- [Hero section](../porcelain/hero-section.md) (HeroSectionWindow, HeroSection) · block · A landing page hero with a headline, actions, an install line and a product shot that settles from a tilt.
- [Page header](../porcelain/page-header.md) (PageHeader) · block · The top of an app page with breadcrumbs, title, status, actions and tabs that condenses as the body scrolls.
- [Contact section](../porcelain/contact-section.md) (ContactSection) · block · A contact form that turns into a confirmation, ways to reach support, or office cards with live local time.
- [FAQ section](../porcelain/faq-section.md) (FaqSection) · block · A frequently asked questions section as an accordion, a list split into topics, or a searchable list that highlights matches.
- [Comparison table](../porcelain/comparison-table.md) (ComparisonTable) · block · A table that compares your product with alternatives feature by feature, with a sticky header, grouped rows and a switch to show only the differences.
- [Plan comparison](../porcelain/plan-comparison.md) (PlanComparison) · block · Two or three plans side by side with a billing switch whose prices roll, a feature list that can hide shared rows, and a button to choose a plan.
- [Blog grid](../porcelain/blog-grid.md) (BlogGrid) · block · A blog index with a featured post, category filters with counts and a paged grid of cards, where a card opens into a reader in place.
- [Changelog feed](../porcelain/changelog-feed.md) (ChangelogFeed) · block · A scrolling list of product updates grouped by month, with kind filters, a month bar that follows the scroll, expandable entries and a subscribe field.
- [Passwordless sign in](../porcelain/passwordless-sign-in.md) (PasswordlessSignIn) · block · Sign in without a password: an email, then a one-time code, or a passkey or SSO straight away, then a welcome back.
- [Sign up](../porcelain/sign-up.md) (SignUp) · block · A one-card registration form with name, email and password checks, a terms box and a welcome state once the account exists.
- [Empty scenes](../porcelain/empty-scenes.md) (EmptyScenes) · block · One animated drawing for four empty states, no results, offline, caught up and not found, whose shapes morph as the scene or its action changes.
- [Not found](../porcelain/not-found.md) (NotFound) · block · A 404 page with the code drawn five ways, scrambling, magnetic, spotlight, a fanned deck or a terminal, plus a title and ways back.
- [Analytics dashboard](../porcelain/analytics-dashboard.md) (AnalyticsDashboard) · block · A reporting page from your daily numbers: a folding sidebar, a range control, metrics that pick what the chart draws against the period before, and a table of your rows with filters and search.
- [Agent home](../porcelain/agent-home.md) (AgentHome) · block · Connect apps, try a voice request, approve a simulated payment and undo recent actions on one mobile screen.

## Sources

- UI Stacks free components (https://github.com/nazmijavier/uistacks), MIT, © 2026 UI Stacks (Meya Lab), commit 71248f2: the first component set, from buttons and fields to marketing parts and effects (ported by scripts/port-uistacks.mjs).
- Arc free components and blocks (https://github.com/kuratlielia/uiarc), MIT, © 2026 Elia Kuratli, commit 8302b52: dialogs, drawers, sheets, menus and the command palette; calendars and pickers; tables, filters and the JSON viewer; editors, file drops and other inputs; sliders and toggles; toasts; most charts; text effects; comments, reactions and notifications; steppers, countdowns and onboarding; marketing, content and sign-in blocks. Restyled onto Porcelain tokens.
- beUI free components (https://github.com/starc007/ui-components), MIT, © 2026 Saurabh Chauhan, commit 76c1804: the AI chat and agent components; buttons and micro-interactions; media, gesture and container components; text effects, sidebars, the data grid and social pieces; parts of the menus, selects, command palette, colour picker and several charts. Restyled onto Porcelain tokens.
- Panelo UI free blocks (https://github.com/raycanvas-ai/paneloui), MIT, © 2026 Raycanvas, commit e619cf0: blocks rebuilt from Porcelain components (sign-in and sign-up, settings, sidebars, planner, tables, dashboards, work, CRM and profile pages) and a few chart components.
- Bisque uses Porcelain's components and blocks with their original attribution. Its tokens and control styling, the Agent home block and its seven companion components are original Kiln work.
