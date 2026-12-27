# Site footer

Liquid Glass theme · Blocks · block · ported from Arc (MIT)

A website footer with link columns, a newsletter signup, legal and social links and a system status.

```tsx
import { SiteFooter } from "@kilnui/react/glass/blocks";
```

Search words: footer, page footer, sitemap links, newsletter footer, marketing footer, copyright, status link.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { SegmentedControl } from "@kilnui/react/glass";
import {
  SiteFooter,
  type SiteFooterColumn,
  type SiteFooterLink,
  type SiteFooterVariant,
} from "@kilnui/react/glass/blocks";
import { NotebookPen, Rss } from "lucide-react";
import { useState } from "react";

/** Stands in for a network call: resolves after `ms`. Nothing is sent anywhere. */
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// ─── Site footer ────────────────────────────────────────────────────────────────────────────────
const FOOTER_COLUMNS: SiteFooterColumn[] = [
  { title: "Product", links: [{ label: "Inbox", href: "/product/inbox" }, { label: "Planner", href: "/product/planner" }, { label: "Automations", href: "/product/automations" }, { label: "Pricing", href: "/pricing" }] },
  { title: "Resources", links: [{ label: "Guides", href: "/guides" }, { label: "Changelog", href: "/changelog" }, { label: "Help center", href: "/help" }, { label: "API docs", href: "https://docs.fieldnote.example", external: true }] },
  { title: "Company", links: [{ label: "About", href: "/about" }, { label: "Customers", href: "/customers" }, { label: "Careers", href: "/careers" }, { label: "Contact", href: "/contact" }] },
];

const FOOTER_LEGAL: SiteFooterLink[] = [
  { label: "Privacy", href: "/privacy" },
  { label: "Terms", href: "/terms" },
  { label: "Cookies", href: "/cookies" },
];

const FOOTER_SOCIALS: SiteFooterLink[] = [
  { label: "GitHub", href: "https://github.example/fieldnote", external: true },
  { label: "LinkedIn", href: "https://linkedin.example/fieldnote", external: true },
  { label: "RSS feed", href: "/changelog.rss", icon: <Rss /> },
];

const FOOTER_VARIANTS = [
  { value: "columns", label: "Columns" },
  { value: "minimal", label: "Minimal" },
  { value: "wordmark", label: "Wordmark" },
];

export default function SiteFooterDemo() {
  const [variant, setVariant] = useState<SiteFooterVariant>("columns");
  const [opened, setOpened] = useState("");
  return (
    <div className="flex w-full flex-col gap-3">
      <SegmentedControl className="self-start" aria-label="Footer layout" size="sm" options={FOOTER_VARIANTS} value={variant} onValueChange={(next) => setVariant(next as SiteFooterVariant)} />
      <div className="overflow-hidden rounded-panel shadow-[inset_0_0_0_1px_var(--kiln-line)]">
        <SiteFooter
          variant={variant}
          brand={{ name: "Fieldnote", href: "/", mark: <NotebookPen className="size-5" /> }}
          tagline="Notes, plans and requests for teams that ship."
          columns={FOOTER_COLUMNS}
          legal={FOOTER_LEGAL}
          socials={FOOTER_SOCIALS}
          newsletter={{
            title: "Get the monthly release notes",
            description: "One email a month. Unsubscribe anytime.",
            placeholder: "you@company.com",
            onSubscribe: () => wait(900),
          }}
          status={{ label: "All systems normal", tone: "success", href: "https://status.fieldnote.example" }}
          year={2026}
          onNavigate={(link, event) => {
            event.preventDefault();
            setOpened(link.label);
          }}
          className="border-t-0"
        />
      </div>
      <p role="status" className="m-0 min-h-5 px-1 text-label leading-5 text-ink-muted">
        {opened && `Opened ${opened}`}
      </p>
    </div>
  );
}
```

## API

### SiteFooter

A website footer in three layouts: brand, newsletter signup and link columns; one quiet pair of rows; and columns
that close on your name set large, cropped by the bottom edge and fading into the page. It ends in the copyright,
legal links, a system status and social links.

`SiteFooter(props: SiteFooterProps)`. Defaults: `variant = "columns"`, `columns = []`, `legal = []`, `socials = []`, `headingLevel = 2`, `className = ""`.

```ts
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
```

### Types

```ts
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
```

Live demo: https://kiln.sidemaxx.ing/glass/blocks/site-footer. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/site-footer.tsx`.
