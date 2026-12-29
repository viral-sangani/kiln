# Breadcrumbs

Liquid Glass theme · Navigation · primitive · ported from UI Stacks (MIT)

The trail from the root to the current page, folding its middle into a menu when it runs long.

```tsx
import { Breadcrumbs } from "@kilnui/react/glass";
```

Search words: breadcrumbs, path, location trail, hierarchy navigation, back navigation.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Breadcrumbs, Button, type BreadcrumbItem } from "@kilnui/react/glass";
import { Folder, HardDrive } from "lucide-react";
import { useState } from "react";

/* Breadcrumbs: a small file browser. Crumbs go up, folder buttons go down; a long trail folds its middle. */
interface DriveFolder {
  id: string;
  label: string;
  children?: DriveFolder[];
}

const DRIVE: DriveFolder = {
  id: "workspace",
  label: "Workspace",
  children: [
    {
      id: "marketing",
      label: "Marketing",
      children: [
        {
          id: "campaigns",
          label: "Campaigns",
          children: [
            {
              id: "spring-launch",
              label: "Spring launch",
              children: [
                { id: "assets", label: "Assets", children: [{ id: "social", label: "Social cuts" }, { id: "print", label: "Print" }, { id: "video", label: "Video" }] },
                { id: "briefs", label: "Briefs" },
                { id: "results", label: "Results" },
              ],
            },
            { id: "holiday", label: "Holiday 2026" },
          ],
        },
        { id: "brand", label: "Brand guidelines" },
      ],
    },
    { id: "finance", label: "Finance", children: [{ id: "invoices", label: "Invoices" }, { id: "payroll", label: "Payroll" }] },
    { id: "people", label: "People" },
  ],
};

/** The folders from the root down to the last id. */
const walk = (ids: string[]) =>
  ids.reduce<DriveFolder[]>((trail, id) => {
    const next = trail[trail.length - 1].children?.find((c) => c.id === id);
    return next ? [...trail, next] : trail;
  }, [DRIVE]);

export default function BreadcrumbsDemo() {
  const [trail, setTrail] = useState(() => walk(["marketing", "campaigns", "spring-launch", "assets"]));
  const here = trail[trail.length - 1];
  const items: BreadcrumbItem[] = trail.map((folder, i) => ({
    id: folder.id,
    label: folder.label,
    href: `/files/${trail
      .slice(1, i + 1)
      .map((f) => f.id)
      .join("/")}`,
    icon: i === 0 ? <HardDrive /> : undefined,
  }));
  return (
    <div className="flex w-full flex-col gap-4">
      <Breadcrumbs
        items={items}
        onNavigate={(_, index, event) => {
          // Route inside the demo instead of following the link.
          event.preventDefault();
          setTrail(trail.slice(0, index + 1));
        }}
      />
      <div className="flex flex-col gap-2">
        <p className="text-label text-ink-muted">{here.children?.length ? `Folders in ${here.label}` : `${here.label} has no folders yet.`}</p>
        {here.children && here.children.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {here.children.map((child) => (
              <li key={child.id}>
                <Button size="sm" variant="outline" leadingIcon={<Folder />} onClick={() => setTrail([...trail, child])}>
                  {child.label}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
```

## API

### Breadcrumbs

`Breadcrumbs(props: BreadcrumbsProps)`. Defaults: `maxItems = 4`, `itemsAfterCollapse = 2`, `separator = "chevron"`, `size = "md"`, `"aria-label" = "Breadcrumb"`, `className = ""`.

```ts
export interface BreadcrumbsProps extends Omit<ComponentProps<"nav">, "children"> {
  /** Root first. The last item is the current page: plain text with aria-current, never a link. */
  items: BreadcrumbItem[];
  /**
   * Above this many crumbs the middle ones fold into a “…” menu (first and last two stay). When the row
   * is too narrow it folds further on its own, down to the first crumb, “…” and the current page.
   */
  maxItems?: number;
  /** Crumbs kept after the menu when folded. */
  itemsAfterCollapse?: number;
  /** What sits between crumbs: a chevron, or a slash. */
  separator?: "chevron" | "slash";
  /** Text size of the crumbs. */
  size?: "sm" | "md";
  /**
   * Called on a crumb click or a pick in the “…” menu (index is the item's place in `items`). Call
   * `event.preventDefault()` to route in your app (Next.js router.push) instead of following the href.
   */
  onNavigate?: (item: BreadcrumbItem, index: number, event: MouseEvent<HTMLElement>) => void;
  /** The trail's accessible name. Default "Breadcrumb". */
  "aria-label"?: string;
  /** The words it writes itself, e.g. { more: (n) => `${n} de plus` }. */
  labels?: Partial<BreadcrumbsLabels>;
}
```

### Types

```ts
export interface BreadcrumbItem {
  /** Stable key; defaults to the label. */
  id?: string;
  label: string;
  /** Renders the crumb as a link. */
  href?: string;
  /** A 16 px glyph before the label. Shown on the first crumb only. */
  icon?: ReactNode;
}

/** The words Breadcrumbs writes itself. */
export interface BreadcrumbsLabels {
  /** Names the “…” menu button, e.g. (count) => `Show ${count} more`. */
  more: (count: number) => string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/navigation/breadcrumbs. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/navigation/breadcrumbs.tsx`.
