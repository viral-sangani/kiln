/*!
 * Kiln · Porcelain · Dropdown menu
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/dropdown-menu/dropdown-menu.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/motion/dropdown-menu.tsx @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: tokens and utilities instead of CSS modules, and Floating UI instead of Radix for placement, list
 * navigation, typeahead, dismissal and focus. Rows come from data, with beUI's kinds: descriptions, shortcuts (Kbd and
 * aria-keyshortcuts), a danger tone, labelled groups, separators, checkbox and radio rows, and submenus that open on
 * hover or →. Arc's gliding highlight follows the pointer and jumps for keys, which also show a focus ring. `anchor`
 * opens it at a point, which Context menu builds on. It mounts through useLayerHost, so it works in an open dialog.
 */
"use client";

import {
  cloneElement,
  createContext,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type HTMLAttributes,
  type KeyboardEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
} from "react";
import { AnimatePresence, motion, useIsPresent } from "motion/react";
import { ChevronRight } from "lucide-react";
import {
  FloatingFocusManager,
  FloatingList,
  FloatingNode,
  FloatingPortal,
  FloatingTree,
  autoUpdate,
  flip,
  offset,
  safePolygon,
  shift,
  size,
  useClick,
  useFloating,
  useFloatingNodeId,
  useFloatingParentNodeId,
  useFloatingTree,
  useHover,
  useInteractions,
  useListItem,
  useListNavigation,
  useMergeRefs,
  useRole,
  useTypeahead,
  type Placement,
  type UseFloatingReturn,
  type UseInteractionsReturn,
} from "@floating-ui/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, springs } from "../../../../core/motion.js";
import { claimEscape, useLayerHost, type LayerHost } from "../../../../core/layer.js";
import { useLayerDismiss } from "../../../../core/layer-dismiss.js";
import { useLayerFocus } from "../../../../core/layer-container.js";
import { useSkin } from "../../../../core/skin.js";
import { ariaKeyShortcuts, originOf, placementOf, towardAnchor } from "../../../../core/menus.js";
import { isRtl } from "../../../../core/controls.js";
import { useControllableState } from "../../../../core/state.js";
import { useMergedRefs } from "../../../../core/refs.js";
import { KbdCombo } from "../data-display/kbd.js";

export type DropdownMenuSide = "top" | "right" | "bottom" | "left";
export type DropdownMenuAlign = "start" | "center" | "end";
export type DropdownMenuTone = "neutral" | "danger";

interface DropdownMenuRowBase {
  /** Unique within the menu, e.g. "duplicate". It is what `onAction` gets, and it keys checkbox and radio state. */
  id: string;
  /** The row's text, e.g. "Duplicate". Typeahead matches it. */
  label: string;
  /** A muted second line, e.g. "Anyone with the link can view". */
  description?: string;
  /** A 16 px icon before the label, e.g. <Copy />. */
  icon?: ReactNode;
  /** Keys shown on the right, e.g. ["⌘", "D"]. Screen readers get them as aria-keyshortcuts; bind the keys yourself. */
  shortcut?: string[];
  /** Shown dimmed and skipped by arrow keys, typeahead and the pointer. */
  disabled?: boolean;
}

/** A row that does something, then closes the menu. */
export interface DropdownMenuAction extends DropdownMenuRowBase {
  type?: "item";
  /** "danger" turns the row red, for actions that delete or can't be undone. */
  tone?: DropdownMenuTone;
  /** Runs when the row is picked with a click, Enter or Space, e.g. () => duplicate(file). */
  onSelect?: () => void;
}

/** A row that turns something on or off. The menu stays open, so the check can be seen. */
export interface DropdownMenuCheckboxItem extends DropdownMenuRowBase {
  type: "checkbox";
  /** Controlled state, e.g. showGrid. */
  checked?: boolean;
  /** Starting state when uncontrolled. */
  defaultChecked?: boolean;
  /** Called with the new state, e.g. setShowGrid. */
  onCheckedChange?: (checked: boolean) => void;
}

/** One choice in a radio group. */
export interface DropdownMenuRadioOption {
  /** The value it sets, e.g. "newest". */
  value: string;
  /** The row's text, e.g. "Newest first". */
  label: string;
  /** A muted second line. */
  description?: string;
  /** A 16 px icon before the label. */
  icon?: ReactNode;
  /** Keys shown on the right, e.g. ["⌥", "1"]. */
  shortcut?: string[];
  /** Shown dimmed and skipped. */
  disabled?: boolean;
}

