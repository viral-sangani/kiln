/*!
 * Kiln · Porcelain · Button
 * Ported from UI Stacks (https://github.com/nazmijavier/uistacks), components/actions/button.tsx @ 71248f2.
 * Copyright (c) 2026 UI Stacks (Meya Lab). MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/motion/button/base.tsx @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: design tokens and theme utilities, the shared reduced-motion hook, motion tokens.
 * Also: a position utility in `className` (absolute, fixed or sticky) replaces the button's own `relative`; `ripple`
 * spreads a soft ripple from where the pointer pressed; a label can truncate, and a screen-reader-only one adds no gap;
 * `href` makes it a link; the chrome of beUI's Metallic button (components/motion/button/metallic.tsx) is its
 * `metallic` variant, mixed from Kiln's shade and glint tokens.
 */
"use client";

import { isValidElement, useLayoutEffect, useRef, type ComponentProps, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { useButtonMark, useEnterPress, useRipples, type Ripple } from "../../../../core/button-effects.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { easings } from "../../../../core/motion.js";
import { useSkin } from "../../../../core/skin.js";

/** `destructive` is the old name of `danger` and still works. */
export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger" | "metallic" | "destructive";
export type ButtonSize = "xs" | "sm" | "md" | "lg" | "xl";
export type ButtonShape = "pill" | "rounded";

type NativeButton = Omit<ComponentProps<"button">, "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd">;

export interface ButtonProps extends NativeButton {
  /** One Primary per view. Danger is for actions that delete or can't be undone. Metallic is a chrome rim for one
   *  premium call to action, such as an upgrade. */
  variant?: ButtonVariant;
  /** 28, 32, 36, 40 and 48 px tall. */
  size?: ButtonSize;
  /** Pill is fully round; Rounded keeps soft corners. */
  shape?: ButtonShape;
  /** Shows a spinner and ignores clicks while keeping the width. The spinner takes the leading icon's place, or covers the label when there is no icon. */
  loading?: boolean;
  /** Before the label. Sized for you: 16 px at XS and SM, 20 px from MD. */
  leadingIcon?: ReactNode;
  /** After the label, e.g. a chevron. */
  trailingIcon?: ReactNode;
  /** Keys after the label, e.g. ["⌘", "↵"]. */
  shortcut?: string[];
  /** A soft ripple spreads from where the pointer pressed. Off by default; skipped under reduced motion. */
  ripple?: boolean;
  /** Makes it a link that looks like a button, e.g. "/pricing". It renders an `<a>`: the ref and handlers get the
   *  anchor, and `disabled` or `loading` take the address away until they end. */
  href?: string;
  /** With `href`, where the link opens, e.g. "_blank". */
  target?: string;
  /** With `href`, the link's relationship, e.g. "noopener noreferrer". */
  rel?: string;
  /** With `href`, downloads the address instead of opening it, under this file name if one is given. */
  download?: boolean | string;
}

// A caller's absolute, fixed or sticky (in `className`) replaces the button's own `relative`.
const POSITIONED = /(?:^|\s)(?:absolute|fixed|sticky)(?=\s|$)/;

const SIZES: Record<ButtonSize, { box: string; round: string; icon: string; key: string }> = {
  xs: { box: "h-7 gap-1 px-2.5 text-caption leading-4", round: "rounded-control-xs", icon: "[&_svg]:size-4", key: "h-[18px] min-w-[18px] rounded-key" },
  sm: { box: "h-8 gap-1.5 px-3 text-label leading-[18px]", round: "rounded-control-sm", icon: "[&_svg]:size-4", key: "h-[18px] min-w-[18px] rounded-key" },
  md: { box: "h-9 gap-2 px-3.5 text-body leading-5", round: "rounded-control", icon: "[&_svg]:size-5", key: "h-5 min-w-5 rounded-chip" },
  lg: { box: "h-10 gap-2 px-4 text-body-lg leading-5", round: "rounded-control", icon: "[&_svg]:size-5", key: "h-5 min-w-5 rounded-chip" },
  xl: { box: "h-12 gap-2 px-5 text-lead leading-6", round: "rounded-control-lg", icon: "[&_svg]:size-5", key: "h-[22px] min-w-[22px] rounded-chip" },
};

// Hover and press tint a ::before layer that sits under the label, so every fill keeps its own colour.
const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "bg-[image:var(--kiln-button-primary-fill)] text-on-contrast shadow-button-primary before:bg-on-contrast hover:before:opacity-[0.08] active:before:opacity-[0.14]",
  secondary: "bg-panel text-ink shadow-button dark:bg-float after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:opacity-0 after:shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--kiln-ink)_18%,transparent)] dark:after:opacity-100 before:bg-ink hover:before:opacity-[0.04] active:before:opacity-[0.08]",
  // In Dark the drop shadows that lift Secondary don't show, so Outline loses its fill there and keeps only the line.
  outline:
    "bg-panel text-ink shadow-[0_0_0_1px_var(--kiln-line-soft)] before:bg-ink hover:before:opacity-[0.04] active:before:opacity-[0.08] dark:bg-transparent dark:shadow-[0_0_0_1px_var(--kiln-line)]",
  ghost: "text-ink before:bg-ink hover:before:opacity-[0.06] active:before:opacity-[0.1]",
  // A deeper mix of --kiln-critical keeps the white label at AA with Kiln's tokens: 5.7:1 in Light, 5.2:1 in Dark (scripts/check-contrast.mjs).
  danger:
    "bg-[color-mix(in_srgb,var(--kiln-critical)_85%,black)] text-white shadow-[0_0_0_1px_color-mix(in_srgb,var(--kiln-shade)_8%,transparent)] before:bg-black hover:before:opacity-[0.08] active:before:opacity-[0.16] dark:bg-[color-mix(in_srgb,var(--kiln-critical)_72%,black)]",
  // The chrome layers (Chrome below) draw the rim and the face; the button itself is a quiet lifted shape.
  metallic: "group group/metallic overflow-hidden text-ink shadow-button",
  destructive: "",
};

