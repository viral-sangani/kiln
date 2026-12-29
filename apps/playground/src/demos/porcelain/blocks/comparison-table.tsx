import { Button } from "@kilnui/react/porcelain";
import {
  ComparisonTable,
  type ComparisonTableColumn,
  type ComparisonTableSection,
} from "@kilnui/react/porcelain/blocks";

const CT_COLUMNS: ComparisonTableColumn[] = [
  { id: "folio", name: "Folio", caption: "Free for five people", highlight: true },
  { id: "wiki", name: "Wiki tools", caption: "Per seat" },
  { id: "docs", name: "Shared docs", caption: "Bundled with mail" },
];

const CT_SECTIONS: ComparisonTableSection[] = [
  {
    id: "writing",
    title: "Writing",
    rows: [
      { id: "editor", feature: "Live editing together", values: { folio: true, wiki: "partial", docs: true } },
      { id: "comments", feature: "Inline comments", hint: "Comments stay with the paragraph they are on", values: { folio: true, wiki: true, docs: true } },
      { id: "templates", feature: "Page templates", values: { folio: "40+", wiki: "12", docs: { value: "partial", note: "Only for new files" } } },
      { id: "markdown", feature: "Markdown shortcuts", values: { folio: true, wiki: true, docs: false } },
    ],
  },
  {
    id: "publishing",
    title: "Publishing",
    rows: [
      { id: "domain", feature: "Custom domain", values: { folio: true, wiki: { value: true, note: "Business plan" }, docs: false } },
      { id: "search", feature: "Full-text search for readers", values: { folio: true, wiki: true, docs: false } },
      { id: "versions", feature: "Versioned docs", hint: "Keep 2.x and 3.x side by side", values: { folio: true, wiki: false, docs: false } },
    ],
  },
  {
    id: "teams",
    title: "Teams",
    rows: [
      { id: "sso", feature: "Single sign-on", values: { folio: true, wiki: true, docs: true } },
      { id: "groups", feature: "Permission groups", values: { folio: true, wiki: true, docs: "partial" } },
      { id: "audit", feature: "Audit log", values: { folio: "1 year", wiki: "90 days", docs: false } },
    ],
  },
];

export default function ComparisonTableExample() {
  return (
    <ComparisonTable
      className="kiln-glass-panel rounded-panel"
      columns={CT_COLUMNS}
      sections={CT_SECTIONS}
      description="How Folio stacks up for teams that write and publish documentation."
      columnAction={
        <Button size="sm" variant="primary">
          Start free
        </Button>
      }
    />
  );
}
