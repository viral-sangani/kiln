## Breaking

- MorphPopover is gone: use `<Popover entrance="reveal">`.
- MorphDialog is gone: use `<Dialog entrance="unfold">`, with `view`, `defaultView` and `onViewChange` for its views; `title` and `footer` take a function of the view. Its `placement="bottom"` has no replacement in Dialog: use BottomSheet.
- Popover and Tooltip: `placement` is now `side`, as on every other layer, and both take `align`. Tooltip's `TooltipPlacement` type is now `TooltipSide`.
- Drawer: `side="bottom"` is gone: use BottomSheet, which owns the bottom edge.
- Dialog, Drawer and BloomMenu: `closeLabel` is now `labels={{ close }}`. BottomSheet: `closeLabel`, `handleLabel` and `handleHint` are now `labels={{ close, handle, handleHint }}`.

## Added

- Popover: `side="left"` and `side="right"`, `align` that follows the writing direction, `entrance="reveal"`, a `labels` prop, and native props and a `ref`, which go on the panel.
- Tooltip: `align`, and native props and a `ref`, which go on the inline wrapper around the trigger.
- Dialog: views (`view`, `defaultView`, `onViewChange`, and `setView` in the render function), with the panel springing to each view's height and focus following; `entrance="unfold"`.
- `LayerContainer` (from `@kilnui/react`): menus, popovers, tooltips, select lists, pickers, dialogs, drawers, sheets, the command palette and toasts opened inside it stay inside its box, for previews, phone mock-ups and embedded panels. A dialog there covers only the container, the page keeps scrolling and keeps focus, and Escape or a press on the page leaves its layers open.
- `useLayerDismiss` (from `@kilnui/react`): Floating UI's `useDismiss` for layers of your own that should respect a `LayerContainer`.
- `labels` for the words a component writes itself, with English defaults: CommandPalette, Lightbox, Pagination, Stepper, Breadcrumbs, MorphingTabs, UserMenu (status and theme names too), BottomSheet (its announcements too), Dialog, Drawer and BloomMenu.
- Native props and a `ref`: Tabs on its root, DropdownMenu on its panel, AlertDialog on its dialog, Breadcrumbs on its nav, Pagination on its root.
- Right to left: arrow keys follow the writing direction in Tabs, Dock, ExpandableTabs, MorphingTabs (Alt+arrows to reorder too), TreeView, Pagination, UserMenu's switches and BloomMenu; DropdownMenu opens submenus to the left; chevrons, connectors, close buttons, padding and Tabs' scroll fade mirror.

## Fixed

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
