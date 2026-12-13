/*!
 * Kiln · Porcelain · AI sidebar
 * Ported from beUI (https://github.com/starc007/ui-components), components/agents/ai-sidebar.tsx and
 * components/agents/ai-sidebar/ @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: Porcelain tokens and motion tokens; the row menu is Kiln's Dropdown menu, and `menuItems` adds
 * rows to it in place of a render prop; the tree moves live in core/sidebars-data.ts; which folders are open is a
 * controlled / uncontrolled pair; the tree describes its keys to screen readers; keys and clicks inside the row menu no
 * longer reach the row; the "…" button hands focus back to its row, so the roving tabindex holds.
 */
"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState, type ComponentProps, type DragEvent, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowDown, ArrowUp, Bookmark, FileText, Folder, FolderInput, FolderOpen, MoreHorizontal, Pencil, Undo2 } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { useControllableState } from "../../../../core/state.js";
import { findTreeNode, flattenTree, moveTreeNode, treeContains, updateTreeNode, type FlatTreeRow, type TreeDropPosition, type TreeMove } from "../../../../core/sidebars-data.js";
import { IconButton } from "../actions/icon-button.js";
import { DropdownMenu, type DropdownMenuEntry } from "../overlays/dropdown-menu.js";

export type AiSidebarItemKind = "folder" | "project" | "file" | "bookmark";

export interface AiSidebarItem {
  /** Unique key for the row, used for selection, opening and moves, e.g. "doc-roadmap". */
  id: string;
  /** The name in the row, edited by rename, e.g. "Q3 roadmap". */
  label: string;
  /** Picks the icon. Folders and projects hold other rows; files and bookmarks are chosen. */
  kind: AiSidebarItemKind;
  /** Rows inside a folder or project. */
  children?: AiSidebarItem[];
  /** Dims the row; it cannot be chosen, renamed, dragged or dropped into. */
  disabled?: boolean;
}

export type AiSidebarDropPosition = TreeDropPosition;
/** A move: the row `itemId` lands before, inside or after `targetId` (null: the end of the top level). */
export type AiSidebarMove = TreeMove;
type Row = FlatTreeRow<AiSidebarItem>;

/** Every string the sidebar shows or announces. `{item}` and `{target}` are filled in. */
export const aiSidebarLabels = {
  label: "Resources",
  keys: "Arrow keys move between items. F2 renames. Alt+Shift+Arrow keys move an item. Shift+F10 opens its actions.",
  rename: "Rename",
  renameItem: "Rename {item}",
  actions: "Actions for {item}",
  moveUp: "Move up",
  moveDown: "Move down",
  moveInto: "Move into {target}",
  moveOut: "Move out",
  moveToTop: "Move to top level",
  movePending: "Wait for the current move to finish.",
  movedBefore: "Moved {item} before {target}.",
  movedInside: "Moved {item} inside {target}.",
  movedAfter: "Moved {item} after {target}.",
  movedToTop: "Moved {item} to the top level.",
  moveFailed: "Move failed. {item} was restored.",
  renameFailed: "Rename failed. {item} was restored.",
  unnamedItem: "item",
};

export type AiSidebarLabels = typeof aiSidebarLabels;

const MOVED = { before: "movedBefore", inside: "movedInside", after: "movedAfter" } as const;

function canContain(item: AiSidebarItem) {
  return item.kind === "folder" || item.kind === "project";
}

function fill(template: string, values: Record<string, string> = {}) {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match);
}

function kindIcon(item: AiSidebarItem, open: boolean) {
  const Icon = canContain(item) ? (open ? FolderOpen : Folder) : item.kind === "bookmark" ? Bookmark : FileText;
  return <Icon size={16} strokeWidth={1.75} />;
}

