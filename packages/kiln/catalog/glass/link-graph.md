# Link graph

Liquid Glass theme · Charts · component · ported from Panelo UI (MIT)

A network of nodes around a few hubs, such as stations on a rail map, with zoom, a 3D view, search, filters and a selection card.

```tsx
import { LinkGraph } from "@kilnui/react/glass";
```

Search words: network graph, force graph, node link diagram, site map, backlinks graph, knowledge graph, obsidian graph.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
import { LinkGraph, type LinkGraphLink, type LinkGraphNode } from "@kilnui/react/glass";

/* Link graph: the railway lines that fan out from Cardiff into the valleys and along the coast. The junctions are hubs;
   each station links to its neighbours on the line. */
const STATIONS: LinkGraphNode[] = [
  { id: "central", label: "Cardiff Central", group: "Junction", hub: true },
  { id: "queen", label: "Cardiff Queen Street", group: "Junction", hub: true },
  { id: "radyr", label: "Radyr", group: "Junction", hub: true },
  { id: "pontypridd", label: "Pontypridd", group: "Junction", hub: true },
  { id: "abercynon", label: "Abercynon", group: "Junction", hub: true },
  { id: "treherbert", label: "Treherbert", group: "Valley line" },
  { id: "porth", label: "Porth", group: "Valley line" },
  { id: "aberdare", label: "Aberdare", group: "Valley line" },
  { id: "mountain", label: "Mountain Ash", group: "Valley line" },
  { id: "merthyr", label: "Merthyr Tydfil", group: "Valley line" },
  { id: "caerphilly", label: "Caerphilly", group: "Valley line" },
  { id: "rhymney", label: "Rhymney", group: "Valley line" },
  { id: "coryton", label: "Coryton", group: "Valley line" },
  { id: "penarth", label: "Penarth", group: "Coast line" },
  { id: "barry", label: "Barry", group: "Coast line" },
  { id: "island", label: "Barry Island", group: "Coast line" },
  { id: "rhoose", label: "Rhoose Cardiff Airport", group: "Coast line" },
  { id: "bridgend", label: "Bridgend", group: "Main line" },
  { id: "newport", label: "Newport", group: "Main line" },
  { id: "ebbw", label: "Ebbw Vale Town", group: "Valley line" },
];
const TRACKS: LinkGraphLink[] = [
  { source: "central", target: "queen" },
  { source: "queen", target: "radyr" },
  { source: "radyr", target: "pontypridd" },
  { source: "pontypridd", target: "porth" },
  { source: "porth", target: "treherbert" },
  { source: "pontypridd", target: "abercynon" },
  { source: "abercynon", target: "mountain" },
  { source: "mountain", target: "aberdare" },
  { source: "abercynon", target: "merthyr" },
  { source: "queen", target: "caerphilly" },
  { source: "caerphilly", target: "rhymney" },
  { source: "queen", target: "coryton" },
  { source: "central", target: "penarth" },
  { source: "central", target: "barry" },
  { source: "barry", target: "island" },
  { source: "barry", target: "rhoose" },
  { source: "rhoose", target: "bridgend" },
  { source: "central", target: "bridgend" },
  { source: "central", target: "newport" },
  { source: "newport", target: "ebbw" },
];

export default function ValleyLines() {
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <LinkGraph
        title="Cardiff's railway lines"
        description="Into the valleys and along the coast"
        nodes={STATIONS}
        links={TRACKS}
        center="central"
        unit={{ one: "station", other: "stations" }}
        labels={{ filter: "Filter by line", placeholder: "Name of a station" }}
      />
    </div>
  );
}
```

## API

### LinkGraph

`LinkGraph(props: LinkGraphProps)`. Defaults: `defaultSelected = null`, `defaultView = "map"`, `unit = { one: "site", other: "sites" }`, `locale = "en-US"`, `className = ""`.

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
  /** What a node is, for one and for several (default site, sites). */
  unit?: { one: string; other: string };
  /** Replaces any of the words the map writes, e.g. `{ filter: "Filter by line" }`. */
  labels?: Partial<LinkGraphLabels>;
  /** Locale for the counts, e.g. "de-DE" (default "en-US"). */
  locale?: string;
}
```

### Also exported

```ts
/** Every word Link graph writes or reads out. `{unit}` is `unit.one`, `{units}` is `unit.other`; `{count}` and the rest are filled in. */
const linkGraphLabels // 42 keys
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

export type LinkGraphLabels = typeof linkGraphLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/charts/link-graph. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/charts/link-graph.tsx`.