/** Rows of which exactly one is on, such as a sort order. The menu stays open after a pick. */
export interface DropdownMenuRadioGroup {
  type: "radio";
  /** Unique within the menu, e.g. "sort". */
  id: string;
  /** A heading above the rows that also names the group, e.g. "Sort by". */
  label?: string;
  /** The choices, in order. */
  options: DropdownMenuRadioOption[];
  /** Controlled value, e.g. sort. */
  value?: string;
  /** Starting value when uncontrolled, e.g. "newest". */
  defaultValue?: string;
  /** Called with the picked value, e.g. setSort. */
  onValueChange?: (value: string) => void;
}

/** A section of rows under an optional heading. */
export interface DropdownMenuGroup {
  type: "group";
  /** Unique within the menu, e.g. "share". */
  id: string;
  /** A small heading that also names the group, e.g. "Share". */
  label?: string;
  /** The rows in the section. */
  items: DropdownMenuEntry[];
}

/** A line between rows. */
export interface DropdownMenuSeparator {
  type: "separator";
  /** Only needed when two separators would otherwise share a key. */
  id?: string;
}

/** A row that opens a nested menu: hover it, click it, or press Enter, Space or →. ← or Escape goes back. */
export interface DropdownMenuSub extends Omit<DropdownMenuRowBase, "shortcut"> {
  type: "sub";
  /** The nested menu's rows. */
  items: DropdownMenuEntry[];
}

/** Anything a menu can hold. */
export type DropdownMenuEntry = DropdownMenuAction | DropdownMenuCheckboxItem | DropdownMenuRadioGroup | DropdownMenuGroup | DropdownMenuSeparator | DropdownMenuSub;

/** A point in the viewport to open at, instead of under a trigger. */
export interface DropdownMenuAnchor {
  /** Viewport x in px, e.g. event.clientX. */
  x: number;
  /** Viewport y in px, e.g. event.clientY. */
  y: number;
  /** A key opened it (Shift+F10, the Menu key): focus goes to the first row. A pointer leaves it on the menu. */
  keyboard?: boolean;
}

type NativeDiv = Omit<ComponentProps<"div">, "children" | "role" | "aria-label" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd">;

/** Other props, such as `style`, `id`, `data-*` and handlers, go on the menu panel while it is open. */
export interface DropdownMenuProps extends NativeDiv {
  /** The button that opens the menu, e.g. <Button variant="secondary">Options</Button>. It gets aria-haspopup,
   *  aria-expanded and data-state, opens on press, Enter, Space, ↓ (first row) or ↑ (last row), and gets focus back. */
  trigger?: ReactElement<HTMLAttributes<HTMLElement> & { ref?: Ref<HTMLElement> }>;
  /** Opens the menu at a point instead of under `trigger`, e.g. where a right-click landed. Pair it with `open`.
   *  Context menu is built on it. Name the menu with `aria-label`. */
  anchor?: DropdownMenuAnchor | null;
  /** The rows: actions, checkbox rows, radio groups, groups, separators and submenus. */
  items: DropdownMenuEntry[];
  /** Called with the id of the action row that was picked, after its own onSelect, e.g. (id) => run(id). */
  onAction?: (id: string) => void;
  /** Which side of the trigger it opens on. It flips when there is no room. */
  side?: DropdownMenuSide;
  /** Which edge of the trigger it lines up with. */
  align?: DropdownMenuAlign;
  /** Controlled open state. */
  open?: boolean;
  /** Starting open state when uncontrolled. */
  defaultOpen?: boolean;
  /** Called when it opens or closes, e.g. setOpen. */
  onOpenChange?: (open: boolean) => void;
  /** Arrow keys wrap from the last row to the first and back. */
  loop?: boolean;
  /** Menu width in px, e.g. 260. By default it fits its rows, from 208 px. */
  width?: number;
  /** The trigger stops opening the menu. Disable the trigger itself too. */
  disabled?: boolean;
  /** Names the menu, e.g. "File actions". By default the trigger names it. */
  "aria-label"?: string;
  /** The menu panel, while it is open. */
  ref?: Ref<HTMLDivElement>;
  /** Classes for the menu panel. */
  className?: string;
  /** The words it writes itself, to translate them, e.g. `{ menu: "Menü" }`. */
  labels?: Partial<DropdownMenuLabels>;
}

/** Every word Dropdown menu writes itself. */
export interface DropdownMenuLabels {
  /** Names a menu opened at an `anchor` with no `aria-label`: "Menu". */
  menu: string;
}

const DEFAULT_LABELS: DropdownMenuLabels = {
  menu: "Menu",
};

/* Shared state ------------------------------------------------------------------------------------------------ */