export interface AiSidebarProps extends Omit<ComponentProps<"div">, "children" | "role" | "onDrop" | "onDragOver" | "defaultValue"> {
  /** The tree, when you control it, e.g. resources from your store. */
  items?: AiSidebarItem[];
  /** The starting tree, uncontrolled. */
  defaultItems?: AiSidebarItem[];
  /** Called with the new tree after a move, a rename or a rollback, e.g. to save it. */
  onItemsChange?: (items: AiSidebarItem[]) => void;
  /** Called after a move shows; reject the promise to roll it back, e.g. `(move) => api.move(move)`. */
  onMove?: (move: AiSidebarMove) => void | Promise<void>;
  /** Called with the error and the move when `onMove` rejects, e.g. to show a toast. */
  onMoveError?: (error: unknown, move: AiSidebarMove) => void;
  /** Called with the item and its trimmed new name; reject the promise to roll it back. */
  onRename?: (item: AiSidebarItem, label: string) => void | Promise<void>;
  /** The chosen row's id, when you control it, e.g. the open document. */
  activeId?: string | null;
  /** The chosen row's id at first, uncontrolled (default none). */
  defaultActiveId?: string | null;
  /** Called with a file or bookmark's id when it is chosen. */
  onActiveChange?: (id: string) => void;
  /** Ids of the open folders and projects, when you control them. */
  expandedIds?: string[];
  /** Ids of the folders and projects open at first, uncontrolled, e.g. ["proj-launch"]. */
  defaultExpandedIds?: string[];
  /** Called with the open ids when a folder opens or closes. */
  onExpandedChange?: (ids: string[]) => void;
  /** Your own 16 px icon for a row in place of the kind's, e.g. a coloured dot for projects. */
  renderIcon?: (item: AiSidebarItem, open: boolean) => ReactNode;
  /** The row menu's rows: gets the item and the built-in rows (rename and the moves), returns the menu, e.g. with a
   *  Delete row added. */
  menuItems?: (item: AiSidebarItem, entries: DropdownMenuEntry[]) => DropdownMenuEntry[];
  /** Names the tree (default "Resources"). */
  label?: string;
  /** Replace any built-in string, e.g. for another language. */
  labels?: Partial<AiSidebarLabels>;
}

/**
 * A tree of an agent's folders, projects, files and bookmarks for a sidebar. Rows can be dragged into place or moved
 * with the keyboard and the row menu, renamed in place, and every move shows at once, rolling back if `onMove` fails.
 */
