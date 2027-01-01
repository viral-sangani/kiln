/*!
 * Kiln · Porcelain · Site footer
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/blocks/site-footer/site-footer.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: token utilities and container queries instead of the CSS module; Kiln's Input and Button in the
 * newsletter row; the "logo" layout becomes "wordmark", your brand name (or your own mark) set large, cropped and
 * fading, in place of Arc's arch in its brand gradient; no sample brand, links or copy as defaults; socials can be
 * icons; heading level and copyright are props; the shared reduced-motion hook and motion tokens.
 */
"use client";

import { useId, useState, type ComponentProps, type ElementType, type SubmitEvent, type MouseEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Check } from "lucide-react";
import { durations, easings } from "../../../core/motion.js";
import { looksLikeEmail } from "../../../core/panelo-blocks.js";
import { SiteLink } from "../../../core/site-blocks.js";
import { fillLabel } from "../../../core/controls.js";
import { useReduceMotion } from "../../../core/use-reduce-motion.js";
import { Button } from "../components/actions/button.js";
import { Input } from "../components/text-entry/input.js";

export type SiteFooterVariant = "columns" | "minimal" | "wordmark";

export interface SiteFooterLink {
  /** e.g. "Changelog". Also the accessible name of an icon-only social link. */
  label: string;
  /** e.g. "/changelog". Without one the link is a button that only calls `onNavigate`. */
  href?: string;
  /** Opens in a new tab and shows an outward arrow. */
  external?: boolean;
  /** In `socials`, a 16 px glyph shown instead of the label, e.g. `<Github />`. */
  icon?: ReactNode;
}

export interface SiteFooterColumn {
  /** e.g. "Product". */
  title: string;
  /** e.g. Features, Pricing, Changelog. */
  links: SiteFooterLink[];
}

export interface SiteFooterNewsletter {
  /** e.g. "Get the monthly release notes". */
  title?: string;
  /** One line under the field, e.g. "One email a month. Unsubscribe anytime." */
  description?: string;
  /** e.g. "you@company.com". */
  placeholder?: string;
  /** e.g. "Subscribe". */
  buttonLabel?: string;
  /** Called with a valid address. Reject to show an error; resolve to show the subscribed state. */
  onSubscribe?: (email: string) => void | Promise<void>;
}

export interface SiteFooterStatus {
  /** e.g. "All systems normal". */
  label: string;
  /** The dot's colour: success (default), warning or danger. */
  tone?: "success" | "warning" | "danger";
  /** e.g. "https://status.example.com". */
  href?: string;
}

export interface SiteFooterBrand {
  /** e.g. "Fieldnote". Also the copyright holder and, in the wordmark layout, the large closing word. */
  name: string;
  /** e.g. "/". */
  href?: string;
  /** Your logo before the name, e.g. `<Logo className="size-5" />`. */
  mark?: ReactNode;
}

/** Every word the footer writes itself, for translation. */
export interface SiteFooterLabels {
  /** Read after an external link's text: "(opens in a new tab)". */
  opensInNewTab: string;
  /** Names an icon-only external link: "{label} (opens in a new tab)". */
  externalIconLink: string;
  /** Names the newsletter's field: "Email address". */
  email: string;
  /** When the field is empty: "Enter your email address". */
  emailRequired: string;
  /** When the address doesn't look like one: "That email doesn't look right". */
  emailInvalid: string;
  /** When `onSubscribe` rejects: "We couldn't subscribe you. Try again in a moment". */
  subscribeFailed: string;
  /** The button once it worked: "Subscribed". */
  subscribed: string;
  /** Shown and announced once it worked: "Check {email} to confirm". */
  confirm: string;
  /** Names the social links: "Social". */
  social: string;
  /** Names the link columns: "Footer". */
  footer: string;
  /** Names the legal links: "Legal". */
  legal: string;
}

const DEFAULT_LABELS: SiteFooterLabels = {
  opensInNewTab: "(opens in a new tab)",
  externalIconLink: "{label} (opens in a new tab)",
  email: "Email address",
  emailRequired: "Enter your email address",
  emailInvalid: "That email doesn't look right",
  subscribeFailed: "We couldn't subscribe you. Try again in a moment",
  subscribed: "Subscribed",
  confirm: "Check {email} to confirm",
  social: "Social",
  footer: "Footer",
  legal: "Legal",
};