interface Store {
  reduce: boolean;
  host: LayerHost;
  /** The last input was a key: the highlight jumps and shows a focus ring. A pointer makes it glide. */
  keyboard: boolean;
  loop: boolean;
  /** The menu lays out right to left: submenus open to the left, and ← opens them. */
  rtl: boolean;
  isChecked: (item: DropdownMenuCheckboxItem) => boolean;
  toggle: (item: DropdownMenuCheckboxItem) => void;
  radioValue: (group: DropdownMenuRadioGroup) => string | undefined;
  pick: (group: DropdownMenuRadioGroup, value: string) => void;
  act: (item: DropdownMenuAction) => void;
}

interface Level {
  id: string;
  open: boolean;
  activeIndex: number | null;
  getItemProps: UseInteractionsReturn["getItemProps"];
  /** Reserve a column for checks and dots, and one for icons, so labels line up. */
  marks: boolean;
  icons: boolean;
}

const StoreContext = createContext<Store | null>(null);
const LevelContext = createContext<Level | null>(null);

function useStore() {
  const store = useContext(StoreContext);
  if (!store) throw new Error("A menu row must render inside DropdownMenu");
  return store;
}
function useLevel() {
  const level = useContext(LevelContext);
  if (!level) throw new Error("A menu row must render inside DropdownMenu");
  return level;
}

type RowInfo = { disabled?: boolean; icon?: ReactNode; mark: boolean };

/** The rows arrow keys walk in one level, in order: groups opened up, submenus closed. */
function rowsOf(entries: DropdownMenuEntry[]): RowInfo[] {
  return entries.flatMap((e): RowInfo[] => {
    if (e.type === "separator") return [];
    if (e.type === "group") return rowsOf(e.items);
    if (e.type === "radio") return e.options.map((o) => ({ disabled: o.disabled, icon: o.icon, mark: true }));
    return [{ disabled: e.disabled, icon: e.icon, mark: e.type === "checkbox" }];
  });
}

function levelLayout(entries: DropdownMenuEntry[]) {
  const rows = rowsOf(entries);
  return { marks: rows.some((r) => r.mark), icons: rows.some((r) => r.icon != null), first: rows.findIndex((r) => !r.disabled) };
}

/** Caps the panel at the room left in the viewport, so a long menu scrolls instead of running off screen. */
const fit = size({
  padding: 8,
  apply({ availableHeight, availableWidth, elements }) {
    elements.floating.style.maxHeight = `${Math.max(140, Math.min(availableHeight, 420))}px`;
    elements.floating.style.maxWidth = `${Math.max(200, availableWidth)}px`;
  },
});

/* Rows ---------------------------------------------------------------------------------------------------------- */

interface RowProps {
  rowRef: Ref<HTMLButtonElement>;
  role: "menuitem" | "menuitemcheckbox" | "menuitemradio";
  active: boolean;
  /** Interaction props from Floating UI, merged with the row's own handlers. */
  props: Record<string, unknown>;
  label: string;
  description?: string;
  icon?: ReactNode;
  shortcut?: string[];
  disabled?: boolean;
  tone?: DropdownMenuTone;
  /** Checkbox and radio rows. */
  mark?: "check" | "dot";
  checked?: boolean;
  /** Submenu triggers: the chevron, and the open state that keeps the row lit. */
  submenu?: boolean;
  expanded?: boolean;
}

function Mark({ kind, on, reduce }: { kind: "check" | "dot"; on: boolean; reduce: boolean }) {
  if (kind === "dot")
    return (
      <motion.span
        aria-hidden
        initial={false}
        animate={reduce ? { opacity: on ? 1 : 0 } : { opacity: on ? 1 : 0, scale: on ? 1 : 0.4 }}
        transition={reduce ? { duration: 0 } : springs.snap}
        className="size-1.5 rounded-full bg-ink"
      />
    );
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <motion.path
        d="M20 6 9 17l-5-5"
        initial={false}
        animate={{ pathLength: on ? 1 : 0, opacity: on ? 1 : 0 }}
        transition={reduce ? { duration: 0 } : { pathLength: { duration: 0.22, ease: "easeOut" }, opacity: { duration: 0.1 } }}
      />
    </svg>
  );
}

/** The keyboard ring, inset on the menu with no page-coloured gap. In Dark, signal is under 3:1 on float, so the ring
 *  uses signal-ink there. */
const RING = "focus:ring-2 focus:ring-inset focus:ring-signal dark:focus:ring-signal-ink";

