/*!
 * Kiln · Porcelain · Context menu
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/context-menu/context-menu.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/motion/context-menu.tsx @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: the menu is Kiln's Dropdown menu opened at a point, so it has the same rows, keys and look, and
 * Floating UI keeps it on screen instead of a hand clamp. It opens at the pointer on right-click, at the focused
 * element on Shift+F10 or the Menu key (Arc), and on a long press with a finger or pen (beUI: 520 ms, 10 px).
 * Scrolling closes it, as Arc's does. The click that ends a long press is swallowed.
 */
"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from "react";
import { useMergedRefs } from "../../../../core/refs.js";
import { useControllableState } from "../../../../core/state.js";
import { DropdownMenu, type DropdownMenuAnchor, type DropdownMenuEntry } from "./dropdown-menu.js";

/** How long a finger or pen has to rest before the menu opens, and how far it may drift meanwhile. */
const LONG_PRESS_MS = 520;
const LONG_PRESS_SLOP = 10;
/** A key or a long press that opens the menu can be followed by the platform's own `contextmenu` event. */
const ECHO_MS = 600;
/** Presses an inner context menu has started on: the areas around it leave them alone. */
const claimed = new WeakSet<Event>();

export interface ContextMenuProps extends ComponentProps<"div"> {
  /** The rows, as in Dropdown menu: actions, checkbox rows, radio groups, groups, separators and submenus. */
  items: DropdownMenuEntry[];
  /** Called with the id of the action row that was picked, e.g. (id) => run(id, file). */
  onAction?: (id: string) => void;
  /** Controlled open state. Opened from outside, the menu shows at the area's top-left corner. */
  open?: boolean;
  /** Starting open state when uncontrolled. */
  defaultOpen?: boolean;
  /** Called when it opens or closes, e.g. setOpen. */
  onOpenChange?: (open: boolean) => void;
  /** Names the menu for screen readers, e.g. "Actions for budget.xlsx". */
  menuLabel?: string;
  /** Leaves the browser's own context menu in place. */
  disabled?: boolean;
  /** A long press with a finger or pen opens the menu. Turn it off where a long press already means something. */
  longPress?: boolean;
  /** Menu width in px, e.g. 240. */
  menuWidth?: number;
  /** Classes for the menu panel. */
  menuClassName?: string;
}

/**
 * A menu that opens where you right-click an area, long-press it on a touch screen, or press Shift+F10 or the Menu
 * key while something in it has focus. Rows and keys are Dropdown menu's. A context menu is hard to discover, so
 * offer the same actions somewhere visible too, such as a "More" Dropdown menu, and make the area or something in it
 * focusable so keyboard users can reach the menu.
 */
