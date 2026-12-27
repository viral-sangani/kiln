# Liquid Glass

Translucent, light-bending product UI: buttons, cards, menus, popovers and dialogs of real WebGL glass that bend, frost and tint the backdrop at their rounded rims and swell on springs under the pointer, over frosted panels, lit edges and one clear blue accent.

Best for: consumer apps and media players; dashboards and widgets over imagery or colour; AI assistants and chat overlays; settings, control centres and floating toolbars; marketing pages that want depth and motion.

288 of its items are Porcelain's implementations, re-exported, with the same slugs, names, exports, props and examples. Switching a project between the two means changing the import path and the stylesheet, and adding or removing `<GlassSurfaces>`.

## Look

- **Surfaces**: A plain page with no gradient or coloured light behind the glass: neutral light grey, or solid black in Dark. Buttons (secondary, outline), icon buttons (outline, soft), cards (raised, outlined) and the panels of dropdown menus, context menus, popovers and dialogs are drawn in WebGL2 glass under GlassSurfaces: the backdrop is painted into a texture and bent at the rounded rim (pills bend along the rim, cards through a rounded bezel), frosted, saturated and tinted (white over 60% for controls, 85% for cards and 90% for menus, popovers and dialogs in Light; neutral smoke in Dark), with a rim lit from the upper left; floating panels keep their wide CSS shadow. Everything else, and these too without WebGL2, is frosted CSS glass: panels at about 76% (Light) or 66% (Dark) opacity with a 22 px backdrop blur and 180% saturation; menus, popovers and dialogs denser at 85% or 80% with a 30 px blur; buttons and fields blur 14 px. Dark mode is neutral smoked glass over solid black.
- **Colour**: Cool neutral glass that takes its tint from what is behind it, one adjustable accent (signal, a clear system blue at hue 252), green, amber and red for status, violet for AI, and chart series in a fixed order: the accent, coral, teal, ochre, orchid (a warm or green accent leads the series in a deep tone, in Light, or a pale one, in Dark).
- **Shape**: Soft and continuous: 14 px controls, 18 px menus, 24 px panels and 30 px sheets, all scaled by one roundness dial.
- **Depth**: Glass controls, cards and floating panels bend what lies behind their rims (a dialog bends its dimmed, blurred scrim), split colour slightly where the bend is steepest and cast a soft shadow; the rim light leans towards the pointer. Frosted surfaces have a lit inner rim (brightest on the top edge), a thin cool outer line, a sheen across the face and a wide, soft shadow in a cool shade colour, instead of hard borders.
- **Type**: Tailwind's default system sans stack; 13 to 14 px interface text in a cool near-black (Light) or near-white (Dark) that stays AA over the glass.
- **Motion**: A long, liquid settle (ease-out cubic-bezier(0.32, 0.72, 0, 1)) and Kiln's shared springs. Glass buttons swell under the pointer (1.04), grow when pressed (1.08) and, held and dragged, stretch after the pointer like gel and swing back; cards and floating panels stay still, their glass riding their open and close motion. Reduced motion freezes every spring at its target.

## Setup

In the root stylesheet, right after Tailwind:

```css
@import "tailwindcss";
@import "@kiln/ui/glass/styles.css";
```

Wrap the app once, at its root, or the components keep their CSS look without Liquid Glass's WebGL glass. Put `bg-page text-ink min-h-dvh` on `<body>`, so the glass has light to bend.

```tsx
import { GlassSurfaces } from "@kiln/ui/glass";

<GlassSurfaces>
  <App />
</GlassSurfaces>
```

```tsx
import { Button } from "@kiln/ui/glass";
import { Panel } from "@kiln/ui/glass/blocks";
import { springs, useReduceMotion } from "@kiln/ui";
```

Modes: light, dark. Dark mode: put the `dark` class on `<html>` (or any ancestor).

## Dials

Set on `:root` (or any element, to change only its subtree):

- `--kiln-signal-hue` (default 252): Accent hue in OKLCH degrees, a plain number from 0 to 360 with no unit, for example 252 blue, 190 teal, 150 green, 70 amber, 25 red, 295 violet. Every hue keeps AA in Light, Dark and reduced transparency. Outside 177 to 335 the first chart series turns deep (Light) or pale (Dark) so it never reads as the coral second series. Run pnpm check:contrast --theme glass --hue <deg> after changing it.
- `--kiln-roundness` (default 1): Multiplies every radius: 0 square, 0.5 crisp, 1 default, 1.4 soft, 1.8 round.
- `--kiln-glass-blur` (default 22px): Backdrop blur behind cards, sheets and sticky bars (menus use --kiln-glass-blur-float, 30px; buttons and fields --kiln-glass-blur-control, 14px).
- `--kiln-glass-saturate` (default 180%): How much colour the glass pulls from behind it; 100% for neutral frost.
- `--kiln-glass-ambient` (default none): Light painted on bg-page and bg-backdrop for the glass to refract. The theme paints none; a project that wants some sets its own background-image layers, staying inside the supported backdrop range.

## Styling your own markup

- Liquid Glass has the same components, names and props as Porcelain; only the stylesheet and the import path change (@kiln/ui/glass, @kiln/ui/glass/styles.css). For the WebGL glass, render GlassSurfaces from @kiln/ui/glass once around the app: every Button (secondary, outline), IconButton (outline, soft), Card (raised, outlined) and Dropdown menu, Context menu, Popover and Dialog panel under it, inside blocks too, then draws it. Use the same token utilities as Porcelain: the glass look comes from this theme, never from extra classes in your markup.
- Page: bg-page text-ink. The page is flat (light grey, or black in Dark): add no decorative gradient or glow behind the glass. Glass keeps text AA over any backdrop with OKLCH lightness of at least 0.70 in Light, or at most 0.45 in Dark (any hue, chroma up to 0.2). Put brighter or darker imagery under bg-page, not straight under a card. Cards: bg-panel rounded-panel shadow-resting with p-5. Menus and popovers: bg-float rounded-menu shadow-floating. A card inside a card takes rounded-nested on bg-inset.
- Text: text-ink for primary, text-ink-muted for secondary, text-ink-faint for hints and placeholders. Keep body text on panels, not straight on a busy backdrop. Sizes: text-body, text-label, text-caption, text-title or text-heading with font-semibold. Use tabular-nums for numbers that change or line up.
- Depth comes from the material: shadow-resting, shadow-floating, shadow-button and shadow-control surfaces (and bg-float, bg-scrim and sticky bars on bg-panel) get the backdrop blur, the lit rim and the sheen from the theme's material.css. Dividers are border-line (or divide-line). Do not stack more than two glass layers, because a third turns muddy.
- WebGL glass bends what is behind it (imagery, content, text); on the flat page it shows its tint and lit rim. It repaints its backdrop when the page scrolls, resizes or changes, and is idle otherwise; it pictures backgrounds (colours, linear and radial gradients, images), text, SVG, images, canvases and video, but not shadows, conic gradients, masks, rotation or ::before/::after. Glass that sits over moving content stays as it was until something changes. Without WebGL2, under reduced transparency and in forced colours, the same components keep the frosted CSS look, which is AA by itself.
- Colour stays neutral. signal is the only accent: selection, focus, the current item and the first data series, never decoration. Status colours (positive, caution, critical) mean status only, as bg-*-wash with text-*-ink. The ai tokens mark AI-generated content and model activity. Charts colour series with viz-1 to viz-5 in that order (the accent, then coral, teal, ochre and orchid), for data only.
- Shape: match the radius to the control height: rounded-control-xs (28 px), rounded-control-sm (32), rounded-control (36 to 40), rounded-control-lg (48). rounded-chip for chips and tags, rounded-panel for cards. Spacing stays on Tailwind's 4 px scale.
- Focus is always visible: focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page (ring-offset-panel inside a card).
- Motion: motion/react with springs.glide from @kiln/ui for most moves and springs.snap for small pops. Check useReduceMotion() and fall back to a fade or no animation.
- Never write hex, rgb, Tailwind palette colours or your own backdrop-blur on Kiln surfaces. Use tokens only: then Dark mode, reduced transparency (the WebGL glass goes, the CSS glass turns opaque and the blur and sheen go), forced colours (surfaces get system outlines) and the accent dial all work with no extra code.

