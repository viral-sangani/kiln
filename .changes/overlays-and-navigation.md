## Added

- `LayerContainer` (from `@kiln/ui`): menus, popovers, tooltips, select lists, pickers, dialogs, drawers, sheets, the command palette and toasts opened inside it stay inside its box, for previews, phone mock-ups and embedded panels. A dialog there covers only the container, the page keeps scrolling and keeps focus, and Escape or a press on the page leaves its layers open.
- `useLayerDismiss` (from `@kiln/ui`): Floating UI's `useDismiss` for layers of your own that should respect a `LayerContainer`.

## Fixed

- Drawer and BottomSheet: a drag that asks to close springs back when the parent keeps `open` true, instead of leaving the panel gone over a page that stays blocked.
- Popover: a date picker, time picker, multi-select, select, menu or dialog opened inside it no longer closes it. Escape closes the innermost layer first.
- Drawer: the panel no longer sits about 44 px off its edge once focus moves into it.
