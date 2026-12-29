/*!
 * Kiln · Porcelain · Dock
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/dock.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: items take a `label` that names them and shows as a tooltip, and an `href` to render a link;
 * `active` marks the current page with aria-current instead of aria-pressed; arrow keys move along the dock; optional
 * magnification that grows items near the pointer; sizes on Kiln's scale, Porcelain surfaces and reduced motion.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { createContext, useContext, useId, useMemo, useRef, type ComponentProps, type KeyboardEvent, type ReactNode } from "react";
import { motion, useMotionValue, useSpring, useTransform, type MotionValue } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { springs } from "../../../../core/motion.js";
import { isRtl, logicalKey, rovingIndex } from "../../../../core/controls.js";
import { Tooltip } from "../overlays/tooltip.js";

export type DockSize = "sm" | "md" | "lg";

const SIZES: Record<DockSize, number> = { sm: 36, md: 44, lg: 52 };
/** How far from the pointer, in px, an item starts to grow, and how big the nearest item gets. */
const REACH = 140;
const GROWTH = 1.5;

interface DockContextValue {
  size: number;
  pill: string;
  magnify: boolean;
  pointerX: MotionValue<number>;
}

const DockContext = createContext<DockContextValue | null>(null);

export interface DockProps extends Omit<ComponentProps<"nav">, "children"> {
  /** DockItem and DockSeparator elements, in order. */
  children: ReactNode;
  /** Item size: sm 36 px, md 44 px, lg 52 px. Default "md". */
  size?: DockSize;
  /** Grows the items near the pointer, like a desktop dock. Off by default and with reduced motion. */
  magnify?: boolean;
  /** Names the navigation, e.g. "Apps". Default "Dock". */
  "aria-label"?: string;
}

/** A floating bar of icon buttons or links, with a highlight that glides to the active one. */
export function Dock({ children, size = "md", magnify = false, "aria-label": label = "Dock", onKeyDown, onPointerMove, onPointerLeave, style, className = "", ...rest }: DockProps) {
  const groupSkin = useSkin("group", "control");
  const reduce = useReduceMotion();
  const pill = useId();
  const pointerX = useMotionValue(Number.POSITIVE_INFINITY);
  const px = SIZES[size];
  const grows = magnify && !reduce;
  const value = useMemo(() => ({ size: px, pill, magnify: grows, pointerX }), [px, pill, grows, pointerX]);

  // Left and Right (and Home and End) move between items, as well as Tab.
  const move = (event: KeyboardEvent<HTMLElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>("[data-dock-item]"));
    const at = items.indexOf(document.activeElement as HTMLElement);
    if (at < 0) return;
    const next = rovingIndex(logicalKey(event.key, isRtl(event.currentTarget)), at, items.length, (i) => !items[i]!.hasAttribute("disabled") && items[i]!.getAttribute("aria-disabled") !== "true");
    if (next < 0) return;
    event.preventDefault();
    items[next]!.focus();
  };

  return (
    <DockContext.Provider value={value}>
      <nav
        {...groupSkin?.host}
        {...rest}
        aria-label={label}
        onKeyDown={move}
        onPointerMove={(event) => {
          onPointerMove?.(event);
          if (event.pointerType === "mouse") pointerX.set(event.clientX);
        }}
        onPointerLeave={(event) => {
          onPointerLeave?.(event);
          pointerX.set(Number.POSITIVE_INFINITY);
        }}
        // Magnified items grow up out of the bar, which keeps its height.
        style={{ height: px + 12, ...style }}
        className={`inline-flex max-w-full items-end gap-1.5 max-sm:gap-0.5 rounded-full bg-float px-1.5 py-1.5 shadow-floating ${className}`}
      >
        {groupSkin?.layer}
        {children}
      </nav>
    </DockContext.Provider>
  );
}

type NativeItem = Omit<ComponentProps<"button">, "children" | "aria-label">;

export interface DockItemProps extends NativeItem {
  /** Names the item and shows as its tooltip, e.g. "Calendar". */
  label: string;
  /** The item's icon, e.g. `<Calendar />`. */
  children: ReactNode;
  /** Renders a link to this address instead of a button, e.g. "/calendar". */
  href?: string;
  /** Marks the current page: the highlight sits behind this item, and it gets aria-current. */
  active?: boolean;
  /** Hides the tooltip, e.g. when a menu opens from this item. */
  tooltip?: boolean;
}

/** One icon in a Dock: a button, or a link when it has an `href`. */
export function DockItem({ label, children, href, active = false, tooltip = true, disabled, style, className = "", ...rest }: DockItemProps) {
  const dock = useContext(DockContext);
  if (!dock) throw new Error("DockItem must be inside a Dock.");
  const reduce = useReduceMotion();
  const ref = useRef<HTMLElement | null>(null);
  const distance = useTransform(dock.pointerX, (x) => {
    const box = ref.current?.getBoundingClientRect();
    return box && Number.isFinite(x) ? x - (box.left + box.width / 2) : Number.POSITIVE_INFINITY;
  });
  const target = useTransform(distance, [-REACH, 0, REACH], [dock.size, dock.size * GROWTH, dock.size]);
  const grown = useSpring(target, { stiffness: 420, damping: 30, mass: 0.4 });
  const box = dock.magnify ? { width: grown, height: grown } : { width: dock.size, height: dock.size };

  const content = (
    <>
      {active && <motion.span layoutId={dock.pill} transition={reduce ? { duration: 0 } : springs.glide} className="absolute inset-0 rounded-full bg-tint" />}
      <span className="relative grid size-full place-items-center [&_svg]:size-[46%]">{children}</span>
    </>
  );
  const shared = {
    "data-dock-item": "",
    "aria-label": label,
    "aria-current": active ? (href ? ("page" as const) : true) : undefined,
    style: { ...box, ...style },
    className: `relative flex min-w-7 items-center justify-center rounded-full text-ink-muted outline-none transition-colors hover:text-ink focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-float aria-[current]:text-ink ${
      disabled ? "pointer-events-none opacity-50" : ""
    } ${className}`,
  };

  const item = href ? (
    <motion.a
      {...(rest as ComponentProps<typeof motion.a>)}
      {...shared}
      ref={(node: HTMLAnchorElement | null) => {
        ref.current = node;
      }}
      href={disabled ? undefined : href}
      role={disabled ? "link" : undefined}
      aria-disabled={disabled || undefined}
      tabIndex={disabled ? -1 : rest.tabIndex}
    >
      {content}
    </motion.a>
  ) : (
    <motion.button
      {...(rest as ComponentProps<typeof motion.button>)}
      {...shared}
      ref={(node: HTMLButtonElement | null) => {
        ref.current = node;
      }}
      type={rest.type ?? "button"}
      disabled={disabled}
    >
      {content}
    </motion.button>
  );

  return (
    // min-w-0: on a narrow phone the items give up width (to 28 px) before the bar leaves the screen.
    <Tooltip content={label} side="top" disabled={!tooltip || disabled} className="min-w-0">
      {item}
    </Tooltip>
  );
}

export interface DockSeparatorProps extends Omit<ComponentProps<"span">, "children"> {}

/** A thin rule between groups of items in a Dock. */
export function DockSeparator({ className = "", ...rest }: DockSeparatorProps) {
  return <span {...rest} aria-hidden className={`mx-1 h-6 w-px shrink-0 self-center bg-line ${className}`} />;
}
