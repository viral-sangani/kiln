# Code block

Liquid Glass theme · Data display · primitive · ported from UI Stacks (MIT)

Displays code with light syntax colour, line numbers, highlighted lines, language tabs and a copy button.

```tsx
import { CodeBlock } from "@kilnui/react/glass";
```

Search words: code, syntax highlighting, snippet, pre, line numbers, copy code, language tabs.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { CodeBlock, type CodeBlockTab } from "@kilnui/react/glass";
import { useState } from "react";

// ─── Code block ─────────────────────────────────────────────────────────────────────────────────
const API_TABS: CodeBlockTab[] = [
  {
    id: "node",
    label: "Node.js",
    language: "ts",
    code: `import { Tallybook } from "@tallybook/node";

const tally = new Tallybook(process.env.TALLYBOOK_KEY);

// Create the invoice and email it in one call.
const invoice = await tally.invoices.create({
  client: "cli_halden_studio",
  currency: "usd",
  lines: [{ description: "Brand refresh, phase 2", amount: 125000 }],
  send: true,
});

// invoice.total === 125000, invoice.status === "sent"`,
    highlight: [6, 7, 8, 9, 10, 11],
  },
  {
    id: "python",
    label: "Python",
    language: "python",
    code: `import os
from tallybook import Tallybook

tally = Tallybook(os.environ["TALLYBOOK_KEY"])

# Create the invoice and email it in one call.
invoice = tally.invoices.create(
    client="cli_halden_studio",
    currency="usd",
    lines=[{"description": "Brand refresh, phase 2", "amount": 125000}],
    send=True,
)

# invoice.total == 125000, invoice.status == "sent"`,
    highlight: [7, 8, 9, 10, 11, 12],
  },
  {
    id: "curl",
    label: "cURL",
    language: "bash",
    code: `curl https://api.tallybook.example/v1/invoices \\
  -H "Authorization: Bearer $TALLYBOOK_KEY" \\
  -d client=cli_halden_studio \\
  -d currency=usd \\
  -d "lines[0][description]=Brand refresh, phase 2" \\
  -d "lines[0][amount]=125000" \\
  -d send=true`,
  },
];

const SETUP: Record<string, { title: string; code: string }> = {
  node: { title: "Install", code: "npm install @tallybook/node" },
  python: { title: "Install", code: "pip install tallybook" },
  curl: { title: "Set your key", code: 'export TALLYBOOK_KEY="your-test-key"' },
};

export default function CodeBlockDemo() {
  // One language choice drives both blocks, the way a docs page keeps its snippets in step.
  const [language, setLanguage] = useState("node");
  const setup = SETUP[language];
  return (
    <div className="flex w-full flex-col items-center gap-3">
      <CodeBlock title={setup.title} language="bash" code={setup.code} lineNumbers={false} />
      <CodeBlock tabs={API_TABS} value={language} onValueChange={setLanguage} />
    </div>
  );
}
```

## API

### CodeBlock

`CodeBlock(props: CodeBlockProps)`. Defaults: `code = ""`, `language = "ts"`, `lineNumbers = true`, `wrap = false`, `copyLabel = "Copy code"`, `copiedLabel = "Copied"`, `className = ""`.

```ts
export interface CodeBlockProps extends Omit<ComponentProps<"div">, "children" | "onCopy"> {
  /** Language or file tabs. With one tab (or `code`), the header shows its label instead. */
  tabs?: CodeBlockTab[];
  /** A single snippet, when there are no tabs. */
  code?: string;
  language?: CodeLanguage;
  /** 1-based line numbers to highlight (single snippet). */
  highlight?: number[];
  /** The header label for a single snippet, e.g. a file name. */
  title?: string;
  /** The open tab id. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** Show line numbers (default true). */
  lineNumbers?: boolean;
  /** Wrap long lines instead of scrolling sideways. */
  wrap?: boolean;
  /** Scroll the code past this height, in px. */
  maxHeight?: number;
  /** The copy button's name, e.g. "Copy command". */
  copyLabel?: string;
  /** What the copy button says once it has copied. */
  copiedLabel?: string;
  /** Called with the code after it is copied. */
  onCopy?: (code: string) => void;
  /** The block's other words: the language switcher's name and the message when copying fails. */
  labels?: Partial<CodeBlockLabels>;
  className?: string;
}
```

### Also exported

```ts
function tokenize(code: string, language: CodeLanguage): Tok[][]

/** The block's own words, in English. */
const codeBlockLabels: CodeBlockLabels = {
  language: "Language",
  copyFailed: "Couldn't copy. Select the code to copy it.",
  code: "{name} code",
}
```

### Types

```ts
export type CodeLanguage = "ts" | "tsx" | "js" | "jsx" | "json" | "python" | "go" | "bash" | "text";

export interface CodeBlockTab {
  id: string;
  /** The tab label, e.g. "Node.js" or "route.ts". */
  label: string;
  language: CodeLanguage;
  code: string;
  /** 1-based line numbers to highlight. */
  highlight?: number[];
}

/** Every word CodeBlock writes itself. `{name}` is filled in. */
export interface CodeBlockLabels {
  /** "Language": the tabs' name. */
  language: string;
  /** "Couldn't copy. Select the code to copy it.": announced when copying fails. */
  copyFailed: string;
  /** "{name} code": the code's name, from the tab's label or its language. */
  code: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/data-display/code-block. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/data-display/code-block.tsx`.
