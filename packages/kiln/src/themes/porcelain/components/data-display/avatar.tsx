/*!
 * Kiln · Porcelain · Avatar
 * Ported from UI Stacks (https://github.com/nazmijavier/uistacks), components/data-display/avatar.tsx @ 71248f2.
 * Copyright (c) 2026 UI Stacks (Meya Lab). MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: design tokens and theme utilities, the shared reduced-motion hook, motion tokens.
 * Also: initials use the hue's -ink token in both modes (contrast fix). Avatar group took in UI Stacks'
 * components/data-display/avatar-stack.tsx (same commit and licence): its name tags, buttons and arrow keys.
 */
"use client";

import { useRef, useState, type ComponentProps, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { User } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { springs } from "../../../../core/motion.js";

export type AvatarSize = "xs" | "sm" | "md" | "lg" | "xl";
export type AvatarShape = "circle" | "square";
export type AvatarStatus = "online" | "away" | "busy" | "offline";

export interface AvatarProps extends Omit<ComponentProps<"span">, "children"> {
  /** Full name. Gives the one-letter initial, the hue and the accessible name. */
  name?: string;
  /** Photo URL. The initial shows until it loads, and stays if it fails. */
  src?: string;
  /** Replaces the person glyph shown when there is no name or photo. */
  icon?: ReactNode;
  /** A company or workspace logo, centred on a white tile in place of the initial. `name` stays the accessible name. */
  logo?: ReactNode;
  /** 24, 32, 40, 48 and 64 px. */
  size?: AvatarSize;
  /** Circle for people, square for workspaces and teams. */
  shape?: AvatarShape;
  /** Presence dot, cut out of the corner so it reads on any background. */
  status?: AvatarStatus;
}

export interface AvatarGroupPerson {
  /** Stable key; the name is used when it is missing. */
  id?: string;
  /** Full name, e.g. "Odile Marchetti". */
  name: string;
  /** Photo URL. The initial shows until it loads, and stays if it fails. */
  src?: string;
  /** A second line in the name tag, such as "Propagation" or "Editing". */
  meta?: string;
}

type NativeDiv = Omit<ComponentProps<"div">, "children" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd">;

export interface AvatarGroupProps extends NativeDiv {
  /** The people, in the order their faces show. */
  people: AvatarGroupPerson[];
  /** Each face's size: 24, 32, 40, 48 or 64 px (default "sm", 32). */
  size?: AvatarSize;
  /** Faces before the +N chip (default 4). One extra person shows as a face, not as "+1". */
  max?: number;
  /** Hovering or focusing the group fans the faces apart a little (default true). */
  spread?: boolean;
  /** Turns each face into a button, called with that person. */
  onPersonClick?: (person: AvatarGroupPerson) => void;
  /** Turns the +N chip into a button, called with the people it hides. */
  onMoreClick?: (hidden: AvatarGroupPerson[]) => void;
  /** Replace any built-in string, e.g. for another language. The group's name defaults to "5 people". */
  labels?: Partial<typeof avatarGroupLabels>;
}

const spring = springs.glide;

// at = the status dot's centre from the top-left corner; cut = the radius cut out around it.
// logo = the logo's box on the white tile, about 60% of the avatar.
const SIZES: Record<AvatarSize, { px: number; text: string; glyph: number; logo: number; radius: number; dot: number; cut: number; at: number; count: string }> = {
  xs: { px: 24, text: "text-caption", glyph: 14, logo: 14, radius: 8, dot: 5, cut: 4.5, at: 20, count: "text-caption" },
  sm: { px: 32, text: "text-label", glyph: 18, logo: 20, radius: 10, dot: 8, cut: 6, at: 27, count: "text-caption" },
  md: { px: 40, text: "text-lead tracking-[-0.01em]", glyph: 22, logo: 24, radius: 12, dot: 10, cut: 7, at: 34, count: "text-label" },
  lg: { px: 48, text: "text-title-sm tracking-[-0.01em]", glyph: 26, logo: 28, radius: 14, dot: 12, cut: 8, at: 41, count: "text-body-lg" },
  xl: { px: 64, text: "text-heading tracking-[-0.02em]", glyph: 34, logo: 40, radius: 18, dot: 16, cut: 10, at: 55, count: "text-title-sm" },
};

const STATUS: Record<AvatarStatus, { label: string; dot: string }> = {
  online: { label: "online", dot: "bg-positive" },
  away: { label: "away", dot: "bg-caution" },
  // Busy and offline differ by shape too, not only by colour.
  busy: { label: "busy", dot: "bg-critical after:absolute after:inset-x-[22%] after:top-1/2 after:h-[1.5px] after:-translate-y-1/2 after:rounded-full after:bg-white" },
  offline: { label: "offline", dot: "bg-panel shadow-[inset_0_0_0_1.5px_var(--kiln-ink-faint)]" },
};

// The hue comes from a hash of the full name, so a person keeps the same colour everywhere.
const HUES = ["--kiln-signal", "--kiln-positive", "--kiln-caution"];
function hueStyle(name: string): CSSProperties {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const hue = HUES[h % HUES.length];
  return { "--avatar-hue": `var(${hue})`, "--avatar-hue-text": `var(${hue}-ink)` } as CSSProperties;
}
// The letter is the hue's -ink token in both modes, and Dark takes a larger share of the hue in the tile, so amber
// reads as amber. Every pair stays above 4.5:1 at any signal hue (scripts/check-contrast.mjs checks them).
const HUE_TILE =
  "bg-[color-mix(in_srgb,var(--avatar-hue)_16%,var(--kiln-panel))] text-[var(--avatar-hue-text)] dark:bg-[color-mix(in_srgb,var(--avatar-hue)_24%,var(--kiln-panel))]";

type Load = "loading" | "loaded" | "error";

export function Avatar({ name, src, icon, logo, size = "md", shape = "circle", status, className = "", style, ...rest }: AvatarProps) {
  const reduce = useReduceMotion();
  const s = SIZES[size];
  // Keyed by src, so a new photo starts over without an effect.
  const [load, setLoad] = useState<{ src?: string; state: Load }>({ src, state: "loading" });
  const state: Load = load.src === src ? load.state : "loading";
  const initial = name && logo == null ? Array.from(name.trim())[0]?.toUpperCase() : undefined;
  const cut = status ? `radial-gradient(circle at ${s.at}px ${s.at}px, transparent ${s.cut}px, #000 ${s.cut + 0.5}px)` : undefined;
  const label = rest["aria-label"] ?? (name ? (status ? `${name}, ${STATUS[status].label}` : name) : undefined);

  return (
    <span
      role={label ? "img" : undefined}
      aria-hidden={label ? undefined : true}
      {...rest}
      aria-label={label}
      className={`relative inline-flex shrink-0 select-none ${className}`}
      // Same radius as the face, so a background passed in className follows the shape (no square behind a photo).
      style={{ width: s.px, height: s.px, borderRadius: shape === "circle" ? 9999 : s.radius, ...style }}
    >
      <span
        className={`relative grid size-full place-items-center overflow-hidden font-medium leading-none ${
          logo != null ? "bg-white shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--kiln-shade)_8%,transparent)]" : initial ? HUE_TILE : "bg-tint text-ink-muted"
        } ${s.text}`}
        style={{ borderRadius: shape === "circle" ? 9999 : s.radius, maskImage: cut, WebkitMaskImage: cut, ...(initial ? hueStyle(name!) : null) }}
      >
        {logo != null ? (
          // flex, not grid: an <img> logo then fits the box by its own aspect ratio instead of overflowing it.
          <span className="flex items-center justify-center [&>img]:max-h-full [&>img]:max-w-full [&>svg]:size-full" style={{ width: s.logo, height: s.logo }}>
            {logo}
          </span>
        ) : initial ?? (
          <span className="grid place-items-center [&>svg]:size-full" style={{ width: s.glyph, height: s.glyph }}>
            {icon ?? <User strokeWidth={1.5} />}
          </span>
        )}
        {src && state !== "error" && (
          // eslint-disable-next-line @next/next/no-img-element -- a plain img keeps the component framework-free
          <img
            key={src}
            src={src}
            alt=""
            draggable={false}
            // A cached photo can finish before hydration, so check once it is in the DOM.
            ref={(el) => {
              if (el?.complete && el.naturalWidth > 0 && state === "loading") setLoad({ src, state: "loaded" });
            }}
            onLoad={() => setLoad({ src, state: "loaded" })}
            onError={() => setLoad({ src, state: "error" })}
            // A CSS transition, not motion: the photo can turn "loaded" in the same commit that mounts it.
            className={`absolute inset-0 size-full object-cover transition-[opacity,scale] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              state === "loaded" ? "scale-100 opacity-100" : "scale-[1.08] opacity-0 motion-reduce:scale-100"
            }`}
          />
        )}
      </span>
      {status && (
        <motion.span
          key={status}
          aria-hidden
          className={`absolute rounded-full ${STATUS[status].dot}`}
          style={{ width: s.dot, height: s.dot, left: s.at - s.dot / 2, top: s.at - s.dot / 2 }}
          initial={reduce ? { opacity: 0 } : { scale: 0 }}
          animate={reduce ? { opacity: 1 } : { scale: 1 }}
          transition={{ type: "spring", stiffness: 520, damping: 22 }}
        />
      )}
    </span>
  );
}

/** Every string the group writes itself. `{count}` and `{names}` are filled in. */
export const avatarGroupLabels = {
  people: "{count} people",
  person: "1 person",
  more: "{count} more",
  moreNames: "{count} more: {names}",
  andMore: "{names} and {count} more",
};

const fill = (template: string, values: Record<string, string | number>) => template.replace(/\{(\w+)\}/g, (match, key: string) => String(values[key] ?? match));

/** The dark name tag above a face. The face's own name already carries the text, so the tag is visual only. */
function NameTag({ title, meta, reduce }: { title: string; meta?: string; reduce: boolean }) {
  return (
    <motion.span
      aria-hidden
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 4, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={reduce ? { opacity: 0 } : { opacity: 0, y: 2, scale: 0.96, transition: { duration: 0.1 } }}
      transition={spring}
      className="pointer-events-none absolute bottom-[calc(100%+8px)] left-1/2 z-30 flex w-max max-w-[220px] -translate-x-1/2 origin-bottom flex-col rounded-control-xs bg-contrast px-2.5 py-1.5 text-start text-on-contrast shadow-resting"
    >
      <span className="text-caption font-medium leading-4">{title}</span>
      {meta && <span className="text-caption leading-4 text-[color-mix(in_srgb,var(--kiln-on-contrast)_64%,transparent)]">{meta}</span>}
    </motion.span>
  );
}

/**
 * Overlapping faces for the people on a page or a record, with a name tag on hover or focus and a count for the rest.
 * The faces are one Tab stop that the arrow keys walk; with `onPersonClick` and `onMoreClick` they are buttons.
 */
export function AvatarGroup({ people, size = "sm", max = 4, spread = true, onPersonClick, onMoreClick, labels, className = "", onKeyDown, onPointerEnter, onPointerLeave, onFocus, onBlur, ...rest }: AvatarGroupProps) {
  const reduce = useReduceMotion();
  const text = { ...avatarGroupLabels, ...labels };
  const [hot, setHot] = useState(false);
  const [tip, setTip] = useState<number | null>(null);
  const [focus, setFocus] = useState(0);
  const items = useRef<(HTMLElement | null)[]>([]);
  const px = SIZES[size].px;

  // A +1 chip would take the same room as the face it hides, so the group only folds people away two or more at a time.
  const shown = people.length > Math.max(1, max) + 1 ? people.slice(0, Math.max(1, max)) : people;
  const hidden = people.slice(shown.length);
  // Two people may share a name: the key adds how many earlier faces had the same one.
  const ids = shown.map((p) => p.id ?? p.name);
  const keyOf = (i: number) => `${ids[i]}\u0000${ids.slice(0, i).filter((x) => x === ids[i]).length}`;
  const slots = shown.length + (hidden.length > 0 ? 1 : 0);
  const active = Math.min(focus, slots - 1);
  // Faces overlap by 30 % of their size; hovering the group opens the overlap to a small gap.
  const fanned = spread && hot && !reduce;
  const step = fanned ? 2 : -Math.round(px * 0.3);
  const ring = px <= 24 ? 1.5 : 2;
  const listNames = (list: AvatarGroupPerson[]) => {
    const names = list.map((p) => p.name);
    return names.length <= 3 ? names.join(", ") : fill(text.andMore, { names: names.slice(0, 2).join(", "), count: names.length - 2 });
  };

  const keys = (e: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented) return;
    const k = e.key;
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    const forward = rtl ? "ArrowLeft" : "ArrowRight";
    const back = rtl ? "ArrowRight" : "ArrowLeft";
    const next = k === forward || k === "ArrowDown" ? active + 1 : k === back || k === "ArrowUp" ? active - 1 : k === "Home" ? 0 : k === "End" ? slots - 1 : null;
    if (next === null) {
      if (k === "Escape" && tip !== null) {
        e.preventDefault();
        setTip(null);
      }
      return;
    }
    e.preventDefault();
    const i = Math.min(slots - 1, Math.max(0, next));
    setFocus(i);
    items.current[i]?.focus();
  };

  const slot = (i: number, label: string, title: string, meta: string | undefined, body: ReactNode, onClick?: () => void) => {
    const Tagname = onClick ? motion.button : motion.span;
    const open = tip === i;
    return (
      <Tagname
        key={i < shown.length ? keyOf(i) : "\u0000more"}
        ref={(el: HTMLElement | null) => {
          items.current[i] = el;
        }}
        {...(onClick ? { type: "button" as const, onClick } : { role: "img" })}
        // Entering and leaving faces grow from and fold into zero width, so the others slide over.
        initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6, marginInlineStart: -px }}
        animate={{ opacity: 1, scale: 1, marginInlineStart: i === 0 ? 0 : step, y: open && fanned ? -2 : 0 }}
        exit={reduce ? { opacity: 0, transition: { duration: 0.1 } } : { opacity: 0, scale: 0.6, marginInlineStart: -px, transition: { duration: 0.2 } }}
        transition={spring}
        tabIndex={i === active ? 0 : -1}
        aria-label={label}
        onPointerEnter={() => setTip(i)}
        onPointerLeave={() => setTip((t) => (t === i ? null : t))}
        onFocus={() => {
          setFocus(i);
          setTip(i);
        }}
        onBlur={() => setTip((t) => (t === i ? null : t))}
        className={`relative block shrink-0 rounded-full ${onClick ? "cursor-pointer" : ""} outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page`}
        // Each face sits on the one before it, so the +N chip at the end is never covered.
        style={{ width: px, height: px, zIndex: open ? slots + 1 : i + 1 }}
      >
        {/* The panel-coloured ring: a disc behind the face, so it cuts the face underneath without a shadow. */}
        <span aria-hidden className="absolute -z-10 rounded-full bg-panel" style={{ inset: -ring }} />
        {body}
        {/* Dark: a 1 px hairline on each face (the +N chip has its own), so overlapping photos read as separate discs. */}
        {i < shown.length && <span aria-hidden className="pointer-events-none absolute inset-0 hidden rounded-full shadow-[inset_0_0_0_1px_var(--kiln-line)] dark:block" />}
        <AnimatePresence>{open && <NameTag title={title} meta={meta} reduce={reduce} />}</AnimatePresence>
      </Tagname>
    );
  };

  return (
    <div
      role="group"
      aria-label={people.length === 1 ? text.person : fill(text.people, { count: people.length })}
      {...rest}
      onKeyDown={keys}
      onPointerEnter={(e) => {
        onPointerEnter?.(e);
        setHot(true);
      }}
      onPointerLeave={(e) => {
        onPointerLeave?.(e);
        setHot(false);
      }}
      onFocus={(e) => {
        onFocus?.(e);
        setHot(true);
      }}
      onBlur={(e) => {
        onBlur?.(e);
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setHot(false);
      }}
      // Padding so the rings and the focus ring sit inside the box.
      className={`inline-flex items-center p-0.5 ${className}`}
    >
      <AnimatePresence initial={false}>
        {shown.map((p, i) =>
          slot(i, p.meta ? `${p.name}, ${p.meta}` : p.name, p.name, p.meta, <Avatar aria-hidden name={p.name} src={p.src} size={size} />, onPersonClick ? () => onPersonClick(p) : undefined)
        )}
        {hidden.length > 0 &&
          slot(
            shown.length,
            fill(text.moreNames, { count: hidden.length, names: hidden.map((p) => p.name).join(", ") }),
            fill(text.more, { count: hidden.length }),
            listNames(hidden),
            <span className={`grid size-full place-items-center rounded-full bg-tint font-medium leading-none tabular-nums text-ink-muted dark:shadow-[inset_0_0_0_1px_var(--kiln-line)] ${SIZES[size].count}`}>
              {px <= 24 && hidden.length > 9 ? "9+" : `+${hidden.length}`}
            </span>,
            onMoreClick ? () => onMoreClick(hidden) : undefined
          )}
      </AnimatePresence>
    </div>
  );
}
