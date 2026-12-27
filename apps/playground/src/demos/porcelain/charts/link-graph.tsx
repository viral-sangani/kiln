import { LinkGraph, type LinkGraphLink, type LinkGraphNode } from "@kiln/ui/porcelain";

/* Link graph: how the pages of a product's help centre link to each other. */
const PAGES: LinkGraphNode[] = [
  { id: "home", label: "Help centre", group: "Hub", hub: true },
  { id: "start", label: "Getting started", group: "Hub", hub: true },
  { id: "api", label: "API reference", group: "Hub", hub: true },
  { id: "guides", label: "Guides", group: "Hub", hub: true },
  { id: "billing", label: "Billing", group: "Hub", hub: true },
  { id: "install", label: "Install the app", group: "Tutorial" },
  { id: "first", label: "Your first project", group: "Tutorial" },
  { id: "import", label: "Import a spreadsheet", group: "Tutorial" },
  { id: "config", label: "Settings file", group: "Reference" },
  { id: "auth", label: "API keys", group: "Reference" },
  { id: "errors", label: "Error codes", group: "Reference" },
  { id: "webhooks", label: "Webhooks", group: "Reference" },
  { id: "limits", label: "Rate limits", group: "Reference" },
  { id: "deploy", label: "Share a project", group: "Guide" },
  { id: "migrate", label: "Move from version 2", group: "Guide" },
  { id: "team", label: "Invite your team", group: "Guide" },
  { id: "sso", label: "Single sign-on", group: "Guide" },
  { id: "plans", label: "Plans and prices", group: "Guide" },
  { id: "invoices", label: "Invoices", group: "Reference" },
  { id: "tax", label: "Sales tax", group: "Reference" },
  { id: "changes", label: "What's new", group: "Guide" },
  { id: "glossary", label: "Glossary", group: "Reference" },
];

const PAGE_LINKS: LinkGraphLink[] = [
  ...["start", "api", "guides", "billing", "changes"].map((target) => ({ source: "home", target })),
  ...["install", "first", "import", "config"].map((target) => ({ source: "start", target })),
  ...["config", "auth", "errors", "webhooks", "limits"].map((target) => ({ source: "api", target })),
  ...["deploy", "migrate", "team", "sso", "webhooks"].map((target) => ({ source: "guides", target })),
  ...["plans", "invoices", "tax", "team"].map((target) => ({ source: "billing", target })),
  { source: "sso", target: "auth" },
  { source: "first", target: "deploy" },
  { source: "migrate", target: "changes" },
];

export default function LinkGraphExample() {
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <LinkGraph title="Help centre links" description="Which pages link to which" nodes={PAGES} links={PAGE_LINKS} noun={{ one: "page", other: "pages" }} />
    </div>
  );
}
