"use client";

import { useState } from "react";
import { TreeTable, type TreeTableColumn, type TreeTableRow } from "@kilnui/react/porcelain";

// ─── Tree table: the seed library's collection, by family and crop ─────────────────────────────
interface Holding {
  name: string;
  curator: string;
  /** Packets on the shelf. */
  packets: number;
  /** Share of seeds that sprouted in the last germination test, 0 to 1. */
  germination: number;
}

const variety = (id: string, name: string, curator: string, packets: number, germination: number): TreeTableRow<Holding> => ({
  id,
  data: { name, curator, packets, germination },
});

/** A family or crop: its packets add up, and its germination is the average weighted by packets. */
function group(id: string, name: string, curator: string, children: TreeTableRow<Holding>[]): TreeTableRow<Holding> {
  const packets = children.reduce((sum, child) => sum + child.data.packets, 0);
  const germination = children.reduce((sum, child) => sum + child.data.germination * child.data.packets, 0) / packets;
  return { id, data: { name, curator, packets, germination }, children };
}

const COLLECTION: TreeTableRow<Holding>[] = [
  group("solanaceae", "Nightshades", "Wren Adeyemi", [
    group("tomatoes", "Tomatoes", "Wren Adeyemi", [
      variety("cherokee-purple", "Cherokee Purple", "Wren Adeyemi", 64, 0.92),
      variety("amish-paste", "Amish Paste", "Pedro Alcântara", 41, 0.88),
      variety("black-krim", "Black Krim", "Wren Adeyemi", 23, 0.79),
    ]),
    group("peppers", "Peppers", "Yusuf Demir", [
      variety("jimmy-nardello", "Jimmy Nardello", "Yusuf Demir", 30, 0.71),
      variety("fish-pepper", "Fish pepper", "Yusuf Demir", 12, 0.64),
    ]),
  ]),
  group("fabaceae", "Legumes", "Kalani Akana", [
    group("beans", "Beans", "Kalani Akana", [
      variety("ojo-de-cabra", "Ojo de Cabra", "Kalani Akana", 88, 0.95),
      variety("tongues-of-fire", "Tongues of Fire", "Mirela Popescu", 52, 0.9),
      variety("dragon-tongue", "Dragon Tongue", "Mirela Popescu", 37, 0.86),
    ]),
    variety("golden-sweet-pea", "Golden Sweet pea", "Ffion Pritchard", 19, 0.81),
  ]),
  group("cucurbitaceae", "Squash and cucumbers", "Dalia Villalobos", [
    variety("gete-okosomin", "Gete-okosomin squash", "Dalia Villalobos", 9, 0.67),
    variety("long-island-cheese", "Long Island Cheese pumpkin", "Tamsin Okoro", 26, 0.84),
    variety("lemon-cucumber", "Lemon cucumber", "Ffion Pritchard", 33, 0.89),
  ]),
  variety("grey-stripe", "Mammoth Grey Stripe sunflower", "Ingrid Solberg", 71, 0.93),
];

const percent = new Intl.NumberFormat("en-US", { style: "percent" });

const COLLECTION_COLUMNS: TreeTableColumn<Holding>[] = [
  { key: "name", header: "Crop", sortable: true, width: "minmax(200px, 2fr)" },
  { key: "curator", header: "Curator", hideBelow: 600 },
  { key: "packets", header: "Packets", numeric: true, sortable: true, width: 116, hideBelow: 420 },
  {
    key: "germination",
    header: "Sprouted",
    numeric: true,
    sortable: true,
    width: 124,
    hideBelow: 540,
    cell: (row) => <span className={row.germination < 0.7 ? "text-critical-ink" : "text-ink-muted"}>{percent.format(row.germination)}</span>,
  },
];

export default function TreeTableDemo() {
  const [selected, setSelected] = useState<string[]>([]);

  return (
    <div className="flex w-full flex-col gap-3">
      <TreeTable
        label="Seed collection"
        rows={COLLECTION}
        columns={COLLECTION_COLUMNS}
        defaultExpanded={["solanaceae", "tomatoes"]}
        selectable
        selected={selected}
        onSelectedChange={setSelected}
        minWidth={260}
      />
      <p className="text-label leading-5 text-ink-muted">
        {selected.length ? `${selected.length} crops marked for a germination test` : "Mark the crops to test this winter. Arrow keys move and open rows."}
      </p>
    </div>
  );
}