export interface SiteFooterProps extends Omit<ComponentProps<"footer">, "children"> {
  /** "columns": brand, newsletter and link columns. "minimal": two quiet rows. "wordmark": columns that close on your name set large. */
  variant?: SiteFooterVariant;
  /** e.g. `{ name: "Fieldnote", href: "/", mark: <Logo /> }`. */
  brand: SiteFooterBrand;
  /** One short line under the brand, e.g. "Field notes for teams that ship.". */
  tagline?: string;
  /** Link columns, e.g. Product, Resources, Company. */
  columns?: SiteFooterColumn[];
  /** The minimal layout's row of links. Defaults to the first link of each column and the first two legal links. */
  links?: SiteFooterLink[];
  /** Small links beside the copyright, e.g. Privacy and Terms. */
  legal?: SiteFooterLink[];
  /** e.g. `[{ label: "GitHub", href: "…", external: true, icon: <Github /> }]`. */
  socials?: SiteFooterLink[];
  /** A newsletter signup in the columns layout. Leave out or pass null to hide it. */
  newsletter?: SiteFooterNewsletter | null;
  /** A system status link with a coloured dot. Leave out or pass null to hide it. */
  status?: SiteFooterStatus | null;
  /** The year in the copyright line. Pass it from your build or server; without it the line has no year, as the block never reads the clock. */
  year?: number;
  /** Replaces the whole copyright line, e.g. "© 2026 Fieldnote Labs, Inc.". */
  copyright?: ReactNode;
  /** In the wordmark layout, your own mark drawn large instead of the brand name, e.g. an SVG. */
  wordmark?: ReactNode;
  /** Called for every link. Call `event.preventDefault()` to route in your app. */
  onNavigate?: (link: SiteFooterLink, event: MouseEvent<HTMLElement>) => void;
  /** Level of the column and newsletter headings (default 2). */
  headingLevel?: 2 | 3 | 4;
  /** Replaces the words the footer writes itself, e.g. `{ legal: "Rechtliches" }`. */
  labels?: Partial<SiteFooterLabels>;
}

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";
const linkBase = `group/link inline-flex items-center rounded-mini py-0.5 text-start text-body leading-5 text-ink-muted transition-colors duration-150 hover:text-ink motion-reduce:transition-none ${focusRing}`;
const linkLook = `${linkBase} gap-[3px]`;
const TONES: Record<NonNullable<SiteFooterStatus["tone"]>, string> = {
  success: "bg-positive shadow-[0_0_0_3px_color-mix(in_srgb,var(--kiln-positive)_18%,transparent)]",
  warning: "bg-caution shadow-[0_0_0_3px_color-mix(in_srgb,var(--kiln-caution)_18%,transparent)]",
  danger: "bg-critical shadow-[0_0_0_3px_color-mix(in_srgb,var(--kiln-critical)_18%,transparent)]",
};
const COLUMN_GRID = ["", "@min-[521px]:grid-cols-1", "@min-[521px]:grid-cols-2", "@min-[521px]:grid-cols-3", "@min-[521px]:grid-cols-4"];

function FooterLink({
  link,
  onNavigate,
  className = linkLook,
  icon = false,
  t,
}: {
  link: SiteFooterLink;
  onNavigate?: SiteFooterProps["onNavigate"];
  className?: string;
  icon?: boolean;
  t: SiteFooterLabels;
}) {
  const onlyIcon = icon && !!link.icon;
  return (
    <SiteLink
      href={link.href}
      external={link.external}
      aria-label={onlyIcon ? (link.external ? fillLabel(t.externalIconLink, { label: link.label }) : link.label) : undefined}
      onClick={(event) => onNavigate?.(link, event)}
      className={onlyIcon ? `inline-grid size-7 place-items-center rounded-full text-ink-muted transition-colors hover:bg-ink/[0.06] hover:text-ink [&_svg]:size-4 ${focusRing}` : className}
    >
      {onlyIcon ? (
        link.icon
      ) : (
        <>
          {link.label}
          {link.external && (
            <>
              <ArrowUpRight aria-hidden size={13} strokeWidth={2} className="text-ink-faint transition-transform duration-150 motion-safe:group-hover/link:-translate-y-px motion-safe:group-hover/link:translate-x-px rtl:-scale-x-100 rtl:motion-safe:group-hover/link:-translate-x-px" />
              <span className="sr-only"> {t.opensInNewTab}</span>
            </>
          )}
        </>
      )}
    </SiteLink>
  );
}

