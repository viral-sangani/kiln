# Kiln design system

Kiln is an open source React component kit, organised in themes. Part 1 records how UI Stacks' free components are built; that study shaped Kiln and its first theme, Porcelain. Part 2 is the set of rules every Kiln theme follows, with Kiln's own tokens and names. Where the two differ, Part 2 wins.

## Part 1 · What UI Stacks does

Studied at commit `71248f2` (72 free components, MIT). Counts come from that checkout.

**Structure and build.** Each component is one standalone `.tsx` file in a category folder (`actions/`, `text-entry/`, `choice/`, `navigation/`, `overlays/`, `feedback/`, `data-display/`, `charts/`, `ai-chat/`, `ai-agents/`, `marketing/`, `effects/`). There is no package and no build. You copy a file, or add it with the shadcn CLI from their registry, and your app compiles it. CI only typechecks. Every file starts with `"use client"`. The stack is React 19.2+ (with `ref` as a prop, so no `forwardRef`), Tailwind CSS 4, Motion 14 (`motion/react`) and lucide-react icons (stroke 1.5, 16 or 20 px).

**Styling.** Everything is Tailwind utilities, and there is no `cn`/`clsx`/`tailwind-merge`. Classes are joined with template literals, and the consumer's `className` comes last. Variants are string unions with a `Record<Variant, string>` lookup map per axis. One `styles/tokens.css` holds raw CSS variables (`--bg`, `--fg`, `--surface`, `--select`…). `@theme inline` maps only the colours to utilities (`bg-surface`, `text-fg-muted`). Radii, font sizes and shadows are arbitrary values, such as `rounded-[20px]`, `text-[13px]` and `shadow-[var(--shadow-card)]`. Hover and press tint a `::before` overlay, so a fill keeps its own colour. Responsive parts use container queries (`@container`, `@md:`, `@[400px]:`), not viewport breakpoints.

**Tokens.**
- *Colour*: hex values. The neutrals are page, canvas, surface, raised, subtle, muted, track and border. Status comes in trios (`success`, `success-soft`, `success-text`). One accent, `select`, is used only for selection, focus and the first chart series. Chart series and gradients are separate variables.
- *Spacing*: Tailwind's 4 px scale, with no custom tokens.
- *Radius*: by role. Cards 20 px, menus 16, controls are pills or 8 to 14.
- *Type*: 11 to 36 px as arbitrary sizes, with `text-xs/sm/base` mixed in. Text is never under 12 px except micro labels. Numbers use `tabular-nums`.
- *Motion*: springs written inline (`stiffness 420 / damping 34` almost everywhere, `520/34` for snappy, `600/18` for a wobble), and tweens of 120 to 250 ms.

**Theming and dark mode.** `@custom-variant dark (&:where(.dark, .dark *))`: Dark applies under any `.dark` ancestor. The `.dark` block overrides the same variables and sets `color-scheme: dark`. The site's "looks" and accent colours are theme CSS that rewrites those variables. Component code never branches on the theme except for a few `dark:` utilities.

**Accessibility.**
- Focus is `focus-visible:ring-2` in the accent with a 2 px offset in the page colour.
- Disabled is `opacity .45` and `pointer-events-none`.
- `useId` wires labels and descriptions (45 files).
- ARIA patterns are used properly: combobox/listbox, tabs, radiogroup, slider, tree, menu, dialog-like popovers, and `role="status"` / `aria-live` for async results (24 files).
- Every animated component checks reduced motion through a local `useReduce()` hook, copied into 65 files, and falls back to fades or instant changes.
- Keyboard support follows the WAI-ARIA practices: arrows, Home/End, Escape, and Delete in lists.

**API consistency.**
- Props extend the native element's props, minus handlers that clash with Motion.
- Shared axes keep the same names everywhere: `variant`, `size` (xs/sm/md/lg/xl = 28/32/36/40/48 px), `shape`, `tone`.
- Every stateful component offers `value` / `defaultValue` / `onValueChange` (or `checked` / `open` / `status` pairs).
- Controls without visible text require `aria-label`.
- Every prop has a JSDoc line with an example.
- State shows up as `data-*` attributes.
- Copy is in sentence case.

## Part 2 · Kiln's rules

### Themes

A theme is one visual language: its token values, its components and blocks, and its `theme.json` (summary, what it is best for, look, dials, styling guidance and sources). Themes live in `packages/kiln/src/themes/<theme>/`. A project imports one theme's `styles.css` and its components from `@kilnui/react/<theme>`. All themes share:

- the categories (`apps/playground/src/demos/types.ts`), so things are filed in the same place;
- the token vocabulary below, so the same utilities work in every theme;
- component names and core props where two themes have the same thing. Switching a project's theme should then mostly mean changing the import path.

