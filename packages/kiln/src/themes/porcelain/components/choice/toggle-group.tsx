/*!
 * Kiln · Porcelain · Toggle group
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/toggle-group/toggle-group.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens and utilities instead of the CSS module; Kiln's API (controlled or uncontrolled value,
 * native props, aria-label instead of a label prop); toggle buttons with aria-pressed in both modes, so the group
 * stays distinct from Segmented control, with single mode able to clear its choice unless `deselectable` is false;
 * neighbours that are both on join in React instead of :has(); the shared reduced-motion hook and motion tokens.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import {
  createContext,
  useContext,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { LayoutGroup, motion } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { springs } from "../../../../core/motion.js";
import { isRtl, logicalKey, rovingIndex } from "../../../../core/controls.js";
import { useMergedRefs } from "../../../../core/refs.js";

export type ToggleGroupSize = "sm" | "md" | "lg";

interface ToggleGroupBase extends Omit<ComponentProps<"div">, "defaultValue" | "onChange" | "role" | "dir"> {
  /** The items: `<ToggleGroupItem value="bold" label="Bold"><Bold /></ToggleGroupItem>`. */
  children: ReactNode;
  /** 32, 36 or 40 px tall (sm, md, lg), matching Button; items 28, 32 and 32 px. Default md. */
  size?: ToggleGroupSize;
  /** Turns off every item. */
  disabled?: boolean;
  /** Names the toolbar for screen readers, e.g. "Text style". */
  "aria-label"?: string;
}

export interface ToggleGroupSingleProps extends ToggleGroupBase {
  /** At most one item is on: pressing another moves the press across, e.g. text alignment. */
  type?: "single";
  /** The pressed item's value, or "" for none, when you control it. */
  value?: string;
  /** The item pressed at first when uncontrolled, e.g. "left". */
  defaultValue?: string;
  /** Called with the pressed value, or "" when the pressed item is pressed again to clear it. */
  onValueChange?: (value: string) => void;
  /** Single only: false keeps one item pressed, so pressing it again does nothing (alignment always has one). Default true. */
  deselectable?: boolean;
}

export interface ToggleGroupMultipleProps extends ToggleGroupBase {
  /** Each item turns on and off by itself, e.g. bold, italic and underline. */
  type: "multiple";
  /** The pressed values, when you control them, e.g. `["bold"]`. */
  value?: string[];
  /** The values pressed at first when uncontrolled. */
  defaultValue?: string[];
  /** Called with every pressed value, in item order. */
  onValueChange?: (value: string[]) => void;
  deselectable?: never;
}

export type ToggleGroupProps = ToggleGroupSingleProps | ToggleGroupMultipleProps;

type NativeButton = Omit<ComponentProps<"button">, "value" | "type" | "children" | "aria-pressed" | "role">;

export interface ToggleGroupItemProps extends NativeButton {
  /** The value this item reports, e.g. "italic". */
  value: string;
  /** The accessible name and tooltip; required when the item shows only an icon, e.g. "Italic". */
  label?: string;
  /** An icon, text or both: `<><AlignLeft /> Left</>`. Icons are sized for you. */
  children: ReactNode;
}

interface Group {
  type: "single" | "multiple";
  pressed: readonly string[];
  order: readonly string[];
  toggle: (value: string) => void;
  tabStop: string | null;
  setFocused: (value: string) => void;
  disabled: boolean;
  reduce: boolean;
  size: ToggleGroupSize;
}

const GroupContext = createContext<Group | null>(null);

const ITEM = "[data-toggle-item]";
const ring = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel";

const SIZES: Record<ToggleGroupSize, { group: string; item: string; text: string; icon: string }> = {
  sm: { group: "h-8 p-0.5", item: "h-7 min-w-7 px-2", text: "text-label leading-5", icon: "[&_svg]:size-4" },
  md: { group: "h-9 p-0.5", item: "h-8 min-w-8 px-2.5", text: "text-label leading-5", icon: "[&_svg]:size-4" },
  lg: { group: "h-10 p-1", item: "h-8 min-w-8 px-3", text: "text-body leading-5", icon: "[&_svg]:size-4" },
};

/**
 * A row of toggle buttons, like a formatting toolbar. Single mode keeps at most one item on, with one fill gliding
 * between them; multiple mode lets each item toggle by itself, and neighbours that are both on join into one shape.
 * Tab enters the group once, the arrow keys, Home and End move between items, and Space or Enter toggles.
 */