function MenuRow({ rowRef, role, active, props, label, description, icon, shortcut, disabled, tone, mark, checked, submenu, expanded }: RowProps) {
  const store = useStore();
  const level = useLevel();
  const uid = useId();
  const danger = tone === "danger";
  const lit = (active || expanded) && !disabled;
  const keys = shortcut && shortcut.length > 0 ? shortcut : undefined;
  const described = [description ? `${uid}-desc` : "", keys ? `${uid}-keys` : ""].filter(Boolean).join(" ");
  return (
    <button
      ref={rowRef}
      type="button"
      role={role}
      tabIndex={active ? 0 : -1}
      aria-checked={role === "menuitem" ? undefined : Boolean(checked)}
      aria-disabled={disabled || undefined}
      aria-labelledby={`${uid}-label`}
      aria-describedby={described || undefined}
      aria-keyshortcuts={keys ? ariaKeyShortcuts(keys) : undefined}
      data-active={active || undefined}
      {...props}
      className={`relative isolate flex min-h-9 w-full shrink-0 select-none items-center gap-2.5 rounded-control-sm px-2.5 py-1.5 text-start outline-none ${
        disabled ? "cursor-default opacity-50" : "cursor-pointer"
      } ${store.keyboard && !disabled ? RING : ""}`}
    >
      {lit && (
        <motion.span
          aria-hidden
          layoutId={`${level.id}-highlight`}
          transition={store.keyboard || store.reduce ? { duration: 0 } : springs.snap}
          className={`absolute inset-0 -z-10 rounded-[inherit] ${danger ? "bg-critical-wash" : "bg-ink/[0.06]"}`}
        />
      )}
      {level.marks && <span className="flex size-4 shrink-0 items-center justify-center text-ink">{mark && <Mark kind={mark} on={Boolean(checked)} reduce={store.reduce} />}</span>}
      {level.icons && <span className={`flex size-4 shrink-0 items-center justify-center [&_svg]:size-4 ${danger ? "text-critical-ink" : "text-ink-muted"}`}>{icon}</span>}
      <span className="flex min-w-0 flex-1 flex-col">
        <span id={`${uid}-label`} className={`truncate text-body leading-5 ${danger ? "text-critical-ink" : "text-ink"}`}>
          {label}
        </span>
        {description && (
          <span id={`${uid}-desc`} className="text-label leading-[18px] text-ink-muted">
            {description}
          </span>
        )}
      </span>
      {keys && <KbdCombo id={`${uid}-keys`} keys={keys} className="shrink-0 ps-2" />}
      {submenu && <ChevronRight aria-hidden size={16} strokeWidth={1.75} className="-me-1 shrink-0 text-ink-muted rtl:-scale-x-100" />}
    </button>
  );
}

/** Registers a row with its level's list, for arrow keys and typeahead. */
function useRow(label: string, disabled?: boolean) {
  const level = useLevel();
  const item = useListItem({ label: disabled ? null : label });
  return { level, item, active: level.activeIndex === item.index };
}

function ActionRow({ entry }: { entry: DropdownMenuAction }) {
  const store = useStore();
  const { level, item, active } = useRow(entry.label, entry.disabled);
  return (
    <MenuRow
      rowRef={item.ref}
      role="menuitem"
      active={active}
      props={level.getItemProps({
        onClick: () => {
          if (!entry.disabled && level.open) store.act(entry);
        },
      })}
      label={entry.label}
      description={entry.description}
      icon={entry.icon}
      shortcut={entry.shortcut}
      disabled={entry.disabled}
      tone={entry.tone}
    />
  );
}

function CheckboxRow({ entry }: { entry: DropdownMenuCheckboxItem }) {
  const store = useStore();
  const { level, item, active } = useRow(entry.label, entry.disabled);
  return (
    <MenuRow
      rowRef={item.ref}
      role="menuitemcheckbox"
      active={active}
      props={level.getItemProps({
        onClick: () => {
          if (!entry.disabled && level.open) store.toggle(entry);
        },
      })}
      label={entry.label}
      description={entry.description}
      icon={entry.icon}
      shortcut={entry.shortcut}
      disabled={entry.disabled}
      mark="check"
      checked={store.isChecked(entry)}
    />
  );
}

function RadioRow({ group, option }: { group: DropdownMenuRadioGroup; option: DropdownMenuRadioOption }) {
  const store = useStore();
  const { level, item, active } = useRow(option.label, option.disabled);
  return (
    <MenuRow
      rowRef={item.ref}
      role="menuitemradio"
      active={active}
      props={level.getItemProps({
        onClick: () => {
          if (!option.disabled && level.open) store.pick(group, option.value);
        },
      })}
      label={option.label}
      description={option.description}
      icon={option.icon}
      shortcut={option.shortcut}
      disabled={option.disabled}
      mark="dot"
      checked={store.radioValue(group) === option.value}
    />
  );
}