## Tokens

### Colours

Use with any colour utility: `bg-*`, `text-*`, `border-*`, `divide-*`, `ring-*`, `outline-*`, `fill-*`, `stroke-*`.

| Name | Role |
| --- | --- |
| `page` | app background |
| `backdrop` | area behind a group of panels |
| `panel` | cards, fields and sheets |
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
| `ai` | AI accent: generated content, model activity |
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
| `micro` | 2 | ticks, chart bars |
| `mini` | 5 | swatches, small marks |
| `key` | 7 | keycaps |
| `chip` | 10 | chips and tags |
| `control-xs` | 10 | 28 px controls |
| `control-sm` | 12 | 32 px controls |
| `control` | 14 | 36 to 40 px controls |
| `control-lg` | 18 | 48 px controls |
| `menu` | 18 | menus and popovers |
| `nested` | 20 | cards inside cards |
| `panel` | 24 | cards and panels |
| `panel-lg` | 30 | large sheets |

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

### Actions

Buttons and other things you press to make something happen.

- [Button](button.md) (Button): Five variants, five sizes, pill or rounded, with icons, a shortcut, a loading state and an optional press ripple.
- [Icon button](icon-button.md) (IconButton): A glyph-only button in four styles, round or square, that can act as a toggle or carry an unread dot.
- [Split button](split-button.md) (SplitButton): One main action with a chevron beside it that opens the related actions, like scheduling or voiding an invoice.
- [Bell button](bell-button.md) (BellButton): A notification bell that rings when the unread count goes up and opens a panel of recent activity.
- [Copy button](copy-button.md) (CopyButton): Puts a value on the clipboard and confirms it in place, as a bare icon in a row or as a labelled button.
- [Action button](action-button.md) (ActionButton): A button that runs an async action and shows its progress in place: pending, then success or an error, then back to rest.
- [Action swap](action-swap.md) (ActionSwapText, ActionSwap): A button that steps through states such as Follow and Following, swapping its label with a morph, blur, roll or letter cascade.
- [Arrow button](arrow-button.md) (ArrowButton): A large pill call to action whose knob of chevrons stretches across it on hover or focus.
- [Button group](button-group.md) (ButtonGroup): Related actions joined into one surface with a gliding highlight, labels that swap to confirm, and a chevron for more actions.
- [Confirm button](confirm-button.md) (ConfirmButton): A destructive action that asks in place: the pill morphs into a question, then a spinner, then a result with Undo.
- [Expandable control](expandable-control.md) (ExpandableControl, ExpandableControlChip): An icon toggle that grows to show its label while on, and a chip that reveals an action such as remove.
- [Expanding button group](expanding-button-group.md) (ExpandingButtonGroup): A compact pill of icon actions where the one you point at shows its label and can confirm in place.
- [Floating button group](floating-button-group.md) (FloatingButtonGroup): Soft buttons in a tray with one shared highlight that morphs between them, for a canvas or selection toolbar.
- [Hold to confirm](hold-to-confirm.md) (HoldToConfirm): A button that commits only after it is held, with a fill that tracks the hold and rewinds if let go early.
- [Metallic button](metallic-button.md) (MetallicButton): A button with a polished chrome rim that drifts and catches a sweep of light on hover, for a premium call to action.
- [Slide to confirm](slide-to-confirm.md) (SlideToConfirm): A track with a handle to drag to the end, for an action that should take a deliberate gesture, like paying.
- [Like button](like-button.md) (LikeButton): A heart toggle with an optional count that blooms its fill and throws sparks when liked.
- [Bookmark button](bookmark-button.md) (BookmarkButton): A save toggle whose ribbon fills and stamps a check, with or without its Save and Saved words.
- [Upvote button](upvote-button.md) (UpvoteButton): A vote toggle with a count, stacked for launch lists or as a pill, that floats a +1 when pressed.
- [Follow button](follow-button.md) (FollowButton): A follow toggle that confirms with a check, reads Following, and offers Unfollow on hover.
- [Clap button](clap-button.md) (ClapButton): Applause you can press or hold, with a running total, a bubble of your own claps and a per-person cap.
- [Share button](share-button.md) (ShareButton): A share button that fans out a few round options, like copy link or email, and confirms the one you pick.
- [Send button](send-button.md) (SendButton): A send button whose paper plane flies off while the message sends, then lands a check with Sent.
- [Download button](download-button.md) (DownloadButton): A download button that fills with real progress and its percentage, then settles on Downloaded.
- [Refresh button](refresh-button.md) (RefreshButton): A refresh button whose arrows wind up, spin while the reload runs and coast to a stop on Updated.
- [Pin button](pin-button.md) (PinButton): A pin toggle whose pin lifts and drops into place, for keeping a note, chat or item at the top.
- [Add to cart](add-to-cart.md) (AddToCart): An add-to-cart button that morphs into a quantity stepper once the item is in the cart.
- [Lock toggle](lock-toggle.md) (LockToggle): A lock toggle whose shackle lifts and swings open, for locking a record, layer or setting.
- [Mute toggle](mute-toggle.md) (MuteToggle): A round speaker toggle whose sound waves fold away under a slash when muted.
- [Resend button](resend-button.md) (ResendButton): A resend-code button with its own countdown that charges up, then sends and starts over.
- [Back to top](back-to-top.md) (BackToTop): A round scroll-to-top button with a progress ring that shows once the reader is partway down.
- [Action bar](action-bar.md) (ActionBar): A floating toolbar of icon actions whose labels slide out when it is hovered or focused.
- [Overflow actions](overflow-actions.md) (OverflowActions): A row of main actions whose extra actions slide out of a More button instead of a dropdown.

### Text entry

Fields people type or drop into: text, numbers, money, codes, tags, phone numbers, search, mentions, rich text, shortcuts, signatures, files.