export function AiSidebar({
  items: itemsProp,
  defaultItems = [],
  onItemsChange,
  onMove,
  onMoveError,
  onRename,
  activeId,
  defaultActiveId = null,
  onActiveChange,
  expandedIds: expandedProp,
  defaultExpandedIds = [],
  onExpandedChange,
  renderIcon,
  menuItems,
  label,
  labels,
  className = "",
  ...rest
}: AiSidebarProps) {
  const reduce = useReduceMotion();
  const keysId = useId();
  const text = useMemo(() => ({ ...aiSidebarLabels, ...labels }), [labels]);
  const [ownItems, setOwnItems] = useState(defaultItems);
  // A move shows at once. With controlled items it shows over the items it was made from until new ones arrive.
  const [optimistic, setOptimistic] = useState<{ base: AiSidebarItem[]; items: AiSidebarItem[] } | null>(null);
  if (optimistic && optimistic.base !== itemsProp) setOptimistic(null);
  const items = itemsProp === undefined ? ownItems : optimistic?.base === itemsProp ? optimistic.items : itemsProp;
  const [selected, setSelected] = useControllableState<string | null>(activeId, defaultActiveId, (id) => id && onActiveChange?.(id));
  const [expandedList, setExpandedList] = useControllableState(expandedProp, defaultExpandedIds, onExpandedChange);
  const expanded = useMemo(() => new Set(expandedList), [expandedList]);
  const [focusedId, setFocusedId] = useState<string | null>(activeId ?? defaultActiveId);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [drop, setDrop] = useState<{ id: string | null; position: AiSidebarDropPosition } | null>(null);
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const rows = useRef(new Map<string, HTMLDivElement>());
  const pending = useRef(false);

  const flat = useMemo(() => flattenTree(items, expanded), [items, expanded]);
  // The row with the roving tabindex is settled during render, so the tree is never left without a tabbable row:
  // not on the first paint, and not after a folder closes over the focused row or a move rolls back.
  const focusedRow = focusedId !== null && flat.some((row) => row.node.id === focusedId) ? focusedId : (flat[0]?.node.id ?? null);
  if (focusedId !== focusedRow) setFocusedId(focusedRow);

  const update = useCallback(
    (next: AiSidebarItem[]) => {
      if (itemsProp === undefined) setOwnItems(next);
      else setOptimistic(next === itemsProp ? null : { base: itemsProp, items: next });
      onItemsChange?.(next);
    },
    [itemsProp, onItemsChange],
  );

  const setOpen = useCallback(
    (id: string, open: boolean) => {
      if (expanded.has(id) === open) return;
      setExpandedList(open ? [...expandedList, id] : expandedList.filter((each) => each !== id));
    },
    [expanded, expandedList, setExpandedList],
  );

  const move = useCallback(
    async (next: AiSidebarMove) => {
      if (pending.current) {
        setAnnouncement(text.movePending);
        return;
      }
      const before = items;
      const after = moveTreeNode(before, next, canContain);
      if (!after) return;
      pending.current = true;
      update(after);
      setDrop(null);
      setDraggingId(null);
      const item = findTreeNode(before, next.itemId)?.label ?? text.unnamedItem;
      const target = next.targetId ? findTreeNode(before, next.targetId) : undefined;
      setAnnouncement(target ? fill(text[MOVED[next.position]], { item, target: target.label }) : fill(text.movedToTop, { item }));
      try {
        await onMove?.(next);
      } catch (error) {
        update(before);
        setAnnouncement(fill(text.moveFailed, { item }));
        onMoveError?.(error, next);
      } finally {
        pending.current = false;
      }
    },
    [items, onMove, onMoveError, text, update],
  );

  const focusRow = useCallback((id: string) => {
    setFocusedId(id);
    requestAnimationFrame(() => rows.current.get(id)?.focus());
  }, []);

  // The four moves Alt+Shift+Arrow makes, for the row menu: a finger has no drag and no modifier keys.
  const moves = (row: Row) => {
    const index = flat.findIndex((each) => each.node.id === row.node.id);
    const previous = flat[index - 1];
    const next = flat[index + 1];
    return {
      up: previous ? () => void move({ itemId: row.node.id, targetId: previous.node.id, position: "before" }) : undefined,
      down: next ? () => void move({ itemId: row.node.id, targetId: next.node.id, position: "after" }) : undefined,
      // Only offered when it lands somewhere new: the row above a folder's first child is the folder it is in.
      into:
        previous && canContain(previous.node) && !previous.node.disabled && previous.node.id !== row.parentId
          ? {
              target: previous.node.label,
              run: () => {
                setOpen(previous.node.id, true);
                void move({ itemId: row.node.id, targetId: previous.node.id, position: "inside" });
              },
            }
          : undefined,
      out: row.parentId ? () => void move({ itemId: row.node.id, targetId: row.parentId, position: "after" }) : undefined,
    };
  };

  const onRowKeyDown = (event: KeyboardEvent<HTMLDivElement>, row: Row) => {
    // Keys typed in the rename field or the row menu (a portal, but still a React child) are theirs.
    if (event.target !== event.currentTarget) return;
    const index = flat.findIndex((each) => each.node.id === row.node.id);
    const previous = flat[index - 1];
    const next = flat[index + 1];
    const moving = event.altKey && event.shiftKey;
    const key = event.key;
    const handled = () => event.preventDefault();

    if (!moving && key === "ArrowDown" && next) return handled(), focusRow(next.node.id);
    if (!moving && key === "ArrowUp" && previous) return handled(), focusRow(previous.node.id);
    if (key === "Home" && flat[0]) return handled(), focusRow(flat[0].node.id);
    if (key === "End" && flat.length) return handled(), focusRow(flat[flat.length - 1]!.node.id);

    const container = canContain(row.node);
    if (key === "ArrowLeft" && !moving) {
      handled();
      if (container && expanded.has(row.node.id)) setOpen(row.node.id, false);
      else if (row.parentId) focusRow(row.parentId);
      return;
    }
    if (row.node.disabled) {
      if (moving || ["ArrowRight", "Enter", " ", "F2", "ContextMenu"].includes(key) || (event.shiftKey && key === "F10")) handled();
      return;
    }
    if (moving) {
      const commands = moves(row);
      const run = key === "ArrowUp" ? commands.up : key === "ArrowDown" ? commands.down : key === "ArrowRight" ? commands.into?.run : key === "ArrowLeft" ? commands.out : undefined;
      if (key.startsWith("Arrow")) handled();
      run?.();
      return;
    }
    if (key === "ArrowRight" && container) {
      handled();
      if (!expanded.has(row.node.id)) setOpen(row.node.id, true);
      else if (next?.parentId === row.node.id) focusRow(next.node.id);
    } else if (key === "Enter" || key === " ") {
      handled();
      if (container) setOpen(row.node.id, !expanded.has(row.node.id));
      else setSelected(row.node.id);
    } else if (key === "F2") {
      handled();
      setRenamingId(row.node.id);
    } else if (key === "ContextMenu" || (event.shiftKey && key === "F10")) {
      handled();
      setMenuOpenId(row.node.id);
    }
  };

  const commitRename = (row: Row, draft: string) => {
    const name = draft.trim();
    setRenamingId(null);
    focusRow(row.node.id);
    if (!name || name === row.node.label) return;
    const before = items;
    update(updateTreeNode(before, row.node.id, { label: name }));
    void Promise.resolve(onRename?.(row.node, name)).catch(() => {
      update(before);
      setAnnouncement(fill(text.renameFailed, { item: row.node.label }));
    });
  };

  const dragOver = (event: DragEvent<HTMLDivElement>, row: Row) => {
    if (!draggingId || draggingId === row.node.id) return;
    const source = findTreeNode(items, draggingId);
    if (source && treeContains(source, row.node.id)) return;
    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = "move";
    const box = event.currentTarget.getBoundingClientRect();
    const ratio = box.height ? (event.clientY - box.top) / box.height : 0.5;
    const position: AiSidebarDropPosition = !row.node.disabled && canContain(row.node) && ratio >= 0.25 && ratio <= 0.75 ? "inside" : ratio < 0.5 ? "before" : "after";
    if (drop?.id !== row.node.id || drop.position !== position) setDrop({ id: row.node.id, position });
  };

  const dropHere = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (!draggingId || !drop) return;
    if (drop.position === "inside" && drop.id) setOpen(drop.id, true);
    void move({ itemId: draggingId, targetId: drop.id, position: drop.position });
  };

  return (
    <>
      <div
        {...rest}
        role="tree"
        aria-label={label ?? text.label}
        aria-describedby={keysId}
        onDragOver={(event) => {
          if (!draggingId || event.target !== event.currentTarget) return;
          event.preventDefault();
          if (drop?.id !== null) setDrop({ id: null, position: "after" });
        }}
        onDrop={dropHere}
        className={`relative flex min-w-0 flex-col gap-0.5 [overflow-anchor:none] ${draggingId ? "select-none pb-10" : ""} ${className}`}
      >
        <AnimatePresence initial={false}>
          {flat.map((row) => {
            const commands = moves(row);
            const entries: DropdownMenuEntry[] = [
              { id: "rename", label: text.rename, icon: <Pencil />, onSelect: () => setRenamingId(row.node.id) },
              ...(commands.up || commands.down || commands.into || commands.out ? [{ type: "separator" as const, id: "moves" }] : []),
              ...(commands.up ? [{ id: "up", label: text.moveUp, icon: <ArrowUp />, onSelect: commands.up }] : []),
              ...(commands.down ? [{ id: "down", label: text.moveDown, icon: <ArrowDown />, onSelect: commands.down }] : []),
              ...(commands.into ? [{ id: "into", label: fill(text.moveInto, { target: commands.into.target }), icon: <FolderInput />, onSelect: commands.into.run }] : []),
              ...(commands.out ? [{ id: "out", label: text.moveOut, icon: <Undo2 />, onSelect: commands.out }] : []),
            ];
            return (
              <AiSidebarRow
                key={row.node.id}
                row={row}
                reduce={reduce}
                text={text}
                active={selected === row.node.id}
                open={expanded.has(row.node.id)}
                focused={focusedRow === row.node.id}
                dragging={draggingId === row.node.id}
                dropPosition={drop?.id === row.node.id ? drop.position : null}
                menuOpen={menuOpenId === row.node.id}
                renaming={renamingId === row.node.id}
                entries={menuItems ? menuItems(row.node, entries) : entries}
                icon={renderIcon?.(row.node, expanded.has(row.node.id)) ?? kindIcon(row.node, expanded.has(row.node.id))}
                setRef={(node) => {
                  if (node) rows.current.set(row.node.id, node);
                  else rows.current.delete(row.node.id);
                }}
                onFocus={() => setFocusedId(row.node.id)}
                onKeyDown={(event) => onRowKeyDown(event, row)}
                onActivate={() => (canContain(row.node) ? setOpen(row.node.id, !expanded.has(row.node.id)) : setSelected(row.node.id))}
                onRenameStart={() => setRenamingId(row.node.id)}
                onRenameCancel={() => {
                  setRenamingId(null);
                  focusRow(row.node.id);
                }}
                onRenameCommit={(draft) => commitRename(row, draft)}
                onMenuOpenChange={(open) => {
                  setMenuOpenId(open ? row.node.id : null);
                  if (!open && renamingId !== row.node.id) focusRow(row.node.id);
                }}
                onDragStart={(event) => {
                  setDraggingId(row.node.id);
                  event.dataTransfer.effectAllowed = "move";
                  event.dataTransfer.setData("text/plain", row.node.id);
                }}
                onDragEnd={() => {
                  setDraggingId(null);
                  setDrop(null);
                }}
                onDragOver={(event) => dragOver(event, row)}
                onDrop={dropHere}
              />
            );
          })}
        </AnimatePresence>
        {draggingId && (
          <div
            aria-hidden
            data-active={drop?.id === null || undefined}
            className="absolute inset-x-1 bottom-0 flex h-8 items-center justify-center rounded-control-sm border border-dashed border-line text-caption text-ink-muted data-[active]:border-signal data-[active]:bg-tint data-[active]:text-ink"
          >
            {text.moveToTop}
          </div>
        )}
      </div>
      <span id={keysId} hidden>
        {text.keys}
      </span>
      <span className="sr-only" aria-live="polite">
        {announcement}
      </span>
    </>
  );
}