function GroupLabel({ id, children }: { id: string; children: ReactNode }) {
  return (
    <div role="presentation" id={id} className="px-2.5 pb-1 pt-1.5 text-caption font-medium leading-4 text-ink-faint">
      {children}
    </div>
  );
}

function Entries({ entries }: { entries: DropdownMenuEntry[] }) {
  const uid = useId();
  return entries.map((entry, i) => {
    switch (entry.type) {
      case "separator":
        return <div key={entry.id ?? `separator-${i}`} role="separator" className="-mx-1.5 my-1 h-px shrink-0 bg-line" />;
      case "group":
        return (
          <div key={entry.id} role="group" aria-labelledby={entry.label ? `${uid}-${i}` : undefined} className="flex flex-col gap-0.5">
            {entry.label && <GroupLabel id={`${uid}-${i}`}>{entry.label}</GroupLabel>}
            <Entries entries={entry.items} />
          </div>
        );
      case "radio":
        return (
          <div key={entry.id} role="group" aria-labelledby={entry.label ? `${uid}-${i}` : undefined} className="flex flex-col gap-0.5">
            {entry.label && <GroupLabel id={`${uid}-${i}`}>{entry.label}</GroupLabel>}
            {entry.options.map((option) => (
              <RadioRow key={option.value} group={entry} option={option} />
            ))}
          </div>
        );
      case "checkbox":
        return <CheckboxRow key={entry.id} entry={entry} />;
      case "sub":
        return <SubMenu key={entry.id} entry={entry} />;
      default:
        return <ActionRow key={entry.id} entry={entry} />;
    }
  });
}

/* Panels ------------------------------------------------------------------------------------------------------- */

interface SurfaceProps {
  floating: UseFloatingReturn<HTMLElement>;
  floatingProps: Record<string, unknown>;
  nested: boolean;
  entries: DropdownMenuEntry[];
  width?: number;
  className?: string;
  /** The caller's own props for the root panel. */
  native?: NativeDiv & { ref?: Ref<HTMLDivElement> };
}

/** One open level: the root menu or a submenu. Placed by Floating UI, mounted where the layer host says. */
function Surface({ floating, floatingProps, nested, entries, width, className = "", native }: SurfaceProps) {
  const store = useStore();
  // While it animates out it no longer takes clicks or holds focus: focus goes back at once, not after the fade.
  const present = useIsPresent();
  // In a layer container that focus was outside of, the menu shows without taking focus.
  const mayFocus = useLayerFocus(true);
  const { refs, floatingStyles, context, placement } = floating;
  const from = store.reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, ...towardAnchor(placement, 4) };
  // A theme that draws its material (Liquid Glass) puts it here. The panel is then its host, so its rows scroll in a
  // box of their own inside it (the material must not scroll with them), and it hears when the panel moves.
  const skin = useSkin("menu", "float");
  const panel = useRef<HTMLDivElement>(null);
  const { ref: nativeRef, style: nativeStyle, ...nativeRest } = native ?? {};
  const panelRef = useMergedRefs(panel, nativeRef);
  const moved = skin?.moved;
  const { transform, top, left } = floatingStyles;
  useLayoutEffect(() => {
    if (moved && panel.current) moved(panel.current);
  }, [moved, transform, top, left]);
  const rows = "flex-col gap-0.5 overflow-y-auto overscroll-contain p-1.5";
  return (
    // No focus guards: Safari gives them an unnamed button role. Tab is handled by the menu itself (see MenuRoot).
    // A submenu mounts inside its parent's portal, so it paints above the parent.
    <FloatingPortal root={nested ? undefined : store.host.root} preserveTabOrder={false}>
      <FloatingFocusManager context={context} modal={false} guards={false} initialFocus={nested ? -1 : 0} returnFocus={!nested} disabled={!present || !mayFocus}>
        <div
          ref={refs.setFloating}
          style={floatingStyles}
          {...floatingProps}
          className={`z-50 flex outline-none ${store.host.dark ? "dark" : ""} ${present ? "" : "pointer-events-none"}`}
        >
          <motion.div
            {...nativeRest}
            {...skin?.host}
            ref={panelRef}
            initial={from}
            animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
            exit={store.reduce ? { opacity: 0, transition: { duration: 0 } } : { ...from, scale: 0.98, transition: { duration: 0.12 } }}
            transition={store.reduce ? { duration: durations.fast } : { ...springs.snap, opacity: { duration: durations.fast } }}
            onAnimationStart={moved && (() => panel.current && moved(panel.current))}
            style={{ ...nativeStyle, transformOrigin: originOf(placement), width }}
            className={`flex min-w-52 max-w-full rounded-menu bg-float text-start shadow-floating ${skin ? "flex-col overflow-hidden" : rows} ${className}`}
          >
            {skin ? (
              <>
                {skin.layer}
                <div className={`flex min-h-0 flex-1 ${rows}`}>
                  <Entries entries={entries} />
                </div>
              </>
            ) : (
              <Entries entries={entries} />
            )}
          </motion.div>
        </div>
      </FloatingFocusManager>
    </FloatingPortal>
  );
}