- [Chip input](chip-input.md) (ChipInput, chipInputLabels): Turns typed or pasted emails into removable chips, suggests teammates as you type and marks bad addresses in red.
- [Copy field](copy-field.md) (CopyField, maskSecret, copyFieldLabels): A read-only field for a link or a secret key, with a copy button and an eye that reveals the secret.
- [Currency input](currency-input.md) (CurrencyInput, currencyInputLabels, CURRENCIES): An amount field that groups digits as you type, with a currency menu that switches the symbol and decimals.
- [Inline edit](inline-edit.md) (InlineEdit, inlineEditLabels): Text that becomes an input when clicked and saves on Enter or blur, with Saving and Saved feedback.
- [Input](input.md) (Input, inputLabels): A labelled text field with a hint, an icon, a prefix and suffix, a clear button and error or success states; shown in a small booking form that checks, posts and clears.
- [Number input](number-input.md) (NumberInput, numberInputLabels): A number field with steppers, limits and a unit that reads numbers in the locale's own way; its pill look is a cart line's quantity.
- [OTP input](otp-input.md) (OtpInput, otpInputLabels): One cell per character for a one-time code, with paste support, a split layout and a shake when it is wrong.
- [Password input](password-input.md) (PasswordInput, passwordInputLabels, DEFAULT_PASSWORD_RULES): A password field with an animated show toggle, a four-step strength meter and rules that tick off as you type.
- [Phone input](phone-input.md) (PhoneInput, flagOf, phoneInputLabels, PHONE_COUNTRIES): A phone field that formats the number for the chosen country and reports it in E.164 form.
- [Search input](search-input.md) (SearchInput, searchInputLabels): A search field with a ⌘K shortcut, a spinner, a result count and recent searches, or a round button that opens into one.
- [Textarea](textarea.md) (Textarea, textareaLabels): A multi-line field that grows with its text, with a character counter and room for a formatting toolbar.
- [Time input](time-input.md) (TimeInput, formatTime): A time field with hour and minute segments, an AM/PM switch, suggested times and an “in 2 hours” hint.
- [File dropzone](file-dropzone.md) (FileDropzone, fileDropzoneLabels): Drag files in or browse for them, then watch each one's upload progress, errors and thumbnails in a list you can retry or remove from.
- [Scrub input](scrub-input.md) (ScrubInput, scrubInputEvaluate): A number field you change by dragging its label, as in design tools, that still takes typing, sums and arrow keys.
- [Mention input](mention-input.md) (MentionInput, mentionInputSerialize, mentionInputParse): A comment box where @ suggests people and # suggests channels, turning picks into tokens with a structured value.
- [Shortcut recorder](shortcut-recorder.md) (ShortcutRecorder, shortcutRecorderNormalize, shortcutRecorderFromEvent, shortcutRecorderMatches, shortcutRecorderKeys, shortcutRecorderFormat, shortcutRecorderPlatform, shortcutRecorderReserved): Records a key combination for a settings page, shows it as key caps and warns about clashes and reserved keys.
- [Signature pad](signature-pad.md) (SignaturePad, signaturePadIsEmpty, signaturePadToPath, signaturePadToSvg, signaturePadToDataUrl, signaturePadSize): Sign with a mouse, pen or finger in smooth ink, or type your name instead, with undo, clear and PNG or SVG export.
- [Rich text editor](rich-text-editor.md) (RichTextEditor, richTextEditorNormalizeUrl, richTextEditorFromMarkdown, richTextEditorToMarkdown, richTextEditorSanitize): A small WYSIWYG editor with a formatting toolbar, Markdown shortcuts and clean HTML or Markdown output.
- [Morphing search](morphing-search.md) (MorphingSearch, morphingSearchLabels): A search bar that widens when focused and grows a panel of results, or turns search terms into filter chips.

### Choice

Picking from options: checkboxes, radios, selects and multi-selects, switches, segmented controls, sliders, steppers, ratings, colours.

- [Checkbox](checkbox.md) (Checkbox): On or off choices, with a dash on a parent box when only some of its items are on.
- [Combobox](combobox.md) (Combobox): A searchable select that filters grouped options as you type, matching details and keywords too.
- [Filter chips](filter-chips.md) (FilterChips): Pill toggles with counts that narrow a list, several at a time or just one, with extras folded behind “+N more”.
- [Radio group](radio-group.md) (RadioGroup): Exactly one pick from a short list, as plain radios, as cards with a price, or as icon tiles with a gliding ring.
- [Rating](rating.md) (Rating): Stars that show an average score or let someone leave their own, with a word for each level.
- [Step slider](step-slider.md) (StepSlider): A slider that snaps to a few named levels, with a recommended stop and labelled ends.
- [Switch](switch.md) (Switch): A setting that turns on or off the moment it is flipped, with a label and a hint.
- [Theme toggle](theme-toggle.md) (ThemeToggle): A Light and Dark picker with a sliding thumb or a single icon button, that can repaint the page with a reveal, eclipse, split or rise.
- [Segmented control](segmented-control.md) (SegmentedControl): One choice from a few options side by side, with a thumb that slides under the chosen one, for views, periods and modes.
- [Toggle group](toggle-group.md) (ToggleGroup, ToggleGroupItem): A toolbar of toggle buttons, either several on at once (bold, italic) or one at a time (alignment), with arrow-key navigation.
- [Slider](slider.md) (Slider): Picks a number or a range by dragging along a track, with marks, a value bubble, a histogram for range filters, an elastic feel, and inset, fluid and wave looks.
- [Select](select.md) (Select): A button that opens a list of options and shows the one picked, with groups, descriptions, a placeholder and form support.
- [Multi-select](multi-select.md) (MultiSelect): A field for picking several options, shown as removable chips, with search, select all, clear and a maximum.
- [Color picker](color-picker.md) (ColorPicker, colorPickerToHex, colorPickerFormat, colorPickerParse): Picks a colour on a saturation area with hue and opacity sliders, hex, RGB or HSL fields, swatches and an eyedropper.
- [Poll](poll.md) (Poll): A question with options to vote on that turns into result bars with percentages once you vote.
- [Task check](task-check.md) (TaskCheck): A round to-do checkbox whose label is struck through with a drawn line when the task is done.
- [Ruler slider](ruler-slider.md) (RulerSlider): Picks a precise number on a tape measure that slides under a fixed needle, with momentum, a rolling readout and a unit.
- [Wheel picker](wheel-picker.md) (WheelPicker): Picks one option on a turning 3D drum, like a phone's date wheels, by flick, scroll, tap, keys or typing.
- [Arc picker](arc-picker.md) (ArcPicker): Picks one option from a short list laid along a curve that you drag or scroll like a dial, with brackets around the choice.
- [Color swatches](color-swatches.md) (ColorSwatches): Picks one colour from a small palette of swatches, such as a product's finishes, with a ring that hops to the choice.
- [Morph select](morph-select.md) (MorphSelect): A select whose closed field grows into its own list in place, with search once the list gets long.
- [Billing toggle](billing-toggle.md) (BillingToggle, BillingTogglePrice): A Monthly and Yearly switch for pricing, with a savings note and a price that counts to its new amount.

### Date and time

Calendars, date and date-range pickers, and time pickers.

- [Calendar](calendar.md) (Calendar): A month grid for picking one day, several days or a range, with unavailable days, locales and full keyboard support.
- [Date picker](date-picker.md) (DatePickerField, DatePicker, datePickerPanelMotion): A form field that opens a calendar in a popover to pick one day, with a label, hint, error and clear button.
- [Date range picker](date-range-picker.md) (DateRangePicker, dateRangePickerPresets): A field that opens two months and presets such as Last 7 days to pick a start and end date, then Apply.
- [Time picker](time-picker.md) (TimePicker): A field that opens a list of times, or hour and minute columns, with a step, earliest and latest times and booked slots.

### Navigation

Moving around an app: tabs, breadcrumbs, trees, accordions, pagination.