/** An email signup that validates in place, keeps its width while the button turns into a check, and confirms without a toast. */
function Newsletter({
  title,
  description,
  placeholder = "you@example.com",
  buttonLabel = "Subscribe",
  onSubscribe,
  heading: Heading,
  t,
}: SiteFooterNewsletter & { heading: ElementType; t: SiteFooterLabels }) {
  const id = useId();
  const reduce = useReduceMotion();
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const validate = (value: string) => (!value.trim() ? t.emailRequired : looksLikeEmail(value) ? null : t.emailInvalid);

  const submit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (state !== "idle") return;
    setTouched(true);
    const problem = validate(email);
    setError(problem);
    if (problem) return;
    setState("loading");
    try {
      await onSubscribe?.(email.trim());
      setState("done");
    } catch {
      setState("idle");
      setError(t.subscribeFailed);
    }
  };

  const done = state === "done";
  const confirm = fillLabel(t.confirm, { email: email.trim() });
  return (
    <form onSubmit={submit} noValidate aria-labelledby={title ? `${id}-title` : undefined} className="mt-5 grid max-w-[400px] gap-2 @max-[520px]:max-w-none">
      {title && (
        <Heading id={`${id}-title`} className="m-0 text-body font-medium leading-5 text-ink">
          {title}
        </Heading>
      )}
      <Input
        type="email"
        inputMode="email"
        autoComplete="email"
        aria-label={t.email}
        size="lg"
        placeholder={placeholder}
        value={email}
        readOnly={state !== "idle"}
        error={error ?? undefined}
        hint={done ? confirm : description}
        onValueChange={(value) => {
          setEmail(value);
          if (touched) setError(validate(value));
        }}
        onBlur={() => {
          if (!email) return;
          setTouched(true);
          setError(validate(email));
        }}
        trailing={
          <Button type="submit" size="sm" variant="primary" loading={state === "loading"} aria-disabled={done || undefined} className="-me-2 overflow-hidden">
            <AnimatePresence initial={false} mode="popLayout">
              <motion.span
                key={done ? "done" : "idle"}
                className="inline-flex items-center gap-1.5"
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -8 }}
                transition={{ duration: reduce ? 0 : durations.base, ease: easings.out }}
              >
                {done ? (
                  <>
                    <Check aria-hidden size={15} strokeWidth={2.25} />
                    {t.subscribed}
                  </>
                ) : (
                  buttonLabel
                )}
              </motion.span>
            </AnimatePresence>
          </Button>
        }
      />
      <span role="status" className="sr-only">
        {done ? confirm : ""}
      </span>
    </form>
  );
}

/**
 * A website footer in three layouts: brand, newsletter signup and link columns; one quiet pair of rows; and columns
 * that close on your name set large, cropped by the bottom edge and fading into the page. It ends in the copyright,
 * legal links, a system status and social links.
 */
