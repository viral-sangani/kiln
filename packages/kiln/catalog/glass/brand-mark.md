# Brand mark

Liquid Glass theme · Data display · recipe · ported from UI Stacks (MIT)

Shows a company or tool's logo from your own set, and a neutral letter tile when you haven't added one.

```tsx
import { BrandLogoProvider, BrandMark, useBrandLogo } from "@kilnui/react/glass";
```

Search words: logo, company logo, integration icon, app icon, brand, letter tile.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Badge, BrandLogoProvider, BrandMark, Button } from "@kilnui/react/glass";
import { useState } from "react";

/** The card most of these demos sit on, the way they would in an app. */
const panel = "w-full rounded-panel bg-panel p-4 shadow-resting";

// ─── Brand mark ─────────────────────────────────────────────────────────────────────────────────
/** Invented marks for invented companies. Drawn in currentColor, so they follow the tile's ink. */
function QuillbaseMark({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="currentColor" aria-hidden>
      <path d="M13.6 2.2C8.9 2.6 5.3 5.9 4.1 10.7L3 13.8l1.1-.3 1.2-2.6c2.2-.2 4-1.3 5.2-3.1-.9.2-1.9.1-2.7-.3 1.7-.3 2.9-1.2 3.7-2.6-.8.1-1.6 0-2.3-.3 1.6-.4 2.7-1.2 3.4-2.4Z" />
    </svg>
  );
}

function FerncrestMark({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="currentColor" aria-hidden>
      <path d="M8 1.5 14.5 13.5h-13L8 1.5Zm0 4.2L4.9 11.5h6.2L8 5.7Z" fillRule="evenodd" />
    </svg>
  );
}

const APPS = [
  { name: "Larkspur Mail", about: "Sends invoices and payment reminders" },
  { name: "Quillbase Docs", about: "Attaches signed contracts to invoices" },
  { name: "Ferncrest Pay", about: "Takes card and bank payments" },
  { name: "Mossgate CRM", about: "Keeps clients and contacts in sync" },
];

export default function BrandMarkDemo() {
  const [connected, setConnected] = useState<Record<string, boolean>>({ "Larkspur Mail": true, "Ferncrest Pay": true });
  return (
    // The provider is how an app registers its logos once; Quillbase finds its mark here, Ferncrest passes one directly,
    // and the other two fall back to a letter tile.
    <BrandLogoProvider logos={{ "Quillbase Docs": (size) => <QuillbaseMark size={size} /> }}>
      <div className={panel}>
        <p className="text-body font-medium leading-5 text-ink">Connected apps</p>
        <ul className="mt-1 divide-y divide-line">
          {APPS.map((app) => {
            const on = Boolean(connected[app.name]);
            return (
              <li key={app.name} className="flex items-center gap-3 py-2.5">
                <BrandMark
                  name={app.name}
                  variant="tile"
                  size={20}
                  logo={app.name === "Ferncrest Pay" ? <FerncrestMark size={20} /> : undefined}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
                    <span className="text-body leading-5 text-ink">{app.name}</span>
                    {on && (
                      <Badge tone="success" size="sm" dot>
                        Connected
                      </Badge>
                    )}
                  </div>
                  <p className="mt-0.5 text-caption leading-4 text-ink-muted">{app.about}</p>
                </div>
                <Button
                  size="xs"
                  variant={on ? "ghost" : "secondary"}
                  aria-label={`${on ? "Disconnect" : "Connect"} ${app.name}`}
                  onClick={() => setConnected((all) => ({ ...all, [app.name]: !on }))}
                >
                  {on ? "Disconnect" : "Connect"}
                </Button>
              </li>
            );
          })}
        </ul>
        <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 border-t border-line pt-3 text-caption leading-4 text-ink-muted">
          <BrandMark name="Mossgate CRM" size={14} />
          <span className="text-ink">Mossgate CRM</span>
          <span>Synced 5 min ago</span>
        </p>
      </div>
    </BrandLogoProvider>
  );
}
```

## API

### BrandLogoProvider

`inherit` (default true) adds to the logos of an outer provider; false starts from none.

`BrandLogoProvider(props: { logos: BrandLogoMap; inherit?: boolean; children: ReactNode })`. Defaults: `inherit = true`.

### BrandMark

`BrandMark(props: BrandMarkProps)`. Defaults: `size = 16`, `variant = "glyph"`, `round = false`, `decorative = true`, `className = ""`.

```ts
export interface BrandMarkProps extends Omit<ComponentProps<"span">, "children"> {
  /** The brand, e.g. "Stripe". Also the accessible name when `decorative` is false. */
  name: string;
  /** Your logo for this brand. Overrides the provider. */
  logo?: ReactNode;
  /** Glyph size in px (default 16). */
  size?: number;
  /** "glyph": the mark alone. "tile": the mark on a white rounded tile (an app icon), the tile `size * 1.75` px. */
  variant?: "glyph" | "tile";
  /** Round tile or letter instead of rounded square. */
  round?: boolean;
  /** Hidden from assistive tech when the name is already written next to it (default true). */
  decorative?: boolean;
  className?: string;
}
```

### Also exported

```ts
/** The logo for a name from the nearest provider, or undefined. */
function useBrandLogo(name: string, size: number): ReactNode | undefined

/** Names match case- and space-insensitively: "Google Drive", "google-drive" and "googledrive" are one key. */
function brandKey(name: string)
```

### Types

```ts
/** A logo by brand name: a node, or a function that draws it at the requested size. */
export type BrandLogoEntry = ReactNode | ((size: number) => ReactNode);

export type BrandLogoMap = Record<string, BrandLogoEntry>;
```

Live demo: https://kiln.sidemaxx.ing/glass/data-display/brand-mark. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/data-display/brand-mark.tsx`.