- [Accordion](accordion.md) (Accordion): Stacked headers that open to show their content, one at a time or several together.
- [Tree view](tree-view.md) (TreeView): Nested folders and files that open, close and select by pointer or keyboard, with status badges.
- [Breadcrumbs](breadcrumbs.md) (Breadcrumbs): The trail from the root to the current page, folding its middle into a menu when it runs long.
- [Tabs](tabs.md) (Tabs): Switches between sibling views in one spot, with a sliding indicator and optional counts.
- [Pagination](pagination.md) (Pagination): Steps through a long list a page at a time, with a rows-per-page picker and the visible range.
- [User menu](user-menu.md) (UserMenu, USER_MENU_STATUSES): The account menu behind a person's photo, with their status, theme switch, shortcuts and sign out.
- [Scroll-to button](scroll-to-button.md) (ScrollToButton): A button that glides the page or a panel to a section, such as Jump to pricing, and moves keyboard focus there.
- [Collapsible](collapsible.md) (Collapsible, CollapsibleTrigger, CollapsibleContent, CollapsibleIndicator, useCollapsible): One trigger that shows and hides a section with a smooth height animation, for advanced options or extra detail.
- [Resizable panels](resizable-panels.md) (ResizablePanel, ResizablePanels): Side-by-side panes with draggable, keyboard-operable dividers, minimum widths and panes that snap closed.
- [Expandable tabs](expandable-tabs.md) (ExpandableTabs): A bottom tab bar whose tabs open a panel that grows out of the bar, as on a phone.
- [Morphing tabs](morphing-tabs.md) (MorphingTabs, morphingTabsPath): Tabs that join their panel in one liquid shape, and can be dragged to reorder or closed like browser tabs.
- [Dock](dock.md) (Dock, DockItem, DockSeparator): A floating bar of app icons with tooltips, a gliding highlight on the open one, and optional magnification.
- [Preview rail](preview-rail.md) (PreviewRail): A rail of thin ticks for jumping between sections, which previews each section in a card as you point at it.
- [Bounce nav](bounce-nav.md) (BounceNav): A vertical list of links whose small dot hops along an arc to the current page.
- [Stepper](stepper.md) (Stepper): Numbered steps joined by a line that fills as you go, for a checkout or setup flow, with finished steps you can go back to.
- [Sidebar](sidebar.md) (SidebarProvider, Sidebar, SidebarTrigger, SidebarRail, SidebarInset, SidebarHeader, SidebarContent, SidebarFooter, SidebarGroup, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarMenuSub, SidebarMenuSubItem, SidebarMenuSubButton, useSidebar): A composable app sidebar that folds to an icon rail with tooltips (⌘B), has folding groups and a gliding highlight, and becomes a slide-over sheet on phones.

### Overlays

Layers over the page: dialogs, alert dialogs, drawers, bottom sheets, a command palette, menus, hover cards, popovers, tooltips.

- [Popover](popover.md) (Popover): A small panel anchored to a button, for a quick choice or a short form, that hands focus back when it closes.
- [Tooltip](tooltip.md) (Tooltip): A short hint with an optional shortcut that appears on hover or keyboard focus.
- [Dialog](dialog.md) (Dialog): A modal window with a title, a scrolling body and footer actions, for a focused task such as a short form.
- [Alert dialog](alert-dialog.md) (AlertDialog): A confirmation that interrupts before a destructive or important action, with a spinner while it runs.
- [Drawer](drawer.md) (Drawer): A panel that slides in from an edge of the screen, for details or settings beside the page.
- [Bottom sheet](bottom-sheet.md) (BottomSheet): A mobile sheet that rises from the bottom, rests at snap points and closes with a flick down.
- [Command palette](command-palette.md) (CommandPalette): A searchable list of commands that opens with ⌘K, with groups, shortcuts, recent picks and nested pages.
- [Dropdown menu](dropdown-menu.md) (DropdownMenu): A menu of actions behind a button, with icons, shortcuts, checkbox and radio rows, submenus and a danger row.
- [Context menu](context-menu.md) (ContextMenu): A menu that opens where you right-click or long-press an item, or on Shift+F10, with the same rows as Dropdown menu.
- [Hover card](hover-card.md) (HoverCard, HoverCardProfile): A rich preview of a person, a link or a repository that opens after a short hover or on keyboard focus.
- [Lightbox](lightbox.md) (Lightbox): A grid of thumbnails that grow into a full-screen viewer with captions, paging, swipes and zoom.
- [Bloom menu](bloom-menu.md) (BloomMenu): A button that blooms into a grid of actions from its own centre, such as a Create menu.
- [Morph dialog](morph-dialog.md) (MorphDialog): A modal whose content moves between views inside one panel that springs to each view's height, and can unfold from its centre.
- [Morph popover](morph-popover.md) (MorphPopover, morphPopoverClip): A popover whose full-size panel is revealed from the corner nearest its trigger and retraces the same clip when it closes.

### Feedback

Status and system state: alerts, toasts, badges, progress, skeletons, empty states.

- [Alert banner](alert-banner.md) (AlertBanner): A full-width notice that can carry an action, switch tone as things resolve, and fold away when dismissed.
- [Badge](badge.md) (Badge): A small label for a status, count or plan, with tone icons, a loading spinner, a live pulse and a mode that announces when its text changes.
- [Date chip](date-chip.md) (DateChip, getDateChipState, dateChipLabels): A due date that reads as upcoming, due soon, overdue or done, worked out from today's date.
- [Empty state](empty-state.md) (EmptyState): Explains why a view is empty and offers the next step, for a first visit, a search with no hits or a failed load.
- [Priority icon](priority-icon.md) (PriorityIcon, PRIORITIES, PRIORITY_LABELS): A compact glyph for an issue's priority whose bars rise and fall as the level changes.
- [Progress](progress.md) (Progress): Shows how far a task has got, as a bar, a row of steps or a ring, with an indeterminate mode for unknown lengths.
- [Skeleton](skeleton.md) (Skeleton, SkeletonGroup, SkeletonLayout): Placeholder shapes that hold the layout while content loads and tell screen readers it is on its way.
- [Status icon](status-icon.md) (StatusIcon, WORKFLOW_STATUSES, STATUS_LABELS, STATUS_ICON_SYNC_STATUSES, STATUS_ICON_SYNC_LABELS): A distinct shape for each step of an issue workflow, plus sync states that morph from a spinning arc into done, warning or failed, so status reads without relying on colour.
- [Toast](toast.md) (Toaster, toasterLabels, toast): Short, non-blocking messages about what just happened, stacked in a corner, with an action such as Undo and a promise mode for work in progress.
- [Reactions](reactions.md) (Reactions, reactionsLabels): A row of reaction pills with counts under a post or comment, plus a button that opens a picker to add one.
- [Reaction picker](reaction-picker.md) (ReactionPickerGlyph, ReactionPickerTray, ReactionPicker, REACTION_PICKER_OPTIONS, reactionPickerLabels): One reaction button that opens a tray of choices and flies the picked one back into the button, Facebook style.
- [Notification stack](notification-stack.md) (NotificationStack, notificationStackLabels): Recent notifications stacked like cards that fan out into a list on hover or tap, with an optional View all link.
- [Notification center](notification-center.md) (NotificationCenterPanel, NotificationCenter, notificationCenterLabels): A bell with an unread count that opens an inbox of updates with All and Unread views, mark read and dismiss.
- [Spinner](spinner.md) (Spinner): A loading indicator in twelve styles, from a plain ring to braille glyphs and orbiting dots, announced as a status.
- [Pull to refresh](pull-to-refresh.md) (PullToRefresh, pullToRefreshLabels): A scroll area that reloads its content when pulled down from the top, with a Refresh button for keyboards.
- [Dynamic island](dynamic-island.md) (DynamicIsland, DynamicIslandView): A dark pill that springs open into the live activity that is running, such as a call, a timer or a download.
- [Feedback widget](feedback-widget.md) (FeedbackWidget): A corner button that grows into a short feedback form that posts like a real form, shows the server's error, and thanks the person before closing.
- [Cookie consent](cookie-consent.md) (CookieConsent, cookieConsentRead, cookieConsentClear, COOKIE_CONSENT_CATEGORIES): A cookie banner that opens into a preferences panel and folds into a small button that reopens it, with refusing as easy as accepting and an optional server action for each choice.
- [Onboarding checklist](onboarding-checklist.md) (OnboardingChecklist, onboardingChecklistNext, onboardingChecklistLabels): A getting-started checklist with a progress ring, steps that strike through and fold into a completed group, and step actions that can fail.