function SubMenu({ entry }: { entry: DropdownMenuSub }) {
  const store = useStore();
  const parent = useLevel();
  const tree = useFloatingTree();
  const nodeId = useFloatingNodeId();
  const parentId = useFloatingParentNodeId();
  const row = useListItem({ label: entry.disabled ? null : entry.label });
  const levelId = useId();
  const [own, setOwn] = useState(false);
  const open = own && parent.open && !entry.disabled;
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const elementsRef = useRef<Array<HTMLElement | null>>([]);
  const labelsRef = useRef<Array<string | null>>([]);
  const layout = levelLayout(entry.items);

  const floating = useFloating<HTMLElement>({
    nodeId,
    open,
    onOpenChange: (next, event, reason) => {
      claimEscape(event, reason);
      setOwn(next);
      // Escape closes only this level (WAI-ARIA menu pattern) and hands focus back to the row that opened it.
      if (!next && reason === "escape-key") (floating.refs.domReference.current as HTMLElement | null)?.focus({ preventScroll: true });
    },
    placement: store.rtl ? "left-start" : "right-start",
    strategy: "fixed",
    // With no room on either side (a phone), it slides over its parent instead of leaving the screen.
    middleware: [offset({ mainAxis: 4, alignmentAxis: -7 }), flip({ padding: 8 }), shift({ padding: 8, crossAxis: true }), fit],
    whileElementsMounted: autoUpdate,
  });
  const { context } = floating;
  const hover = useHover(context, { enabled: !entry.disabled, delay: { open: 75 }, handleClose: safePolygon({ blockPointerEvents: true }) });
  const click = useClick(context, { event: "mousedown", toggle: false, ignoreMouse: true });
  const role = useRole(context, { role: "menu" });
  // A press outside closes the whole tree; Escape stays at this level, so it must not bubble to the parent menu.
  const dismiss = useLayerDismiss(context, { bubbles: { escapeKey: false, outsidePress: true } });
  const nav = useListNavigation(context, { listRef: elementsRef, activeIndex, nested: true, onNavigate: setActiveIndex, loop: store.loop, rtl: store.rtl });
  const typeahead = useTypeahead(context, { listRef: labelsRef, activeIndex, onMatch: open ? setActiveIndex : undefined });
  // Typeahead belongs to the open submenu's own rows, not to the row that opened it.
  const asReference = useInteractions([hover, click, role, dismiss, nav]);
  const asFloating = useInteractions([hover, click, role, dismiss, nav, typeahead]);

  // Opening one submenu closes its siblings; picking any row closes them all.
  useEffect(() => {
    if (!tree) return;
    const onOpen = (e: { nodeId: string; parentId: string | null }) => {
      if (e.nodeId !== nodeId && e.parentId === parentId) setOwn(false);
    };
    const onSelect = () => setOwn(false);
    tree.events.on("menuopen", onOpen);
    tree.events.on("select", onSelect);
    return () => {
      tree.events.off("menuopen", onOpen);
      tree.events.off("select", onSelect);
    };
  }, [tree, nodeId, parentId]);
  useEffect(() => {
    if (open && tree) tree.events.emit("menuopen", { nodeId, parentId });
  }, [open, tree, nodeId, parentId]);

  const rowRef = useMergeRefs([floating.refs.setReference, row.ref]);
  const active = parent.activeIndex === row.index;
  const level: Level = { id: levelId, open, activeIndex, getItemProps: asFloating.getItemProps, marks: layout.marks, icons: layout.icons };

  return (
    <FloatingNode id={nodeId}>
      <MenuRow
        rowRef={rowRef}
        role="menuitem"
        active={active}
        props={asReference.getReferenceProps(parent.getItemProps())}
        label={entry.label}
        description={entry.description}
        icon={entry.icon}
        disabled={entry.disabled}
        submenu
        expanded={open}
      />
      <LevelContext.Provider value={level}>
        <FloatingList elementsRef={elementsRef} labelsRef={labelsRef}>
          <AnimatePresence>
            {open && (
              <Surface
                key="submenu"
                floating={floating}
                floatingProps={asFloating.getFloatingProps()}
                nested
                entries={entry.items}
              />
            )}
          </AnimatePresence>
        </FloatingList>
      </LevelContext.Provider>
    </FloatingNode>
  );
}

