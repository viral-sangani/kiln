# Not found

Liquid Glass theme · Blocks · block · ported from beUI (MIT)

A 404 page with the code drawn five ways, scrambling, magnetic, spotlight, a fanned deck or a terminal, plus a title and ways back.

```tsx
import { NotFound } from "@kilnui/react/glass/blocks";
```

Search words: 404, page not found, error page, missing page, broken link, glitch, terminal.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { NotFound, type NotFoundVariant } from "@kilnui/react/glass/blocks";
import { SegmentedControl } from "@kilnui/react/glass";
import { useState } from "react";

// ─── Not found ──────────────────────────────────────────────────────────────────────────────────
const NOT_FOUND_VARIANTS: { value: NotFoundVariant; label: string }[] = [
  { value: "glitch", label: "Glitch" },
  { value: "magnetic", label: "Magnetic" },
  { value: "spotlight", label: "Spotlight" },
  { value: "stacked", label: "Stacked" },
  { value: "terminal", label: "Terminal" },
];

export default function NotFoundDemo() {
  const [variant, setVariant] = useState<NotFoundVariant>("glitch");
  return (
    <div className="@container flex w-full flex-col items-center gap-4">
      <div className="max-w-full overflow-x-auto p-1">
        <div className="mx-auto w-max">
          <SegmentedControl
            size="sm"
            aria-label="Not found style"
            className="@max-sm:[&_[role=radio]]:px-1"
            options={NOT_FOUND_VARIANTS}
            value={variant}
            onValueChange={(value) => setVariant(value as NotFoundVariant)}
          />
        </div>
      </div>
      {/* The key replays the entrance (the scramble, the typing) when the style changes. */}
      <NotFound
        key={variant}
        variant={variant}
        path="/guides/tide-tables"
        cwd="~/harbor"
        secondaryAction={{ label: "Search the docs", href: "#docs" }}
      />
    </div>
  );
}
```

## API

### NotFound

A page for a missing route: the status code drawn large, a title and a line, and one or two ways out. The code comes
five ways: letters that scramble into place, letters that lean toward the pointer, a spotlight that follows it, a
deck of cards that fans out, or a terminal that types out the failed `cd`.

`NotFound(props: NotFoundProps)`. Defaults: `variant = "glitch"`, `code = "404"`, `title = "Page not found"`, `description = "The page you’re looking for moved, vanished, or never existed."`, `primaryAction = DEFAULT_ACTION`, `headingLevel = 2`, `caption = "out of the deck"`, `path = "/page"`, `cwd = "~/site"`, `fullScreen = false`, `className = ""`.

```ts
export interface NotFoundProps extends Omit<ComponentProps<"section">, "title" | "children"> {
  /** How the code is drawn: scrambling letters, magnetic letters, a spotlight, a fanned deck or a terminal (default "glitch"). */
  variant?: NotFoundVariant;
  /** The status code, drawn large, e.g. "404" or "410". */
  code?: string;
  /** The heading (default "Page not found"). */
  title?: ReactNode;
  /** A line under it, e.g. "The page you’re looking for moved, vanished, or never existed." */
  description?: ReactNode;
  /** The main way out (default `{ label: "Back home", href: "/" }`). */
  primaryAction?: NotFoundAction;
  /** A second way out, e.g. `{ label: "Search the docs", href: "/docs" }`. */
  secondaryAction?: NotFoundAction;
  /** Heading level for the title (default 2; a page's only heading usually wants an h1 around it, so pass 2 inside one). */
  headingLevel?: HeadingLevel;
  /** The caption on the stacked card (default "out of the deck"). */
  caption?: ReactNode;
  /** The path the terminal tries to open (default "/page"), e.g. "/pricing/2024". */
  path?: string;
  /** The folder in the terminal's title bar (default "~/site"). */
  cwd?: string;
  /** Fill the viewport with no frame, for a block that is the whole page. */
  fullScreen?: boolean;
  /** Content under the actions, e.g. a search field or a support link. */
  footer?: ReactNode;
  /** Replaces the words the page writes itself, e.g. `{ error: "Fehler {code}:" }`. */
  labels?: Partial<NotFoundLabels>;
  className?: string;
}
```

### Types

```ts
export type NotFoundVariant = "glitch" | "magnetic" | "spotlight" | "stacked" | "terminal";

export interface NotFoundAction {
  /** The text, e.g. "Back home". */
  label: string;
  /** Makes it a link, e.g. "/". */
  href?: string;
  /** Called on click, for a button or alongside the link. */
  onClick?: () => void;
}

/** Every word the page writes itself, for translation. */
export interface NotFoundLabels {
  /** Read before the title: "Error {code}:". */
  error: string;
  /** The terminal's reply to the failed `cd`: "cd: no such file or directory: {path}". */
  noSuchPath: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/blocks/not-found. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/not-found.tsx`.