### Data display

Showing data and people: tables and tree tables, filters, JSON, avatars, numbers, code, lists, timelines, media.

- [Audio player](audio-player.md) (AudioPlayer): Plays short recordings like calls and voice notes, with a waveform you can click or drag to seek.
- [Avatar](avatar.md) (Avatar, AvatarGroup): A person's photo or initial, or a workspace logo, with an optional presence dot and a grouped form.
- [Avatar stack](avatar-stack.md) (AvatarStack): Overlapping faces for the people on a page, with name tags on hover and a count for the rest.
- [Brand mark](brand-mark.md) (BrandLogoProvider, BrandMark, useBrandLogo, brandKey): Shows a company or tool's logo from your own set, and a neutral letter tile when you haven't added one.
- [Code block](code-block.md) (CodeBlock, tokenize): Displays code with light syntax colour, line numbers, highlighted lines, language tabs and a copy button.
- [Kbd](kbd.md) (Kbd, KbdCombo): Draws keys and shortcuts, and can show a key held down as the person presses it.
- [Leaderboard](leaderboard.md) (Leaderboard): Ranks people by score for a chosen period, shows who moved, and keeps your own row in sight.
- [Rolling number](rolling-number.md) (RollingNumber): A figure that counts or rolls its digits to a new value, counts up in view, can hide behind dots, and shows the change in a chip.
- [Sortable list](sortable-list.md) (SortableList): A list people can put in their own order by dragging or with the keyboard, and remove rows from.
- [Stat card](stat-card.md) (StatCard): One headline number with its change and a small trend line you can scrub point by point.
- [Timeline](timeline.md) (Timeline): A record's history as dated events, grouped by day, with attachments and a fold for older entries.
- [Data table](data-table.md) (DataTable, dataTableValue, dataTableCellText, sortDataTableRows): A table of records with sortable columns, row selection, a sticky header, loading and empty states, and a footer for pagination.
- [Filter toolbar](filter-toolbar.md) (FilterToolbar, filterToolbarSummary): The bar above a list or table with search, filter chips, an add-filter menu, sort and view controls and a result count.
- [JSON viewer](json-viewer.md) (JsonViewer, jsonViewerPath, jsonViewerBranches): A collapsible tree of a JSON value with search, values coloured by type, long arrays folded into pages, and copy value or path.
- [Tree table](tree-table.md) (TreeTable): A table whose rows nest, with expand and collapse, indentation guides, sorting within each level and selection that cascades.
- [Comment thread](comment-thread.md) (CommentThread): A threaded discussion with nested replies, reactions, mentions, edit and delete, that folds away when resolved.
- [Expandable text](expandable-text.md) (ExpandableText): Long text clamped to a few lines with a soft fade, and a Read more toggle that opens it smoothly to its full height.
- [Card](card.md) (Card, CardMedia, CardHeader, CardTitle, CardDescription, CardAction, CardContent, CardFooter, CardStatus, CARD_TARGET_CLASS): A panel for one item, made of media, header, content and footer parts, that can lift as one target or open a quick look that grows out of it.
- [Expandable card](expandable-card.md) (ExpandableCard): A compact summary card that springs open in width and height to show its details, and closes on Escape.
- [Aspect ratio](aspect-ratio.md) (AspectRatio, AspectRatioImage): A frame that holds its content to a width-to-height ratio and glides when the ratio changes.
- [Scroll area](scroll-area.md) (ScrollArea): A scrolling box with soft faded edges and a thin overlay scrollbar that appears while you scroll.
- [QR code](qr-code.md) (QrCode): A scannable QR code drawn on a canvas that can build itself piece by piece in one of four styles.
- [Carousel](carousel.md) (Carousel): A slideshow you can swipe, flick or step through, as a row of slides or a turning 3D cylinder, with dots and optional autoplay.
- [Swipe deck](swipe-deck.md) (SwipeDeck): A stack of cards you swipe left or right, or decide with buttons and arrow keys, with undo.
- [Image compare](image-compare.md) (ImageCompare): Two images stacked with a divider you drag, or move with the arrow keys, to compare before and after.
- [Bookshelf](bookshelf.md) (Bookshelf): A row of book spines where picking one slides it off the shelf and turns it to show its cover.
- [Project folder](project-folder.md) (ProjectFolder): A folder whose files fan out on hover and fly into an overlay showing them all when pressed.
- [Card folder](card-folder.md) (CardFolder): A payment card in a sleeve that lifts out when pressed, with an eye button to show the full number and code.
- [Masonry](masonry.md) (Masonry): A feed of cards in columns that loads more as you near the end, with loading, error and empty states.
- [Swipe actions](swipe-actions.md) (SwipeActions, SwipeActionsRow): A list whose rows slide sideways to reveal actions such as archive and delete, with a menu for keyboards.
- [Usage meter](usage-meter.md) (UsageMeter, usageMeterStatus): A meter for a plan allowance such as storage or seats, split by category, with the space left, a limit marker and a struck-through overage.
- [Timeline scrubber](timeline-scrubber.md) (TimelineScrubber, timelineScrubberGeometry, timelineScrubberX, timelineScrubberScale, timelineScrubberYears): A horizontal timeline of event cards around a fixed playhead that you drag, flick, swipe or step through with the arrow keys.
- [Data grid](data-grid.md) (DataGrid, dataGridLabels): A spreadsheet-like table that draws only the rows in view and loads more as you scroll, with editable cells, renamable, resizable and reorderable columns, and row and column menus; Data table is lighter for a page of records.
- [Bracket](bracket.md) (Bracket): A knockout tournament as columns of match cards you page through, or as a wheel around the final.
- [Seat map](seat-map.md) (SeatMap): A 3D aircraft cabin for choosing a seat for each passenger on a booking, with prices, taken seats and a total.

### Charts

Charts for dashboards and reports: lines, bars, sparklines, donuts, gauges, funnels, heatmaps, treemaps, streamgraphs and more.

