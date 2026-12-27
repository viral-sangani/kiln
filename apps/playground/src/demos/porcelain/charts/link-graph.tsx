import { LinkGraph, type LinkGraphLink, type LinkGraphNode } from "@kilnui/react/porcelain";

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
