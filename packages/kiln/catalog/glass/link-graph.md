# Link graph

Liquid Glass theme · Charts · component · ported from Panelo UI (MIT)

A network of pages or sites around a few hubs, with zoom, a 3D orbit view, search, type filters and a selection card.

```tsx
import { LinkGraph } from "@kiln/ui/glass";
```

Search words: network graph, force graph, node link diagram, site map, backlinks graph, knowledge graph, obsidian graph.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
import { LinkGraph, type LinkGraphLink, type LinkGraphNode } from "@kiln/ui/glass";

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
```

## API

### LinkGraph

`LinkGraph(props: LinkGraphProps)`. Defaults: `defaultSelected = null`, `defaultView = "map"`, `noun = { one: "site", other: "sites" }`, `groupLabel = "Filter by type"`, `emptyLabel = "Nothing to map yet"`, `className = ""`.

```ts
export interface LinkGraphProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** The sites, people or things on the map. */
  nodes: LinkGraphNode[];
  /** Who links to whom. Links to unknown ids are left out. */
  links: LinkGraphLink[];
  /** The relations that colour the nodes, with their labels, e.g. `[{ id: "links", label: "Who links to us" }]`.
   *  Defaults to the series ids the nodes use. */
  series?: LinkGraphSeries[];
  /** The id of the node the map is about; its name sits on a dark pill. Defaults to the first hub. */
  center?: string;
  /** Heading above the map, e.g. "Link map". */
  title?: string;
  /** Under the title, e.g. "Which pages link to which". */
  description?: ReactNode;
  /** Names the map for screen readers, e.g. "Links between help centre pages". Defaults to the title. */
  label?: string;
  /** The selected node's id, or null, when you control it. */
  selected?: string | null;
  /** The node selected at first when uncontrolled. */
  defaultSelected?: string | null;
  /** Called with the id of the node picked (by click, search or a hub chip), or null when the selection clears. */
  onSelectedChange?: (id: string | null) => void;
  /** The map or the 3D view, when you control it. */
  view?: LinkGraphView;
  /** The view at first when uncontrolled (default "map"). */
  defaultView?: LinkGraphView;
  /** Called with the new view when someone switches. */
  onViewChange?: (view: LinkGraphView) => void;
  /** Nouns for a node (default site, sites). */
  noun?: { one: string; other: string };
  /** The panel's filter heading (default "Filter by type"). */
  groupLabel?: string;
  /** Shown instead of the map when there are no nodes (default "Nothing to map yet"). */
  emptyLabel?: string;
}
```

### Types

```ts
export interface LinkGraphNode {
  /** Unique id, used by links, e.g. "webhooks". */
  id: string;
  /** The name shown and searched, e.g. "Webhooks". */
  label: string;
  /** A type the panel can filter by, e.g. "Blog". */
  group?: string;
  /** The id of the series that colours it, e.g. "links". Defaults to the first series. */
  series?: string;
  /** A hub: drawn larger with its name showing, and the nodes linked to it gather round it. */
  hub?: boolean;
  /** Dot radius in drawing units, e.g. 6 (default 3.5; hubs 8, the centre 13). */
  size?: number;
  /** Place across, in a space of about −1 to 1, e.g. 0.4. Leave x and y out and the graph lays itself out. */
  x?: number;
  /** Place down, about −1 to 1, e.g. −0.2. */
  y?: number;
  /** Depth for the 3D view, about −1 to 1, e.g. 0.5. Defaults to a small scatter. */
  z?: number;
  /** Opens from the details card, e.g. "https://example.com/docs/webhooks". */
  href?: string;
}

export interface LinkGraphLink {
  /** The id of one node it joins, e.g. "home". */
  source: string;
  /** The id of the other node, e.g. "pricing". */
  target: string;
  /** How strong the tie is: 1 (default) is a hairline, 3 or more a thick line. */
  weight?: number;
}

export interface LinkGraphSeries {
  /** What nodes name in `series`, e.g. "links". */
  id: string;
  /** In the panel, e.g. "Who links to us". */
  label: string;
  /** Any CSS color. Defaults to Kiln's data colours, viz-1 to viz-5, in order. */
  color?: string;
}

/** Flat map you pan, or a 3D cloud you orbit. */
export type LinkGraphView = "map" | "3d";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/charts/link-graph.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/charts/link-graph` in the playground.