- [Compare bars](compare-bars.md) (CompareBars): Daily bars for one period at a time, with last week's figures drawn as dashed outlines to beat.
- [Grouped bar](grouped-bar.md) (GroupedBar): Side-by-side bars for a few series across categories, with a tooltip per group.
- [Donut chart](donut-chart.md) (DonutChart): Shares of a whole as a ring; point at or pin a slice to read it in the centre.
- [Ring stats](ring-stats.md) (RingStats): Progress towards two or three goals as nested rings, with a check once a goal is met.
- [Streamgraph](streamgraph.md) (Streamgraph): Stacked areas flowing around a centre line, showing how the mix of several parts changes over time.
- [Brush chart](brush-chart.md) (BrushChart): A detail line chart over an overview of the whole series, with a window you drag or resize to zoom.
- [Ridgeline](ridgeline.md) (Ridgeline): Overlapping distribution curves, one per category, to compare the shape of many groups at a glance.
- [Waffle chart](waffle-chart.md) (WaffleChart): A 10 × 10 grid of cells where each part of a whole fills its share, one cell per percent.
- [Slope chart](slope-chart.md) (SlopeChart): Before and after values for several items joined by lines, showing who rose, who fell and how ranks changed.
- [Funnel chart](funnel-chart.md) (FunnelChart): Conversion stages narrowing from first visit to purchase, with each stage's count and the rate between stages.
- [Line chart](line-chart.md) (LineChart): One or more series over time, with a crosshair and tooltip, gaps for missing values and reference lines.
- [Bar chart](bar-chart.md) (BarChart): Bars for one or more series, side by side or stacked, vertical or horizontal, with negative values below zero.
- [Sparkline chart](sparkline.md) (SparklineChart): A tiny inline trend as a line, an area or bars, with a dot on the latest point and a text alternative.
- [Gauge](gauge.md) (Gauge): A reading on a half or three-quarter arc, with status bands, a target tick and a label.
- [Activity heatmap](activity-heatmap.md) (ActivityHeatmap): A year of daily counts as a calendar grid, with month and weekday labels, a tooltip and a legend.
- [Treemap](treemap.md) (Treemap): Nested values as tiles sized by their share, with detail on hover and focus and zooming into a branch.
- [Sankey chart](sankey-chart.md) (SankeyChart): Weighted flows between stages, such as signups from each source through trial to paid, with each node's in and out.
- [Bump chart](bump-chart.md) (BumpChart): How items rank against each other over time, one line per item, with rank changes and a pinnable highlight.
- [Composition chart](composition-chart.md) (CompositionChart): Each part's share of a whole over time, as 100% stacked bars or areas, with a crosshair and a share legend.
- [Status bar](status-bar.md) (StatusBar, STATUS_BAR_STATUSES): One bar per day coloured by status, like an uptime history on a status page, with a legend and incident notes.
- [Pixel chart](pixel-chart.md) (PixelChart): Stacked columns drawn as a grid of small square pixels, with a crosshair, a tooltip per group and a total.
- [Contribution chart](contribution-chart.md) (ContributionChart): A year of daily counts as a calendar grid that turns into 3D towers, with totals, the busiest day and streaks.
- [Link graph](link-graph.md) (LinkGraph): A network of pages or sites around a few hubs, with zoom, a 3D orbit view, search, type filters and a selection card.
- [Pie chart](pie-chart.md) (PieChart): A filled pie with rounded slices in shades of one colour, labels inside the slices and a legend that pins one.
- [Hour heatmap](hour-heatmap.md) (HourHeatmap): Counts per hour of each day as a grid, by day, week, month or year, with a forecast for hours still to come and a table view.

### AI chat

Pieces of AI chat and generation screens: the prompt box, messages, streaming text, reasoning, citations, a context meter.

- [Generation progress](generation-progress.md) (AiSparkle, GenerationProgress): A status card for a long AI job: its place in the queue, the stages, live output, then the result.
- [Prompt input](prompt-input.md) (PromptInput, PromptInputModelPicker): The message box of an AI chat: it grows with the text, sends on Enter, takes files as chips, and turns Send into Stop while a reply streams.
- [Message](message.md) (Message): One chat message: a bubble for the person, flowing text for the assistant, with avatar, name, time, attachments, actions and an error state.
- [Message list](message-list.md) (MessageList): The scrolling conversation: it follows a streaming reply, lets go when you scroll up, offers Jump to latest with a count, and holds its place when older messages load.
- [Streaming response](streaming-response.md) (StreamingResponse): An AI reply that streams in behind a caret, reading paragraphs, lists and inline code safely while they are half written.
- [Reasoning](reasoning.md) (Reasoning): A fold for a model's reasoning: “Thinking…” with a shimmer while it works, then “Thought for 12 s” with the steps inside.
- [Citations](citations.md) (CitationsFavicon, CitationsMarker, CitationsStack, Citations): Numbered source markers for an AI answer that preview their source, with the list of sources underneath.
- [Context meter](context-meter.md) (ContextMeter): Shows how full an AI chat's context window is, what fills it, and warns with an offer to compact near the limit.
- [Voice orb](voice-orb.md) (VoiceOrb): An animated orb for voice mode that shows whether the assistant is idle, listening, thinking or speaking.
- [Message status](message-status.md) (MessageStatus, MESSAGE_STATUS_LABELS): The ticks under a chat message that go from sending to sent, delivered and read, with an optional word.
- [Image generation](image-generation.md) (ImageGeneration): A placeholder for an image a model is making, with a moving dot field, a status line and the prompt.
- [Voice note](voice-note.md) (VoiceNote, voiceNoteLabels): A mic button that springs open into a recording bar with a timer, a live waveform, discard and send, and folds back into the mic when you finish.

### AI agents

Pieces of AI agent screens: approvals, tool calls, file diffs, run activity, to-do lists.

- [Approval request](approval-request.md) (ApprovalRequest): Asks a person to allow or deny an action an AI agent wants to take, with its risk and the details.
- [Tool call](tool-call.md) (ToolCall): One call an AI agent makes to a tool, with its status and timing, and its arguments and result folded underneath.
- [File diff](file-diff.md) (FileDiff, fileDiffLines): An agent's change to one file as a unified diff, with line numbers, folded unchanged lines and accept or reject.
- [Agent activity](agent-activity.md) (AgentActivity): What an AI agent is doing, step by step and as it happens, that folds into a one-line summary when the run ends.
- [Todo list](todo-list.md) (TodoList): An agent's plan as a checklist whose tasks move from to do to in progress to done, with a running count.
- [AI sidebar](ai-sidebar.md) (AiSidebar, aiSidebarLabels): A tree of an agent's projects, folders, files and bookmarks that you can drag into place, move with the keyboard, rename in place and act on from a row menu.

### Marketing

Landing page sections and parts: announcement pills, CTAs, signups, stats, testimonials, changelogs.

- [Announcement pill](announcement-pill.md) (AnnouncementPill, announcementPillLabels): A small tagged line above a hero that links to the news; change its text and the new line rolls in as the pill resizes.
- [Changelog entry](changelog-entry.md) (ChangelogEntry, changelogEntryLabels): One release with its version, date, tagged changes and longer notes behind Read more.
- [CTA banner](cta-banner.md) (CtaBanner): The closing call to action of a page, on a card with a soft light travelling around its edge, aligned to the start or centred.
- [Feature tabs](feature-tabs.md) (FeatureTabs): A list of features beside a large preview that moves on by itself until someone picks a tab.
- [Copy prompt box](copy-prompt-box.md) (CopyPromptBox, copyPromptBoxLabels): A ready-made prompt for AI assistants with a one-click copy and a short Copied state.
- [Newsletter signup](newsletter-signup.md) (NewsletterSignup, newsletterSignupLabels): An email signup that posts like a real form, checks the address, shows server errors and settles into Check your inbox, optionally under a stack of past issues.
- [Stats band](stats-band.md) (StatsBand): Big numbers that count up once in view, as a wide band beside a heading or a compact strip, each with an optional change line and small chart.
- [Sticky signup](sticky-signup.md) (StickySignup, stickySignupLabels): A floating email signup that slides up once the hero has scrolled away, tucks back near the footer, and posts like a form.
- [Testimonial wall](testimonial-wall.md) (TestimonialWall, testimonialWallLabels): Columns of short quotes from real customers drifting at their own pace, held while pointed at, with a pause button.
- [Waitlist form](waitlist-form.md) (WaitlistForm, waitlistFormLabels): A waitlist signup that posts like a form and then shows the place in line, with an optional share link to copy.
- [Announcement bar](announcement-bar.md) (AnnouncementBar, announcementBarClearDismissal, announcementBarLabels): A slim band across the top of a page that rotates short announcements, with a call to action, an optional countdown and a dismissal it can remember.
- [Countdown](countdown.md) (Countdown, countdownToEpoch, countdownParts, countdownSpoken, countdownLabels): A countdown to a date with rolling digits, in large type, as a compact pill, or inline in a sentence, that says when it reaches zero.