interface RowProps {
  row: Row;
  reduce: boolean;
  text: AiSidebarLabels;
  active: boolean;
  open: boolean;
  focused: boolean;
  dragging: boolean;
  dropPosition: AiSidebarDropPosition | null;
  menuOpen: boolean;
  renaming: boolean;
  entries: DropdownMenuEntry[];
  icon: ReactNode;
  setRef: (node: HTMLDivElement | null) => void;
  onFocus: () => void;
  onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => void;
  onActivate: () => void;
  onRenameStart: () => void;
  onRenameCancel: () => void;
  onRenameCommit: (draft: string) => void;
  onMenuOpenChange: (open: boolean) => void;
  onDragStart: (event: DragEvent<HTMLDivElement>) => void;
  onDragEnd: () => void;
  onDragOver: (event: DragEvent<HTMLDivElement>) => void;
  onDrop: (event: DragEvent<HTMLDivElement>) => void;
}

function AiSidebarRow({ row, reduce, text, active, open, focused, dragging, dropPosition, menuOpen, renaming, entries, icon, setRef, onFocus, onKeyDown, onActivate, onRenameStart, onRenameCancel, onRenameCommit, onMenuOpenChange, onDragStart, onDragEnd, onDragOver, onDrop }: RowProps) {
  const item = row.node;
  const container = canContain(item);
  const [hovered, setHovered] = useState(false);
  const [draft, setDraft] = useState(item.label);
  const input = useRef<HTMLInputElement>(null);
  const settled = useRef(false);
  const dragged = useRef(false);

  useEffect(() => {
    if (!renaming) return;
    settled.current = false;
    setDraft(item.label);
    const frame = requestAnimationFrame(() => {
      input.current?.focus();
      input.current?.select();
    });
    return () => cancelAnimationFrame(frame);
  }, [renaming, item.label]);

  // Clicks and drags from the row menu, a portal, still bubble here through React: only the row's own count.
  const own = (event: { target: EventTarget; currentTarget: Element }) => event.target instanceof Node && event.currentTarget.contains(event.target);
  const actions = fill(text.actions, { item: item.label });

  return (
    <motion.div
      ref={setRef}
      layout={reduce ? false : "position"}
      initial={reduce ? false : { opacity: 0, y: -4 }}
      // Motion owns the inline opacity, so the dimmed states live here rather than in classes.
      animate={{ opacity: dragging ? 0.4 : item.disabled ? 0.45 : 1, y: 0 }}
      exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, transition: { duration: durations.instant, ease: easings.out } }}
      transition={reduce ? { duration: 0 } : { ...springs.glide, opacity: { duration: durations.fast } }}
      role="treeitem"
      aria-level={row.depth + 1}
      aria-selected={container ? undefined : active}
      aria-expanded={container ? open : undefined}
      aria-disabled={item.disabled || undefined}
      tabIndex={focused ? 0 : -1}
      draggable={!item.disabled && !renaming}
      data-drop={dropPosition ?? undefined}
      data-menu-open={menuOpen || undefined}
      data-dragging={dragging || undefined}
      data-active={(!container && active) || undefined}
      onFocus={(event) => {
        if (event.target === event.currentTarget) onFocus();
      }}
      onKeyDown={onKeyDown}
      onClick={(event) => {
        if (!own(event) || event.defaultPrevented || dragged.current || renaming || item.disabled) return;
        onActivate();
      }}
      onDoubleClick={(event) => {
        if (!own(event) || container || item.disabled || renaming) return;
        event.preventDefault();
        onRenameStart();
      }}
      // A right-click opens the row's own menu, as Shift+F10 does.
      onContextMenu={(event) => {
        if (!own(event) || item.disabled || renaming) return;
        event.preventDefault();
        onFocus();
        onMenuOpenChange(true);
      }}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      // Capture handlers: Motion claims onDragStart and onDragEnd for its own gestures.
      onDragStartCapture={(event: DragEvent<HTMLDivElement>) => {
        if (!own(event)) return;
        dragged.current = true;
        onDragStart(event);
      }}
      onDragEndCapture={() => {
        onDragEnd();
        requestAnimationFrame(() => {
          dragged.current = false;
        });
      }}
      onDragOver={onDragOver}
      onDrop={onDrop}
      style={{ paddingLeft: 10 + row.depth * 16 }}
      className={`group/row relative flex min-h-9 min-w-0 cursor-pointer select-none items-center gap-2 rounded-control pr-1 text-body leading-5 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-1 focus-visible:ring-offset-panel dark:focus-visible:ring-offset-float ${
        !container && active ? "bg-tint font-medium text-ink" : "text-ink-muted hover:bg-tint/60 hover:text-ink"
      } data-[menu-open]:bg-tint data-[menu-open]:text-ink data-[drop=inside]:bg-signal-wash data-[drop=inside]:ring-1 data-[drop=inside]:ring-signal before:pointer-events-none before:absolute before:inset-x-2 before:-top-0.5 before:h-0.5 before:rounded-full before:bg-signal before:opacity-0 data-[drop=before]:before:opacity-100 after:pointer-events-none after:absolute after:inset-x-2 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-signal after:opacity-0 data-[drop=after]:after:opacity-100 ${
        item.disabled ? "cursor-not-allowed hover:bg-transparent hover:text-ink-muted" : ""
      }`}
    >
      <span aria-hidden className={`grid size-5 shrink-0 place-items-center [&_svg]:size-4 ${!container && active ? "text-ink" : "text-ink-muted"}`}>
        {icon}
      </span>
      {renaming ? (
        <input
          ref={input}
          value={draft}
          aria-label={fill(text.renameItem, { item: item.label })}
          draggable={false}
          onChange={(event) => setDraft(event.target.value)}
          onClick={(event) => event.stopPropagation()}
          onDoubleClick={(event) => event.stopPropagation()}
          onBlur={() => {
            if (!settled.current) onRenameCommit(draft);
          }}
          onKeyDown={(event) => {
            event.stopPropagation();
            if (event.key === "Enter") {
              event.preventDefault();
              settled.current = true;
              onRenameCommit(draft);
            } else if (event.key === "Escape") {
              event.preventDefault();
              settled.current = true;
              onRenameCancel();
            }
          }}
          className="mx-0.5 h-7 min-w-0 flex-1 rounded-control-xs border border-line bg-panel px-2 text-body text-ink outline-none focus-visible:ring-2 focus-visible:ring-signal dark:bg-inset"
        />
      ) : (
        <AiSidebarMarquee running={(hovered || menuOpen) && !reduce}>{item.label}</AiSidebarMarquee>
      )}
      {!renaming && !item.disabled && (
        <DropdownMenu
          open={menuOpen}
          onOpenChange={onMenuOpenChange}
          align="end"
          aria-label={actions}
          items={entries}
          trigger={
            <IconButton
              aria-label={actions}
              size="xs"
              variant="ghost"
              shape="circle"
              tabIndex={-1}
              draggable={false}
              onClick={(event) => event.stopPropagation()}
              onFocus={(event) => {
                // Focus handed back after the menu closes goes on to the row, which holds the tabindex.
                if (event.currentTarget.dataset.state !== "open") event.currentTarget.closest<HTMLElement>("[role=treeitem]")?.focus();
              }}
              className="opacity-0 transition-opacity group-hover/row:opacity-100 group-focus-visible/row:opacity-100 group-data-[menu-open]/row:opacity-100 [@media(hover:none)]:opacity-100"
            >
              <MoreHorizontal />
            </IconButton>
          }
        />
      )}
    </motion.div>
  );
}