export function ToggleGroup(props: ToggleGroupProps) {
  const groupSkin = useSkin("group", "control");
  const { type: typeProp, value: valueProp, defaultValue, onValueChange, deselectable = true, children, size = "md", disabled = false, className = "", onKeyDown, ref, ...rest } = props;
  const type = typeProp ?? "single";
  const id = useId();
  const reduce = useReduceMotion();
  const root = useRef<HTMLDivElement>(null);
  const setRoot = useMergedRefs(root, ref);

  const [own, setOwn] = useState<readonly string[]>(() =>
    Array.isArray(defaultValue) ? defaultValue : typeof defaultValue === "string" && defaultValue ? [defaultValue] : [],
  );
  const pressed: readonly string[] =
    valueProp === undefined ? own : Array.isArray(valueProp) ? valueProp : typeof valueProp === "string" && valueProp ? [valueProp] : [];

  // The items' values in document order, read after each render, so the tab stop and the joins follow the markup.
  const [order, setOrder] = useState<readonly string[]>([]);
  useLayoutEffect(() => {
    const next = Array.from(root.current?.querySelectorAll<HTMLButtonElement>(ITEM) ?? []).map((el) => el.dataset.value ?? "");
    setOrder((was) => (was.join("\u0000") === next.join("\u0000") ? was : next));
  });

  const toggle = (v: string) => {
    if (type === "multiple") {
      const set = new Set(pressed);
      if (set.has(v)) set.delete(v);
      else set.add(v);
      const next = order.length ? order.filter((x) => set.has(x)) : [...set];
      if (valueProp === undefined) setOwn(next);
      (onValueChange as ((value: string[]) => void) | undefined)?.(next);
      return;
    }
    const on = pressed[0] === v;
    if (on && !deselectable) return;
    const next = on ? "" : v;
    if (valueProp === undefined) setOwn(next ? [next] : []);
    (onValueChange as ((value: string) => void) | undefined)?.(next);
  };

  // Roving tab stop: the last focused item, else the first pressed one, else the first enabled one.
  const [focused, setFocused] = useState<string | null>(null);
  const enabled = () => Array.from(root.current?.querySelectorAll<HTMLButtonElement>(`${ITEM}:not(:disabled)`) ?? []);
  const enabledValues = order.filter((v) => {
    const el = root.current?.querySelector<HTMLButtonElement>(`${ITEM}[data-value="${CSS.escape(v)}"]`);
    return el ? !el.disabled : true;
  });
  const tabStop = (focused && enabledValues.includes(focused) ? focused : pressed.find((v) => enabledValues.includes(v))) ?? enabledValues[0] ?? null;

  const keyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented) return;
    const items = enabled();
    const at = items.findIndex((el) => el === document.activeElement);
    if (at < 0) return;
    // Left and right follow the writing direction.
    const to = rovingIndex(logicalKey(e.key, isRtl(e.currentTarget)), at, items.length);
    if (to < 0) return;
    e.preventDefault();
    items[to]?.focus();
  };

  return (
    <GroupContext.Provider value={{ type, pressed, order, toggle, tabStop, setFocused, disabled, reduce, size }}>
      <div
        {...groupSkin?.host}
        {...rest}
        ref={setRoot}
        role="group"
        aria-disabled={disabled || undefined}
        data-type={type}
        onKeyDown={keyDown}
        className={`relative isolate inline-flex max-w-full shrink-0 items-center gap-0.5 rounded-control bg-panel shadow-control transition-opacity duration-200 ${SIZES[size].group} ${disabled ? "opacity-50" : ""} ${className}`}
      >
        {groupSkin?.layer}
        <LayoutGroup id={id}>{children}</LayoutGroup>
      </div>
    </GroupContext.Provider>
  );
}

/** One toggle button in a `ToggleGroup`. */
export function ToggleGroupItem({ value, label, children, disabled: itemDisabled, title, onClick, onFocus, className = "", ...rest }: ToggleGroupItemProps) {
  const group = useContext(GroupContext);
  if (!group) throw new Error("ToggleGroupItem must be rendered inside a ToggleGroup.");
  const { type, pressed, order, toggle, tabStop, setFocused, disabled: groupDisabled, reduce, size } = group;
  const on = pressed.includes(value);
  const disabled = groupDisabled || Boolean(itemDisabled);
  const s = SIZES[size];
  // Multiple mode: a pressed neighbour on either side squares that side of the fill and reaches across the gap.
  const at = order.indexOf(value);
  const joinStart = type === "multiple" && on && at > 0 && pressed.includes(order[at - 1]!);
  const joinEnd = type === "multiple" && on && at >= 0 && at < order.length - 1 && pressed.includes(order[at + 1]!);
  const fade = reduce ? "" : "transition-[opacity,scale,left,right,border-radius] duration-200 ease-glide";

  return (
    <button
      {...rest}
      type="button"
      data-toggle-item=""
      data-value={value}
      data-state={on ? "on" : "off"}
      aria-pressed={on}
      aria-label={label}
      title={title ?? label}
      disabled={disabled}
      tabIndex={tabStop === value ? 0 : -1}
      onFocus={(e) => {
        setFocused(value);
        onFocus?.(e);
      }}
      onClick={(e) => {
        onClick?.(e);
        if (!e.defaultPrevented) toggle(value);
      }}
      className={`group/item relative inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-control-xs font-medium tracking-[-0.003em] transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-45 ${s.item} ${s.text} ${s.icon} ${
        on ? "text-signal-ink" : "text-ink-muted enabled:hover:bg-tint enabled:hover:text-ink"
      } ${ring} ${className}`}
    >
      {type === "single" ? (
        on && (
          <motion.span
            aria-hidden
            layoutId="fill"
            initial={false}
            transition={reduce ? { duration: 0 } : springs.glide}
            className="absolute inset-0 -z-10 rounded-control-xs bg-signal-wash"
          />
        )
      ) : (
        <span
          aria-hidden
          className={`absolute inset-y-0 -z-10 bg-signal-wash ${fade} ${on ? "opacity-100" : reduce ? "opacity-0" : "scale-[0.86] opacity-0"} ${
            joinStart ? "-start-0.5 rounded-s-none" : "start-0 rounded-s-control-xs"
          } ${joinEnd ? "-end-0.5 rounded-e-none" : "end-0 rounded-e-control-xs"}`}
        />
      )}
      <span className={`inline-flex items-center gap-1.5 ${reduce ? "" : "transition-transform duration-150 group-active/item:scale-[0.92]"}`}>{children}</span>
    </button>
  );
}