/* The menu ---------------------------------------------------------------------------------------------------- */

function MenuRoot({
  trigger,
  anchor,
  items,
  onAction,
  side,
  align,
  open: openProp,
  defaultOpen,
  onOpenChange,
  loop,
  width,
  disabled,
  "aria-label": ariaLabel,
  labels,
  className,
  native,
}: Required<Pick<DropdownMenuProps, "side" | "align" | "defaultOpen" | "loop" | "disabled" | "className">> & DropdownMenuProps & { native?: SurfaceProps["native"] }) {
  const tree = useFloatingTree();
  const nodeId = useFloatingNodeId();
  const levelId = useId();
  const reduce = useReduceMotion();
  const [isOpen, setOpen] = useControllableState(openProp, defaultOpen, onOpenChange);
  const open = !disabled && isOpen;
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [keyboard, setKeyboard] = useState(false);
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  const [radios, setRadios] = useState<Record<string, string>>({});
  const elementsRef = useRef<Array<HTMLElement | null>>([]);
  const labelsRef = useRef<Array<string | null>>([]);
  const triggerRef = useRef<HTMLElement | null>(null);
  const spot = useRef<HTMLSpanElement>(null);
  const host = useLayerHost(anchor ? spot : triggerRef, open);
  const layout = levelLayout(items);
  const setOpenRef = useRef(setOpen);
  setOpenRef.current = setOpen;

  // Read from the page each time it opens, never while rendering.
  const [rtl, setRtl] = useState(false);
  useLayoutEffect(() => {
    if (open) setRtl(isRtl(anchor ? spot.current : triggerRef.current));
  }, [open, anchor]);
  const placement: Placement = anchor ? "bottom-start" : placementOf(side, align);
  const floating = useFloating<HTMLElement>({
    nodeId,
    open,
    onOpenChange: (next, event, reason) => {
      claimEscape(event, reason);
      setOpen(next);
    },
    placement,
    strategy: "fixed",
    middleware: [offset(anchor ? 2 : 6), flip({ padding: 8, fallbackPlacements: anchor ? ["top-start", "bottom-end", "top-end"] : undefined }), shift({ padding: 8 }), fit],
    whileElementsMounted: autoUpdate,
  });
  const { context, refs } = floating;

  // At a point: a zero-size box there, inside the layer host's scroll context.
  const ax = anchor?.x;
  const ay = anchor?.y;
  const fromKey = Boolean(anchor?.keyboard);
  useLayoutEffect(() => {
    if (ax === undefined || ay === undefined) return;
    refs.setPositionReference({
      getBoundingClientRect: () => ({ x: ax, y: ay, top: ay, left: ax, right: ax, bottom: ay, width: 0, height: 0 }),
      contextElement: spot.current ?? undefined,
    });
    setKeyboard(fromKey);
  }, [ax, ay, fromKey, refs]);

  const click = useClick(context, { enabled: !anchor, event: "mousedown" });
  const role = useRole(context, { role: "menu" });
  // A menu at a point stays put, so scrolling the page under it closes it, as a native context menu does.
  const dismiss = useLayerDismiss(context, { ancestorScroll: Boolean(anchor) });
  const nav = useListNavigation(context, {
    listRef: elementsRef,
    activeIndex,
    rtl,
    onNavigate: setActiveIndex,
    loop,
    // Opened at a point by a key: start on the first row (from a trigger, Floating UI reads the key itself).
    selectedIndex: anchor?.keyboard && layout.first >= 0 ? layout.first : null,
  });
  const typeahead = useTypeahead(context, { listRef: labelsRef, activeIndex, onMatch: open ? setActiveIndex : undefined });
  const asReference = useInteractions([click, role, dismiss, nav]);
  const asFloating = useInteractions([click, role, dismiss, nav, typeahead]);

  // Picking a row anywhere in the tree closes the whole menu. Focus goes back to the trigger (Floating UI).
  useEffect(() => {
    if (!tree) return;
    const onSelect = () => setOpenRef.current(false);
    tree.events.on("select", onSelect);
    return () => tree.events.off("select", onSelect);
  }, [tree]);

  const isChecked = (item: DropdownMenuCheckboxItem) => item.checked ?? checks[item.id] ?? item.defaultChecked ?? false;
  const radioValue = (group: DropdownMenuRadioGroup) => group.value ?? radios[group.id] ?? group.defaultValue;
  const store: Store = {
    reduce,
    host,
    keyboard,
    loop,
    rtl,
    isChecked,
    toggle: (item) => {
      const next = !isChecked(item);
      if (item.checked === undefined) setChecks((c) => ({ ...c, [item.id]: next }));
      item.onCheckedChange?.(next);
    },
    radioValue,
    pick: (group, value) => {
      if (radioValue(group) === value) return;
      if (group.value === undefined) setRadios((r) => ({ ...r, [group.id]: value }));
      group.onValueChange?.(value);
    },
    act: (item) => {
      item.onSelect?.();
      onAction?.(item.id);
      tree?.events.emit("select");
    },
  };
  const level: Level = { id: levelId, open, activeIndex, getItemProps: asFloating.getItemProps, marks: layout.marks, icons: layout.icons };

  const triggerProps = trigger?.props;
  const mergedRef = useMergeRefs([refs.setReference, triggerRef, triggerProps?.ref]);
  const keyed = (e: KeyboardEvent<HTMLElement>) => {
    triggerProps?.onKeyDown?.(e);
    setKeyboard(true);
  };
  const pointed = (e: PointerEvent<HTMLElement>) => {
    triggerProps?.onPointerDown?.(e);
    setKeyboard(false);
  };

  // The panel names itself after the trigger (Floating UI), or `aria-label` when given or when there is no trigger.
  const floatingProps = {
    ...asFloating.getFloatingProps({
      // Tab leaves the menu and closes it (WAI-ARIA). From a trigger, focus goes back to it first, so the browser's
      // own Tab moves on from there, as if the menu had sat right after the trigger. At a point, Tab only closes.
      onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
        if (e.key !== "Tab") return;
        const back = triggerRef.current;
        if (back) back.focus({ preventScroll: true });
        else e.preventDefault();
        setOpen(false);
      },
      onKeyDownCapture: () => setKeyboard(true),
      onPointerMoveCapture: (e: PointerEvent) => {
        if (e.pointerType !== "touch") setKeyboard(false);
      },
    }),
    ...(ariaLabel || anchor ? { "aria-label": ariaLabel ?? { ...DEFAULT_LABELS, ...labels }.menu, "aria-labelledby": undefined } : null),
  };

  return (
    <FloatingNode id={nodeId}>
      <StoreContext.Provider value={store}>
        {trigger &&
          cloneElement(trigger, {
            ...asReference.getReferenceProps({ ...triggerProps, ref: mergedRef, onKeyDown: keyed, onPointerDown: pointed } as HTMLAttributes<Element>),
            "data-state": open ? "open" : "closed",
          } as HTMLAttributes<HTMLElement>)}
        {anchor !== undefined && anchor !== null && <span ref={spot} hidden />}
        <LevelContext.Provider value={level}>
          <FloatingList elementsRef={elementsRef} labelsRef={labelsRef}>
            <AnimatePresence>
              {open && (anchor || trigger) && (
                <Surface key="menu" floating={floating} floatingProps={floatingProps} nested={false} entries={items} width={width} className={className} native={native} />
              )}
            </AnimatePresence>
          </FloatingList>
        </LevelContext.Provider>
      </StoreContext.Provider>
    </FloatingNode>
  );
}

