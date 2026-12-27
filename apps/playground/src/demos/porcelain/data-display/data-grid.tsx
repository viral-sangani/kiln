"use client";

import { Badge, DataGrid, type DataGridColumn, type DataGridInsertPosition } from "@kilnui/react/porcelain";
import { useRef, useState } from "react";

interface Plant {
  id: string;
  plant: string;
  variety: string;
  pot: string;
  bench: string;
  stock: number;
  [extra: string]: string | number;
}

const PLANTS: [string, string[]][] = [
  ["Salvia nemorosa", ["Caradonna", "Ostfriesland", "Schneehügel"]],
  ["Geranium", ["Rozanne", "Johnson’s Blue", "Sanguineum Album"]],
  ["Echinacea purpurea", ["Magnus", "White Swan", "Green Twister"]],
  ["Nepeta × faassenii", ["Six Hills Giant", "Walker’s Low"]],
  ["Lavandula angustifolia", ["Hidcote", "Munstead", "Folgate"]],
  ["Heuchera", ["Palace Purple", "Lime Marmalade", "Obsidian"]],
  ["Hosta", ["June", "Sum and Substance", "Halcyon"]],
  ["Digitalis purpurea", ["Pam’s Choice", "Alba", "Sutton’s Apricot"]],
  ["Thymus vulgaris", ["Silver Posie", "Compactus"]],
  ["Persicaria amplexicaulis", ["Firetail", "Alba", "Blackfield"]],
];

const POTS = ["9 cm", "P9", "1 L", "2 L", "3 L"];

const PAGE = 100;

const MAX_ROWS = 1000;

/** A small seeded generator, so every load makes the same rows. */
function makePlants(from: number, count: number): Plant[] {
  return Array.from({ length: count }, (_, k) => {
    const i = from + k;
    const seed = (i * 9301 + 49297) % 233280;
    const [plant, varieties] = PLANTS[seed % PLANTS.length]!;
    return {
      id: `lot-${String(i + 1).padStart(4, "0")}`,
      plant,
      variety: varieties[(seed >> 3) % varieties.length]!,
      pot: POTS[(seed >> 5) % POTS.length]!,
      bench: `House ${1 + (seed % 3)}, bench ${1 + ((seed >> 2) % 12)}`,
      stock: (seed >> 4) % 7 === 0 ? 0 : 4 + ((seed >> 1) % 140),
    };
  });
}

const GRID_COLUMNS: DataGridColumn<Plant>[] = [
  { key: "id", header: "Lot", sortable: true, width: 96 },
  { key: "plant", header: "Plant", editable: true, sortable: true, width: 180 },
  { key: "variety", header: "Variety", editable: true, sortable: true, width: 140 },
  { key: "pot", header: "Pot", sortable: true, width: 80 },
  { key: "bench", header: "Bench", editable: true, sortable: true, width: 150 },
  {
    key: "stock",
    header: "Stock",
    sortable: true,
    align: "end",
    width: 120,
    cell: (row) => (row.stock === 0 ? <Badge size="sm" tone="danger">Sold out</Badge> : row.stock < 12 ? <Badge size="sm" tone="warning">{row.stock} left</Badge> : row.stock),
  },
];

export default function DataGridDemo() {
  const [rows, setRows] = useState(() => makePlants(0, 200));
  const [columns, setColumns] = useState(GRID_COLUMNS);
  const [loading, setLoading] = useState(false);
  const next = useRef(200);
  const added = useRef(0);
  const loadMore = () => {
    if (next.current >= MAX_ROWS) return;
    setLoading(true);
    setTimeout(() => {
      setRows((list) => [...list, ...makePlants(next.current, PAGE)]);
      next.current += PAGE;
      setLoading(false);
    }, 700);
  };
  const insertRow = (key: string, position: DataGridInsertPosition) =>
    setRows((list) => {
      const at = list.findIndex((row) => row.id === key) + (position === "after" ? 1 : 0);
      const fresh: Plant = { id: `new-${++added.current}`, plant: "", variety: "", pot: "9 cm", bench: "", stock: 0 };
      return [...list.slice(0, at), fresh, ...list.slice(at)];
    });
  const insertColumn = (key: string, position: DataGridInsertPosition) =>
    setColumns((list) => {
      const at = list.findIndex((column) => column.key === key) + (position === "after" ? 1 : 0);
      const fresh: DataGridColumn<Plant> = { key: `notes-${++added.current}`, header: "Notes", editable: true };
      return [...list.slice(0, at), fresh, ...list.slice(at)];
    });
  return (
    <DataGrid
      label="Nursery stock"
      rows={rows}
      columns={columns}
      selectable
      resizable
      reorderable
      height={420}
      loading={loading}
      onEndReached={loadMore}
      onCellEdit={(rowKey, columnKey, value) => setRows((list) => list.map((row) => (row.id === rowKey ? { ...row, [columnKey]: value } : row)))}
      onColumnRename={(key, header) => setColumns((list) => list.map((column) => (column.key === key ? { ...column, header } : column)))}
      onInsertColumn={insertColumn}
      onDeleteColumn={(key) => setColumns((list) => list.filter((column) => column.key !== key))}
      onInsertRow={insertRow}
      onDeleteRow={(key) => setRows((list) => list.filter((row) => row.id !== key))}
    />
  );
}