Themes are named after materials that go through a kiln. Porcelain is the first.

### Tokens

Kiln has one token vocabulary, shared by every theme. `packages/kiln/src/core/theme.css` maps each `--kiln-*` variable to a Tailwind utility without the prefix: `--kiln-panel` becomes `bg-panel`, `--kiln-radius-control` becomes `rounded-control`, `--kiln-shadow-resting` becomes `shadow-resting`. The comment on each line gives the token's role, and the catalog turns those comments into the reference agents read (`kiln tokens`). Each theme sets the values in its own `tokens.css`. Porcelain's are OKLCH, so lightness and chroma stay even across hues.

| Role | Kiln token | UI Stacks name |
| --- | --- | --- |
| Page, app backdrop | `page`, `backdrop` | `bg`, `canvas` |
| Card, floating layer | `panel`, `float` | `surface`, `raised` |
| Card lying on other cards, opaque in every theme | `sheet` | `surface` |
| Recessed fill, hover fill | `inset`, `tint` | `subtle`, `muted` |
| Tracks (sliders, bars) | `rail`, `rail-strong` | `track`, `track-strong` |
| Text: primary, secondary, tertiary | `ink`, `ink-muted`, `ink-faint` | `fg`, `fg-muted`, `fg-subtle` |
| Lines | `line`, `line-soft`, `line-faint` | `border`, `border-soft`, `edge` |
| Accent | `signal`, `signal-wash`, `signal-ink` | `select`, `select-soft`, `select-text` |
| Status | `positive` / `caution` / `critical`, each with `-wash` and `-ink` | `success` / `warning` / `danger`, with `-soft` and `-text` |
| Inverse | `contrast`, `on-contrast` | `inverse`, `inverse-fg` |
| Hero band | `spotlight`, `on-spotlight` | `feature`, `on-feature` |
| AI | `ai`, `ai-wash`, `ai-ink` | (hard-coded violet hexes) |
| Charts | `viz-1` … `viz-5` | `series-1`, `series-3`, `series-4`, … |
| Code | `code-keyword`, `code-string` | (hard-coded) |
| Elevation | `shadow-resting`, `shadow-floating`, `shadow-control`, `shadow-hairline`, `shadow-button`, `shadow-button-primary` | `shadow-card`, `shadow-overlay`, … |

**Colour rules.**
- Stay calm and monochrome. `signal` is the only accent: use it for selection, focus rings, the current item and the first data series, never for decoration.
- Chart series take `viz-1` … `viz-5` in that order: the signal colour, then four muted hues kept clear of the status colours. They colour data only, and a series keeps its colour when others are hidden.
- Text on a tint uses that hue's `-ink` token: `text-positive-ink` on `bg-positive-wash`.
- Text never sits on `signal`, which is only 3:1 in places and is for rings, outlines, marks and glyphs. A solid accent fill with text is `bg-signal-ink text-on-contrast`, as in Badge's solid accent (`pnpm check:contrast` checks that pair).
- Status colours mean status only. Never use them to brand a section.
- AI wears plain ink. `ai`, `ai-wash` and `ai-ink` mark generated content and model activity with the text colour and a neutral wash: no violet, no glow, no gradient. They stay tokens of their own, so a project can give them a hue.
- `--kiln-signal-hue` (default 232) re-hues the accent family in both modes. After you change it, run `pnpm check:contrast --hue <deg>`; it also fails when the new hue sits too close to another chart series.

**Radius.** Every radius is `calc(N px × var(--kiln-roundness))`. The sizes below are Porcelain's. Setting roundness to 0 squares the whole kit, and 1.8 rounds it.

| Token | px | Use |
| --- | --- | --- |
| `micro`, `mini` | 2, 4 | ticks, chart bars, swatches |
| `key`, `chip` | 6, 8 | keycaps, chips |
| `control-xs`, `control-sm`, `control`, `control-lg` | 8, 10, 12, 14 | controls at 28, 32, 36–40 and 48 px |
| `menu`, `nested` | 14, 16 | menus and popovers, cards inside cards |
| `panel`, `panel-lg` | 18, 22 | cards and panels, large sheets |

**Type.** These are sizes only (rem). Components set their own `leading-*`.

| Token | px | Token | px |
| --- | --- | --- | --- |
| `text-micro` | 11 | `text-title-sm` | 18 |
| `text-caption` | 12 | `text-title` | 20 |
| `text-label` | 13 | `text-heading` | 24 |
| `text-body` | 14 | `text-display-sm` | 28 |
| `text-body-lg` | 15 | `text-display` | 32 |
| `text-lead` | 16 | `text-display-lg` | 36 |

Spacing stays on Tailwind's 4 px scale. Numbers that change or line up use `tabular-nums`.