export function SiteFooter({
  variant = "columns",
  brand,
  tagline,
  columns = [],
  links,
  legal = [],
  socials = [],
  newsletter,
  status,
  year,
  copyright,
  wordmark,
  onNavigate,
  headingLevel = 2,
  labels,
  className = "",
  ...rest
}: SiteFooterProps) {
  const t = { ...DEFAULT_LABELS, ...labels };
  const reduce = useReduceMotion();
  const Heading = `h${headingLevel}` as ElementType;

  const brandRow = (
    <span className="inline-flex min-w-0 items-center gap-2 [&_svg]:shrink-0">
      {brand.mark}
      <FooterLink link={{ label: brand.name, href: brand.href }} onNavigate={onNavigate} t={t} className={`rounded-mini text-body-lg font-medium leading-6 text-ink ${focusRing}`} />
    </span>
  );
  const yearText = year === undefined ? "" : `${year} `;
  const copyrightNode = <span className="text-body leading-5 text-ink-faint">{copyright ?? `© ${yearText}${brand.name}`}</span>;
  const statusRow = status && (
    <SiteLink href={status.href} onClick={(event) => onNavigate?.({ label: status.label, href: status.href }, event)} className={`${linkBase} gap-2`}>
      <span aria-hidden className={`size-[7px] shrink-0 rounded-full ${TONES[status.tone ?? "success"]}`} />
      {status.label}
    </SiteLink>
  );
  const socialNode = socials.length > 0 && (
    <ul aria-label={t.social} className="m-0 flex list-none flex-wrap items-center gap-x-4 gap-y-1 p-0">
      {socials.map((link) => (
        <li key={link.label} className="flex">
          <FooterLink link={link} onNavigate={onNavigate} icon t={t} />
        </li>
      ))}
    </ul>
  );
  const endGroup = (statusRow || socialNode) && (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
      {statusRow}
      {socialNode}
    </div>
  );

  if (variant === "minimal") {
    const rowLinks = links ?? columns.flatMap((column) => column.links.slice(0, 1)).concat(legal.slice(0, 2));
    return (
      <footer {...rest} className={`@container relative overflow-hidden border-t border-line bg-page kiln-glass-panel px-6 pb-6 pt-8 text-ink ${className}`}>
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          {brandRow}
          {rowLinks.length > 0 && (
            <nav aria-label={t.footer}>
              <ul className="m-0 flex list-none flex-wrap items-center gap-x-4 gap-y-1 p-0">
                {rowLinks.map((link) => (
                  <li key={link.label} className="flex">
                    <FooterLink link={link} onNavigate={onNavigate} t={t} />
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </div>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-line-soft pt-5">
          <span className="text-body leading-5 text-ink-faint">
            {copyright ?? `© ${yearText}${brand.name}.`}
            {!copyright && tagline ? ` ${tagline}` : ""}
          </span>
          {endGroup}
        </div>
      </footer>
    );
  }

  return (
    <footer {...rest} className={`@container relative overflow-hidden border-t border-line bg-page kiln-glass-panel px-6 pt-12 text-ink ${variant === "wordmark" ? "pb-0" : "pb-6"} ${className}`}>
      <div className={`grid grid-cols-1 gap-10 ${columns.length ? "@min-[761px]:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] @min-[761px]:gap-12" : ""}`}>
        <div className="grid min-w-0 content-start gap-3">
          {brandRow}
          {tagline && <p className="m-0 max-w-[320px] text-body leading-[22px] text-ink-muted">{tagline}</p>}
          {newsletter && variant === "columns" && <Newsletter {...newsletter} heading={Heading} t={t} />}
        </div>
        {columns.length > 0 && (
          <nav aria-label={t.footer} className={`grid grid-cols-2 gap-x-4 gap-y-8 @min-[521px]:gap-6 ${COLUMN_GRID[Math.min(columns.length, 4)]}`}>
            {columns.map((column) => (
              <div key={column.title} className="min-w-0 @max-[521px]:last:odd:col-span-full @max-[521px]:last:odd:[&>ul]:grid-cols-2 @max-[521px]:last:odd:[&>ul]:gap-x-4">
                <Heading className="m-0 mb-3 text-body font-medium leading-5 text-ink">{column.title}</Heading>
                <ul className="m-0 grid list-none gap-2 p-0">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <FooterLink link={link} onNavigate={onNavigate} t={t} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        )}
      </div>

      <div className="mt-12 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-line-soft pt-5 @max-[520px]:flex-col @max-[520px]:items-start">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {copyrightNode}
          {legal.length > 0 && (
            <ul aria-label={t.legal} className="m-0 flex list-none flex-wrap items-center gap-x-4 gap-y-1 p-0">
              {legal.map((link) => (
                <li key={link.label} className="flex">
                  <FooterLink link={link} onNavigate={onNavigate} t={t} />
                </li>
              ))}
            </ul>
          )}
        </div>
        {endGroup}
      </div>

      {variant === "wordmark" && (
        // The closing word: oversized, cropped by the footer's bottom edge and fading toward it.
        <motion.div
          aria-hidden
          initial={reduce ? false : { opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: reduce ? 0 : 0.9, ease: easings.out }}
          className="pointer-events-none -mx-6 mt-10 select-none overflow-hidden [mask-image:linear-gradient(to_bottom,black_18%,transparent_96%)]"
        >
          {wordmark ? (
            <div className="px-6 text-ink [&_svg]:block [&_svg]:h-auto [&_svg]:w-full">{wordmark}</div>
          ) : (
            <p className="m-0 h-[0.62em] whitespace-nowrap text-center text-[clamp(64px,21cqw,280px)] font-semibold leading-[0.8] tracking-[-0.05em] text-ink">{brand.name}</p>
          )}
        </motion.div>
      )}
    </footer>
  );
}
