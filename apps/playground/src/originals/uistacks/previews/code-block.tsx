/* The same scene as Kiln's code-block demo, built from the UI Stacks original. */
import { CodeBlock, type CodeBlockTab } from "../components/data-display/code-block";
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