**Motion** (`@kilnui/react`, shared by every theme): `springs.glide` (420/34, the default), `springs.snap` (520/34, small things that pop), `springs.wobble` (600/18, playful, use sparingly). `durations` run instant 100, fast 150, base 200 and slow 300 ms. `easings.out` is `[0.22, 1, 0.36, 1]`. Every animated component calls the shared `useReduceMotion()` hook. It honours the OS setting and `<MotionConfig reducedMotion="always">`, and it falls back to opacity or instant changes.

### Dark mode and theming

Add `.dark` to any ancestor (Kiln's `dark:` variant is `&:where(.dark, .dark *)`). Tokens swap and `color-scheme` follows. Apply the theme before first paint (see `apps/playground/index.html`). To retheme, override `--kiln-*` variables after importing the theme's `@kilnui/react/<theme>/styles.css`, or turn its dials. Porcelain has two: `--kiln-signal-hue` and `--kiln-roundness`.

### Component API

1. **One module per component**, with `"use client"` as its first statement. Shared code lives in `src/core`, never copied between files.
2. **Props extend the native element** (`Omit<ComponentProps<"button">, …>`), and the consumer's `className` comes last.
3. **Shared axes**: `variant`, `size` (`xs` to `xl` = 28 to 48 px), `shape` (`pill` | `rounded`, or `circle` | `square`), `tone` (`neutral` | `accent` | `success` | `warning` | `danger`). Each one is a string union with a lookup map.
4. **State comes in pairs**: `value` / `defaultValue` / `onValueChange`, and likewise `checked`, `open`, `status`. A component works both controlled and uncontrolled.
5. **Deltas are percent numbers**: `12.4` means +12.4%. Points carry a unit (`deltaLabel: "0.4 pts"`). `goodDirection` says which way is good news.
6. **Blocks** take all of their data as props and own only UI state. Each block has `title`, `action`, `headingLevel` (2 to 4) and `className`, and lays itself out with container queries, so it fits any column.
7. **JSDoc on every prop**, with a realistic example. Copy is in sentence case.
8. **Words.** Text the caller is meant to write is a prop of its own: `title`, `placeholder`, `confirmLabel`. The words a component writes itself, many of them only for screen readers, sit in one `labels` prop with English defaults, so they can all be translated; one with a value in it is a template (`"{count} selected"`) or a function. Numbers and dates follow `locale`, which defaults to `en-US` rather than the machine's own, so a page built ahead of time matches the reader's.
9. **Both directions.** Layers take `side` and `align`. Spacing and position use logical utilities (`ms-2`, `pe-3`, `start-0`), and arrow keys follow the writing direction (`logicalKey` in `src/core/controls.ts`). Some things read left to right on every page and take `dir="ltr"`: numbers drawn digit by digit, code, key hints, playback and plots (`[direction:ltr]` on an `<svg>`). Text split into pieces takes `dir="auto"` around the pieces, and `splitLetters` keeps joined scripts whole. Symmetrical parts that travel, such as a thumb, mirror with `rtl:-scale-x-100`.
10. **`ref` is always the root element.** Imperative calls (`play()`, `clear()`) go through `actionsRef`, typed `<Component>Actions`.
11. **Layers.**
   - Modal layers (dialogs, drawers, sheets, command palettes) use the native `<dialog>` opened with `showModal()`: the browser makes the page behind inert, closes on Escape and hands focus back. The `<dialog>` element itself is a full-viewport box that neither clips nor transforms; the panel inside it is what animates.
   - Anchored layers (menus, hover cards, select lists, picker panels, suggestion lists) use `@floating-ui/react` to place themselves, close and move focus: `useFloating` with `autoUpdate`, `offset`, `flip` and `shift`; `useDismiss`, `useRole`, `useListNavigation` and `useTypeahead`; `FloatingFocusManager` and `FloatingPortal`. Popover and Combobox came before it and place themselves. `FloatingFocusManager` keeps Tab order with empty focus guards; in Safari, Floating UI gives them `role="button"` without a name on purpose, so VoiceOver moves through them. Tests leave them out of axe (`apps/playground/test/axe.ts`).
   - A layer that renders outside its trigger's DOM mounts where `useLayerHost` (`src/core/layer.ts`) says: inside the open dialog that holds the trigger, so it stays clickable and above it, or else in `document.body`. When the trigger sits in a nested `.dark` scope, the layer gets `dark` too.
   - A `LayerContainer` (from `@kilnui/react`, `src/core/layer-container.tsx`) keeps the layers opened inside it in its box: a preview, a phone mock-up, an embedded panel. `layerHost` mounts a layer in the nearest of an open dialog and a container. Inside one, a modal layer opens with `show()`: its scrim covers the container, only the rest of the container turns inert, and the page keeps scrolling. A layer there takes focus only if focus was inside the container as it opened (`useLayerFocus`), and Escape and presses outside count only inside it: Floating UI layers use `useLayerDismiss` instead of `useDismiss`, and hand-built ones check `inLayerScope`. Size modal panels in `cqh`, not `dvh`: their `<dialog>` is a size container as big as the viewport, or the container.
   - Layers inside layers: each Floating UI layer passes `nodeId: useFloatingNodeId()` to `useFloating`, and modal layers and Popover register with `useLayerNode` (`src/core/layer-tree.tsx`), so a layer that holds others knows when one is open inside it and leaves Escape to it. Popover also follows the React tree for presses, focus and keys: React delivers the events of a layer rendered inside its panel through its wrapper, wherever that layer's portal sits. DropdownMenu keeps a tree of its own, because Floating UI treats a menu with a parent node as a submenu.
   - Escape closes the innermost thing only. Whatever uses the key (a layer that closes, a chart that clears its highlight, a field that drops its draft) cancels it with `preventDefault`, and leaves it alone when it had nothing to do. A modal reads Escape after everything inside it and ignores a cancelled key; an uncancelled Escape is also the browser's close request for an open `<dialog>`. Floating UI's `useDismiss` stops the key without cancelling it, so Floating UI layers call `claimEscape(event, reason)` from `onOpenChange`. A non-modal layer that reads Escape on the window, like the App shell's drawer, runs after the modal's older listener, so while it is open it carries `ESCAPE_LAYER` (from `src/core/layer.ts`) and the modal around it leaves the key to it. `apps/playground/test/layers-in-modals.test.tsx` checks this for every layer, the charts and the App shell's drawer.

### Accessibility

- Meet WCAG 2.2 AA. Text is at least 4.5:1 and UI parts and focus rings at least 3:1, in both modes. `scripts/check-contrast.mjs` proves the tokens, Badge tones, Avatar initials and the destructive button.
- Focus is always visible: `focus-visible:ring-2 ring-signal`, offset in the surface colour.
- Use native elements first, then the WAI-ARIA pattern (combobox, listbox, tabs, radiogroup, slider, tree, dialog). Never nest interactive controls; Search input's Recent rows were fixed for this. A listbox holds only options and groups, so an empty message sits next to it, not inside it (Combobox was fixed for this).
- A disabled field dims its control and label, not its description or hint: that is where the reason stands, and people need to read it.
- Every control has a name. Icon-only controls require `aria-label`. Charts carry `role="img"` with a summary, plus a hidden table or list when the values matter.
- Async results announce through `role="status"` / `aria-live="polite"`.
- Respect reduced motion everywhere. With it on, exits are instant as well as entrances, so a control never outlives the panel its `aria-controls` points at (Generation progress was fixed for this). Text is never under 12 px except micro labels. Touch targets are at least 28 px.

### What keeps it honest

| Check | Command |
| --- | --- |
| Types (TypeScript 7, strict) | `pnpm typecheck` |
| Contrast of every token pair, Badge tones and Avatar initials, Light and Dark | `pnpm check:contrast` (add `--hue <deg>` for other hues) |
| Every `--kiln-*` a source file reads, including names built at runtime, exists in every theme | `packages/kiln/test/tokens.test.ts` |
| Every word a component writes itself can be replaced: none sits in the markup | `packages/kiln/test/words.test.ts` |
| The agent catalog (llms.txt, the per-item pages, catalog.json) matches the source, and every example typechecks | `pnpm catalog:check` |
| The `kiln` CLI finds components by the words people use, and resolves slugs, names and exports | `packages/kiln/test/cli.test.ts` |
| Every demo mounts in Light and Dark, with and without motion, error-free, and passes axe (WCAG 2.2 A/AA) | `apps/playground/test/demos.test.tsx` |
| Opened states, keyboard paths and transitions (lists, drawers, pickers, menus, a run leaving Done) behave and pass axe | `apps/playground/test/open-states.test.tsx` and one file per family (`controls`, `date-time`, `ai-chat`, ...), all through `test/axe.ts` |
| The playground's pages work and pass axe: the overview with its live covers, a component page with its props, and the page with every demo at once (duplicate ids, landmarks); the address, search and filter lead to them; the theme toggle and token dials reach `<html>` | `apps/playground/test/app.test.tsx` |
| Built CSS contains the package's utilities and defines every token it reads | `apps/playground/scripts/verify-css.mjs` (runs after each playground build) |
| `"use client"` survives into `dist/` for every client module | `packages/kiln/scripts/build.mjs` |
| How it looks: demo tiles and opened layers, Light and Dark, desktop and phone widths | `pnpm shoot` (`scripts/shoot.mjs`) against a running playground, then read the PNGs |