### Effects

Moments of motion: confetti, reveal effects.

- [Confetti](confetti.md) (Confetti, useConfetti, fireConfetti, clearConfetti, CONFETTI_COLORS): A burst from a button or two cannons from the corners, kept inside its box; a quiet sparkle under reduced motion.
- [Content resolve](content-resolve.md) (ContentResolve): Shows content as skeleton bars in their real places while it is made, then wipes each piece in under a soft light.
- [Icon morph](icon-morph.md) (IconMorph): Icons that morph between two states, such as menu to close or play to pause, instead of swapping.
- [Magnetic](magnetic.md) (Magnetic): A wrapper that draws a button a little toward the pointer and springs it back when the pointer leaves.
- [Click burst](click-burst.md) (ClickBurst): Wraps any control and throws a small burst of stars and dots from where it was clicked.
- [Text reveal](text-reveal.md) (TextReveal): A headline or sentence that rises into place word by word or letter by letter, sharpening out of a soft blur as it appears.
- [Scroll reveal](scroll-reveal.md) (ScrollReveal, ScrollRevealTitle): Fades and lifts content into place as it scrolls into view, with section titles that blur in, rise, open their letter spacing or wipe in.
- [Text morph](text-morph.md) (TextMorph): A short word or label that morphs into the next one in place, keeping the letters they share and gliding to its new width.
- [Text shimmer](text-shimmer.md) (TextShimmer): A soft light sweeping across a status line such as Generating summary while work goes on, settling to solid text when it is done.
- [Text scramble](text-scramble.md) (TextScramble): Text that scrambles through random characters and resolves letter by letter when it changes, mounts or is pointed at.
- [Chromatic text](chromatic-text.md) (ChromaticText): A headline whose last word is revealed by a moving edge of colour, cycling through several words in the same place.
- [Slot text](slot-text.md) (SlotText): Text and numbers that spin into a new value on slot-machine reels, or roll over letter by letter, landing left to right.
- [Wave reveal](wave-reveal.md) (WaveReveal): Two screens in one box, such as a checkout and its confirmation, where a coloured wave from the pressed button carries in the second.
- [Parallax](parallax.md) (Parallax): Content that drifts at its own pace as the page scrolls, for depth in a hero or between sections.
- [Scroll progress](scroll-progress.md) (ScrollProgress): How far the reader is through the page or an article, as a thin accent bar along the top or a small ring.
- [Tilt card](tilt-card.md) (TiltCard): A card that leans toward the pointer in 3D with a soft glare, staying flat for touch and reduced motion.
- [Marquee](marquee.md) (Marquee): An endless scrolling strip of logos or items that pauses on hover, on focus or with its pause button.
- [Hover highlight](hover-highlight.md) (HoverHighlight): A soft pill that glides between the items of a list or nav to follow the pointer and keyboard focus.
- [Shader background](shader-background.md) (ShaderBackground): A quiet animated WebGL background of drifting colour, ribbons or dots, coloured from the theme for hero sections.
- [Card dealer](card-dealer.md) (CardDealer): A card table with a face-down deck, a fanned hand and a pile, where cards arc between zones as you deal and play them.

### Blocks

Whole page sections built from components: an app shell and sidebar, dashboard panels, sign in and sign up, settings, a planner, a records table, a chat panel, plus the parts to build more.