export function ContextMenu({
  items,
  onAction,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  menuLabel = "Actions",
  disabled = false,
  longPress = true,
  menuWidth,
  menuClassName = "",
  onContextMenu,
  onKeyDown,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  onClickCapture,
  ref,
  className = "",
  children,
  ...rest
}: ContextMenuProps) {
  const [isOpen, setOpen] = useControllableState(openProp, defaultOpen, onOpenChange);
  const open = !disabled && isOpen;
  const [point, setPoint] = useState<DropdownMenuAnchor | null>(null);
  const area = useRef<HTMLDivElement | null>(null);
  const press = useRef<{ x: number; y: number; timer: ReturnType<typeof setTimeout> } | null>(null);
  const openedAt = useRef(0);
  const swallowClick = useRef(false);
  const restoreSelect = useRef<(() => void) | null>(null);

  const openAt = (at: DropdownMenuAnchor) => {
    setPoint(at);
    setOpen(true);
  };

  // Opened from outside (controlled), with no point yet: the area's top-left corner.
  useLayoutEffect(() => {
    if (!open || point || !area.current) return;
    const r = area.current.getBoundingClientRect();
    setPoint({ x: r.left + Math.min(24, r.width / 2), y: r.top + Math.min(24, r.height / 2) });
  }, [open, point]);

  const endPress = () => {
    if (press.current) clearTimeout(press.current.timer);
    press.current = null;
    restoreSelect.current?.();
    restoreSelect.current = null;
  };
  useEffect(() => endPress, []);

  // The menu is portaled, but React still bubbles its events up to this area. Only the area's own content counts.
  const inArea = (e: { currentTarget: Element; target: EventTarget }) => e.currentTarget.contains(e.target as Node);

  const setRef = useMergedRefs(area, ref);

  return (
    <div
      {...rest}
      ref={setRef}
      onContextMenu={(e: MouseEvent<HTMLDivElement>) => {
        onContextMenu?.(e);
        // An inner context menu has already taken this right-click.
        if (disabled || e.defaultPrevented) return;
        e.preventDefault();
        if (!inArea(e)) return;
        // The platform's echo of a key or long press that already opened the menu.
        if (Date.now() - openedAt.current < ECHO_MS) return;
        endPress();
        openAt({ x: e.clientX, y: e.clientY });
      }}
      onKeyDown={(e: KeyboardEvent<HTMLDivElement>) => {
        onKeyDown?.(e);
        if (disabled || e.defaultPrevented || !inArea(e)) return;
        if (e.key !== "ContextMenu" && !(e.shiftKey && e.key === "F10")) return;
        e.preventDefault();
        const r = (e.target as Element).getBoundingClientRect();
        openedAt.current = Date.now();
        openAt({ x: r.left + Math.min(24, r.width / 2), y: r.top + r.height / 2, keyboard: true });
      }}
      onPointerDown={(e: PointerEvent<HTMLDivElement>) => {
        onPointerDown?.(e);
        swallowClick.current = false;
        // A mouse has its right button. A finger or a pen holds instead.
        if (disabled || !longPress || e.defaultPrevented || !inArea(e) || (e.pointerType !== "touch" && e.pointerType !== "pen")) return;
        if (claimed.has(e.nativeEvent)) return;
        claimed.add(e.nativeEvent);
        endPress();
        // While the finger rests, the platform's own long-press text selection would win the gesture.
        const el = e.currentTarget;
        const was = el.style.userSelect;
        el.style.userSelect = "none";
        el.style.setProperty("-webkit-user-select", "none");
        restoreSelect.current = () => {
          el.style.userSelect = was;
          el.style.removeProperty("-webkit-user-select");
        };
        const x = e.clientX;
        const y = e.clientY;
        press.current = {
          x,
          y,
          timer: setTimeout(() => {
            press.current = null;
            openedAt.current = Date.now();
            swallowClick.current = true;
            openAt({ x, y });
          }, LONG_PRESS_MS),
        };
      }}
      onPointerMove={(e: PointerEvent<HTMLDivElement>) => {
        onPointerMove?.(e);
        const p = press.current;
        if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > LONG_PRESS_SLOP) endPress();
      }}
      onPointerUp={(e: PointerEvent<HTMLDivElement>) => {
        onPointerUp?.(e);
        endPress();
      }}
      onPointerCancel={(e: PointerEvent<HTMLDivElement>) => {
        onPointerCancel?.(e);
        endPress();
      }}
      onClickCapture={(e: MouseEvent<HTMLDivElement>) => {
        // Lifting the finger after a long press is not a tap on whatever sits under it.
        if (swallowClick.current && inArea(e)) {
          swallowClick.current = false;
          e.preventDefault();
          e.stopPropagation();
          return;
        }
        onClickCapture?.(e);
      }}
      className={`[-webkit-touch-callout:none] ${className}`}
    >
      {children}
      <DropdownMenu
        anchor={point}
        open={open && point !== null}
        onOpenChange={setOpen}
        items={items}
        onAction={onAction}
        aria-label={menuLabel}
        width={menuWidth}
        className={menuClassName}
      />
    </div>
  );
}