/**
 * A menu of actions behind a button, following the WAI-ARIA menu button pattern: ↑ ↓ Home End and typeahead move
 * through the rows, Enter or Space picks, → and ← open and close submenus, Escape closes and returns focus, Tab
 * leaves. Rows can carry an icon, a description, a shortcut and a danger tone; checkbox rows, radio groups, labelled
 * groups, separators and submenus come from the same `items` list.
 */
export function DropdownMenu({
  trigger,
  anchor,
  items,
  onAction,
  side = "bottom",
  align = "start",
  open,
  defaultOpen = false,
  onOpenChange,
  loop = true,
  width,
  disabled = false,
  "aria-label": ariaLabel,
  labels,
  className = "",
  ...native
}: DropdownMenuProps) {
  return (
    // A fresh tree, even inside another floating layer: this menu's submenus belong to it alone.
    <FloatingNode id={undefined}>
      <FloatingTree>
        <MenuRoot
          trigger={trigger}
          anchor={anchor}
          items={items}
          onAction={onAction}
          side={side}
          align={align}
          open={open}
          defaultOpen={defaultOpen}
          onOpenChange={onOpenChange}
          loop={loop}
          width={width}
          disabled={disabled}
          aria-label={ariaLabel}
          labels={labels}
          className={className}
          native={native}
        />
      </FloatingTree>
    </FloatingNode>
  );
}