const mix = (shade: number) => `color-mix(in srgb, var(--kiln-shade) ${shade}%, var(--kiln-glint))`;
// Dark and bright bands alternate like polished metal catching a room's light.
const CHROME = `linear-gradient(105deg, var(--kiln-shade) 0%, ${mix(55)} 14%, var(--kiln-glint) 26%, ${mix(68)} 38%, var(--kiln-shade) 50%, ${mix(36)} 64%, var(--kiln-glint) 75%, ${mix(75)} 87%, var(--kiln-shade) 100%)`;

// One eight-second round trip. A stable callback ref keeps the rim moving across renders and stops it on removal.
function drift(node: HTMLSpanElement | null) {
  const animation = node?.animate?.(
    { transform: ["translateX(0%)", "translateX(13%)"] },
    { duration: 4000, direction: "alternate", iterations: Infinity, easing: `cubic-bezier(${easings.inOut})` },
  );
  return () => animation?.cancel();
}

/** Metallic's rim, which drifts slowly, the sweep of light on hover, and the face, all behind the label. */
function Chrome({ still, round }: { still: boolean; round: string }) {
  return (
    <>
      <span
        ref={still ? undefined : drift}
        aria-hidden="true"
        className={`pointer-events-none absolute inset-y-0 -left-[18%] -z-30 w-[136%] ${round}`}
        style={{ backgroundImage: CHROME }}
      />
      {/* Only transition into hover. Both ends of the sweep are off the button, so it resets unseen on leave. */}
      {!still && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 -left-[58%] -z-20 w-[52%] -skew-x-12 bg-[linear-gradient(90deg,transparent,color-mix(in_srgb,var(--kiln-glint)_50%,transparent)_48%,transparent)] opacity-50 blur-[3px] mix-blend-screen motion-safe:group-hover/metallic:translate-x-[310%] group-hover/metallic:transition-transform group-hover/metallic:duration-[900ms] group-hover/metallic:ease-glide"
        />
      )}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-[2px] -z-10 bg-panel shadow-[inset_0_1px_0_color-mix(in_srgb,var(--kiln-glint)_28%,transparent),inset_0_-1px_0_color-mix(in_srgb,var(--kiln-shade)_16%,transparent)] transition-colors duration-150 group-hover/metallic:bg-[color-mix(in_srgb,var(--kiln-ink)_4%,var(--kiln-panel))] group-active/metallic:bg-[color-mix(in_srgb,var(--kiln-ink)_8%,var(--kiln-panel))] dark:bg-float dark:group-hover/metallic:bg-[color-mix(in_srgb,var(--kiln-ink)_6%,var(--kiln-float))] ${round}`}
      />
    </>
  );
}

function RippleWave({ wave, done }: { wave: Ripple; done: (id: number) => void }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const animation = ref.current?.animate?.(
      { transform: ["scale(0.05)", "scale(1)"], opacity: [0.24, 0] },
      { duration: 800, easing: `cubic-bezier(${easings.out})` },
    );
    if (!animation) {
      const timer = setTimeout(() => done(wave.id), 800);
      return () => clearTimeout(timer);
    }
    animation.onfinish = () => done(wave.id);
    return () => animation.cancel();
  }, [wave, done]);
  return (
    <span
      ref={ref}
      className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-current opacity-0"
      style={{ left: wave.x, top: wave.y, width: wave.size, height: wave.size }}
    />
  );
}

function Spinner({ reduce }: { reduce: boolean }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden
      className={`size-5 ${reduce ? "animate-pulse [animation-duration:1.4s]" : "motion-safe:animate-spin motion-safe:[animation-duration:0.75s]"}`}
    >
      <circle cx="10" cy="10" r="7.25" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2" />
      <path d="M17.25 10A7.25 7.25 0 0 0 10 2.75" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function Button({
  variant: variantProp = "primary",
  size = "md",
  shape = "pill",
  loading = false,
  leadingIcon,
  trailingIcon,
  shortcut,
  ripple = false,
  type = "button",
  disabled,
  href,
  target,
  rel,
  download,
  onClick,
  onPointerDown,
  children,
  className = "",
  ...rest
}: ButtonProps) {
  const variant = variantProp === "destructive" ? "danger" : variantProp;
  const reduce = useReduceMotion();
  // A theme that draws its material (Liquid Glass) puts it here; it then answers the press itself.
  const skin = useSkin("button", variant, disabled || loading);
  const [ripples, spawnRipple, dropRipple] = useRipples(ripple && !reduce);
  const mark = useButtonMark(loading, reduce, "spinner");
  const s = SIZES[size];
  // Text for screen readers alone is out of flow: it needs no label box, so it adds no gap beside the icon.
  const unseen = isValidElement<{ className?: string }>(children) && /(?:^|\s)sr-only(?=\s|$)/.test(children.props.className ?? "");
  const hasLabel = !unseen && children !== undefined && children !== null && children !== false && children !== "";
  const round = shape === "pill" ? "rounded-full" : s.round;
  const isLink = href !== undefined;
  const inactive = Boolean(disabled) || loading;
  const keyboard = useEnterPress(!reduce && !skin && !inactive, rest);
  const press = keyboard
    ? "transition-[box-shadow,color,opacity,scale] ease-glide motion-safe:active:scale-[0.97] motion-safe:data-[kiln-enter]:scale-[0.97]"
    : "transition-[box-shadow,color,opacity]";

  const shared = {
    ...skin?.host,
    ...keyboard,
    "aria-busy": loading || rest["aria-busy"] || undefined,
    "data-loading": loading || undefined,
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
      if (!inactive) spawnRipple(e);
      onPointerDown?.(e);
    },
    className: `${POSITIONED.test(className) ? "" : "relative "}isolate inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap font-medium tracking-[-0.006em] outline-none before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-[inherit] before:opacity-0 before:transition-opacity before:duration-150 focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page disabled:pointer-events-none disabled:opacity-[0.45] aria-disabled:pointer-events-none aria-disabled:opacity-[0.45] data-[loading]:pointer-events-none ${press} ${s.box} ${round} ${VARIANTS[variant]} ${className}`,
  };

  // A loading button keeps the label in flow. The spinner shares the leading icon's cell or covers the whole label.
  const spinner = mark && (
    <span ref={mark} aria-hidden className={`pointer-events-none grid place-items-center ${leadingIcon ? "" : `absolute inset-0 ${s.icon}`}`}>
      <Spinner reduce={reduce} />
    </span>
  );
  const content = (
    <>
      {variant === "metallic" && <Chrome still={reduce} round={round} />}
      {skin?.layer}
      {ripples.length > 0 && (
        <span aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit]">
          {ripples.map((r) => (
            <RippleWave key={r.id} wave={r} done={dropRipple} />
          ))}
        </span>
      )}
      {leadingIcon && (
        <span className={`grid shrink-0 place-items-center [&>*]:[grid-area:1/1] ${s.icon}`}>
          <span className={`grid place-items-center transition-[opacity,scale] duration-200 ease-glide ${loading ? "opacity-0" : ""} ${loading && !reduce ? "motion-safe:scale-50" : ""}`}>
            {skin?.swap && !reduce ? skin.swap(leadingIcon) : leadingIcon}
          </span>
          {spinner}
        </span>
      )}
      {/* An icon-only button has no label box: an empty one would still take the gap and push the icon off centre. */}
      {hasLabel || trailingIcon || (shortcut && shortcut.length > 0) ? (
        <span
          // min-w-0, so a label given `truncate` shortens inside a narrow button instead of spilling out of it.
          className={`inline-flex min-w-0 items-center gap-[inherit] transition-opacity duration-150 ${loading && !leadingIcon ? "opacity-0" : ""}`}
        >
          {skin?.swap && !reduce ? skin.swap(children) : children}
          {trailingIcon && <span className={`grid shrink-0 place-items-center ${s.icon}`}>{trailingIcon}</span>}
          {shortcut && shortcut.length > 0 && (
            <kbd dir="ltr" className="inline-flex items-center gap-1 font-sans">
              {/* The key glyph is a 75% tint of the label and the chip a light wash of it (the wash reads the tinted colour, so 18% lands near 14%): 5:1 or better on the neutral fills. */}
              {shortcut.map((k, i) => (
                <kbd
                  key={`${k}-${i}`}
                  className={`grid place-items-center bg-[color-mix(in_srgb,currentColor_18%,transparent)] px-1 font-sans text-caption font-medium leading-4 text-[color-mix(in_srgb,currentColor_75%,transparent)] ${s.key}`}
                >
                  {k}
                </kbd>
              ))}
            </kbd>
          )}
        </span>
      ) : unseen ? (
        children
      ) : null}
      {!leadingIcon && spinner}
    </>
  );

  if (isLink) {
    // A link can't be disabled: while disabled or loading it loses its address, so it can't be followed or focused.
    const anchor = { ...rest, ...shared } as unknown as ComponentProps<"a">;
    return (
      <a
        {...anchor}
        href={inactive ? undefined : href}
        target={target}
        rel={rel}
        download={download}
        aria-disabled={disabled || undefined}
        onClick={(e: MouseEvent<HTMLAnchorElement>) => {
          if (inactive) return e.preventDefault();
          (onClick as ((event: MouseEvent<HTMLAnchorElement>) => void) | undefined)?.(e);
        }}
      >
        {content}
      </a>
    );
  }

  return (
    <button
      {...rest}
      {...shared}
      type={type}
      disabled={disabled}
      onClick={(e) => {
        if (loading) return e.preventDefault();
        onClick?.(e);
      }}
    >
      {content}
    </button>
  );
}