- [App shell](app-shell.md) (AppShell): Sidebar with search, sections of links and the signed-in person; a breadcrumb header with actions; a content area that scrolls.
- [Approval with run history](approval-with-history.md) (ApprovalWithHistory): An agent's request for permission next to the steps its run took. The decision is written into the history.
- [Sales KPI row](sales-kpi-row.md) (SalesKpiRow): Four headline numbers, each with a trend line and its change against the last period. Four, two or one across by the row's width.
- [Customer summary](customer-summary.md) (CustomerSummary): Customers, repeat rate and average order over the top customers ranked by spend.
- [Sales today](sales-today.md) (SalesToday): Today's running total and change so far, over hourly sales drawn inside yesterday's.
- [Profit and loss](profit-and-loss.md) (ProfitAndLoss): Net sales, costs, profit and margin with trends, over month-by-month net sales against costs.
- [Prompt cache](prompt-cache.md) (PromptCache): This month's net savings from prompt caching, the requests and input tokens it served, and the reads and writes behind it.
- [Error budget](error-budget.md) (ErrorBudget): A 30-day SLO's budget: what's left, what went before today and today, and the burn rate over a few windows.
- [Build health](build-health.md) (BuildHealth): How often CI goes green on the first try, as a week of daily columns against a target, with re-runs and median run time.
- [Data tests](data-tests.md) (DataTests): Last night's data tests: how many failed of how many ran, and each failing test with its model and failed rows.
- [Block parts](parts.md) (Panel, Delta, Sparkline): The pieces every block is built from, for making your own: Panel (a titled card), Delta (a signed change) and Sparkline (a small trend line).
- [Chat panel](chat-panel.md) (ChatPanel): A complete AI chat: a header with the model and New chat, suggested prompts when empty, the streaming conversation and the message box, as a sidebar or a full pane.
- [Sign in](sign-in.md) (SignIn): A sign-in page with email and password, Remember me, Forgot password, provider buttons and an art panel beside the form.
- [Sign up](sign-up.md) (SignUp): A three-step sign-up: the account, the workspace and its URL, then a plan and teammate invites, with a progress rail and a summary.
- [Appearance settings](appearance-settings.md) (AppearanceSettings): A settings section for logo, brand colour, theme and density, with layout toggles and Save and Reset that follow unsaved changes.
- [Workspace sidebar](workspace-sidebar.md) (WorkspaceSidebar): An app sidebar with a workspace switcher, a search that filters every item (press /), folding groups and badges, that collapses to an icon rail.
- [Planner calendar](planner-calendar.md) (PlannerCalendar): An event calendar with day, week and month views, a now-line, a next-up card, event cards and a to-do sidebar.
- [Records table](records-table.md) (RecordsTable, recordsTableMatches, recordsTableCsv): A database-style table section with saved views as tabs, search, column filters, header sort, bulk actions on selected rows and CSV export.
- [Resource sidebar](resource-sidebar.md) (ResourceSidebar): An icon rail of spaces beside a resizable panel of pages, a More menu and collections, which hides with [ and floats over the page on a narrow screen.
- [Task table](task-table.md) (TaskTable): A project tracker section with search (⌘K), filters, sort and Overview, List and Table views of tasks grouped by label, assignee, status, parent or priority, each group paged.
- [Revenue card](revenue-card.md) (RevenueCard): A period's revenue total and change over a daily line drawn against the period before, with a 7, 14 or 28 day switch.
- [Trends card](trends-card.md) (TrendsCard): Several metrics' percentage changes on one band around zero, with each value read out above at the crosshair.
- [Balance card](balance-card.md) (BalanceCard): A balance split into accounts, month by month as stacked bars or a table, with the latest month's figures on top.
- [Company record](company-record.md) (CompanyRecord): A CRM company page: the company with how close you are, tabs over a filterable activity timeline with meeting guests, the team, and its facts, deal and lists.
- [Contact record](contact-record.md) (ContactRecord): A CRM contact page: the person with quick actions, contact, about and company panels you can rearrange, and a tabbed history of activity, tasks, calls, deals and email.
- [Designer profile](designer-profile.md) (DesignerProfile): A creative’s public profile: cover and avatar with follow, hire and message, an about card that expands, details with skills that filter the case studies, and a case-study carousel.
- [Week dashboard](week-dashboard.md) (WeekDashboard): A personal work page with sprint hours, delivery against a goal, the latest activity and tabs for issues on you, opened by you and watched.
- [Dispatch board](dispatch-board.md) (DispatchBoard): A day timeline of visits by person or by client, with travel links, a coverage row, a week summary, a visit card and a new visit form that avoids clashes.
- [Appointment calendar](appointment-calendar.md) (AppointmentCalendar): A booking calendar with day, week, month and staff views, stat cards, a details card, a booking form that warns about clashes and a waitlist that books the next free slot.
- [Social overview](social-overview.md) (SocialOverview): A social media page with a card per channel, revenue over time, the audience breakdown, a week of scheduled posts and each post's insights.
- [Social dashboard](social-dashboard.md) (SocialDashboard): A social channels dashboard: today's tally on a goal gauge, audience growth with engagement lines, the busiest hours, and the audience by age and country.
- [Workforce showcase](workforce-showcase.md) (WorkforceShowcase): A landing section that introduces AI agents with a featured agent card between a faded neighbour and an empty slot, over a heading and a call to action.
- [Workforce command](workforce-command.md) (WorkforceCommand): A landing section with a command palette in the page that searches AI agents and tasks, runs one with Enter and reports the hand-off.
- [Site header](site-header.md) (SiteHeader): A website header that sticks and turns solid on scroll, with mega menu panels and a menu sheet on narrow screens.
- [Site footer](site-footer.md) (SiteFooter): A website footer with link columns, a newsletter signup, legal and social links and a system status.
- [Hero section](hero-section.md) (HeroSectionWindow, HeroSection): A landing page hero with a headline, actions, an install line and a product shot that settles from a tilt.
- [Page header](page-header.md) (PageHeader): The top of an app page with breadcrumbs, title, status, actions and tabs that condenses as the body scrolls.
- [CTA section](cta-section.md) (CtaSectionSteps, CtaSection): A call to action as a centered closing card, a split layout beside a setup visual, or a dismissible banner.
- [Contact section](contact-section.md) (ContactSection): A contact form that turns into a confirmation, ways to reach support, or office cards with live local time.
- [FAQ section](faq-section.md) (FaqSection): A frequently asked questions section as an accordion, a list split into topics, or a searchable list that highlights matches.
- [Comparison table](comparison-table.md) (ComparisonTable): A table that compares your product with alternatives feature by feature, with a sticky header, grouped rows and a switch to show only the differences.
- [Plan comparison](plan-comparison.md) (PlanComparison): Two or three plans side by side with a billing switch whose prices roll, a feature list that can hide shared rows, and a button to choose a plan.
- [Blog grid](blog-grid.md) (BlogGrid): A blog index with a featured post, category filters with counts and a paged grid of cards, where a card opens into a reader in place.
- [Changelog feed](changelog-feed.md) (ChangelogFeed): A scrolling list of product updates grouped by month, with kind filters, a month bar that follows the scroll, expandable entries and a subscribe field.
- [Sign in steps](sign-in-steps.md) (SignInSteps): A passwordless sign-in card that asks for an email, then a one-time code, then welcomes the person back, with passkey and SSO shortcuts.
- [Passkey login](passkey-login.md) (PasskeyLogin): A centred login page that leads with a passkey, falls back to an emailed code or SSO, and switches between sign in and sign up.
- [Sign up card](sign-up-card.md) (SignUpCard): A one-card registration form with name, email and password checks, a terms box and a welcome state once the account exists.
- [Painted login](painted-login.md) (PaintedLogin): An editorial login card over a generated painting, with a large serif headline, two quiet fields and an arrow that appears once both are filled.
- [Empty scenes](empty-scenes.md) (EmptyScenes): One animated drawing for four empty states, no results, offline, caught up and not found, whose shapes morph as the scene or its action changes.
- [Not found](not-found.md) (NotFound): A 404 page with the code drawn five ways, scrambling, magnetic, spotlight, a fanned deck or a terminal, plus a title and ways back.
- [Analytics dashboard](analytics-dashboard.md) (AnalyticsDashboard): A full analytics page with a collapsible sidebar, headline metric cards, a traffic chart with a time range control and a sortable campaigns table that searches by name, channel, owner and status.

## Sources

- UI Stacks free components (https://github.com/nazmijavier/uistacks), MIT, © 2026 UI Stacks (Meya Lab), commit 71248f2: the first component set, from buttons and fields to marketing parts and effects (ported by scripts/port-uistacks.mjs).
- Arc free components and blocks (https://github.com/kuratlielia/uiarc), MIT, © 2026 Elia Kuratli, commit 8302b52: dialogs, drawers, sheets, menus and the command palette; calendars and pickers; tables, filters and the JSON viewer; editors, file drops and other inputs; sliders and toggles; toasts; most charts; text effects; comments, reactions and notifications; steppers, countdowns and onboarding; marketing, content and sign-in blocks. Restyled onto Porcelain tokens.
- beUI free components (https://github.com/starc007/ui-components), MIT, © 2026 Saurabh Chauhan, commit 76c1804: the AI chat and agent components; buttons and micro-interactions; media, gesture and container components; text effects, sidebars, the data grid and social pieces; parts of the menus, selects, command palette, colour picker and several charts. Restyled onto Porcelain tokens.
- Panelo UI free blocks (https://github.com/raycanvas-ai/paneloui), MIT, © 2026 Raycanvas, commit e619cf0: blocks rebuilt from Porcelain components (sign-in and sign-up, settings, sidebars, planner, tables, dashboards, work, CRM and profile pages) and a few chart components.
- Liquid Glass UI (https://github.com/bilalgursen/liquid-glass), MIT, © 2026 Bilal Abdullah Gürşen, commit ce60ac1: the WebGL2 glass engine (engine.ts, glass-layer.tsx, dom-snapshot.ts, vendored into liquid/) and the button and card optics: what Button, IconButton, Card and the Dropdown menu, Context menu, Popover and Dialog panels draw.
- Glisse (https://github.com/0kzh/glisse), MIT, © 2026 Kelvin Zhang: credited inside Liquid Glass UI's engine: the bezel bend and its rim light, which Kiln's cards use, and the card's tint, frost and saturation.
- Glass HQ liquid-glass 0.0.2 (https://github.com/Glass-HQ/liquid-glass), MIT, © 2026 Glass HQ: credited inside Liquid Glass UI's engine: the light under the pointer and the pull after a drag.
- Liquid Glass Studio (https://github.com/iyinchao/liquid-glass-studio), MIT, © 2024 Charles Yin: credited inside Liquid Glass UI's engine: the fusion of nearby glass shapes.
- The Liquid Glass tokens, its CSS material layer and the skin that puts the WebGL glass on Kiln's components (core/skin.tsx, liquid/surfaces.tsx) are original Kiln work. The WebGL glass itself is Liquid Glass UI's engine, vendored under MIT with its notice (see sources and THIRD_PARTY_NOTICES.md); Kiln's cards use its bezel mode (Glisse's), not its radial mode. Its other components and blocks are Porcelain's implementations, re-exported, so they keep Porcelain's sources and attribution headers: App shell, the dashboard blocks, Chat panel, the block parts and Alert dialog are original Kiln work, built from this theme's components.