/** A label that scrolls its overflow into view while the row is hovered or its menu is open. */
function AiSidebarMarquee({ running, children }: { running: boolean; children: string }) {
  const viewport = useRef<HTMLSpanElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const [distance, setDistance] = useState(0);
  useEffect(() => {
    const measure = () => {
      if (!viewport.current || !label.current) return;
      setDistance(label.current.scrollWidth > viewport.current.clientWidth ? label.current.scrollWidth + 24 : 0);
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (viewport.current) observer.observe(viewport.current);
    if (label.current) observer.observe(label.current);
    return () => observer.disconnect();
  }, []);
  const scrolling = running && distance > 0;
  return (
    <span ref={viewport} className="block min-w-0 flex-1 overflow-hidden">
      <motion.span
        className={`flex items-center gap-6 whitespace-nowrap ${scrolling ? "w-max" : "w-full"}`}
        animate={{ x: scrolling ? [0, -distance] : 0 }}
        transition={scrolling ? { duration: Math.max(2.4, distance / 34), ease: "linear", repeat: Infinity, repeatDelay: 2 } : { duration: 0.16, ease: easings.out }}
      >
        <span ref={label} className={scrolling ? "" : "min-w-0 truncate"}>
          {children}
        </span>
        {scrolling && <span aria-hidden>{children}</span>}
      </motion.span>
    </span>
  );
}
