"use client";

import { SearchInput } from "@kilnui/react/porcelain";
import { useEffect, useRef, useState } from "react";

const PARTS = [
  { name: "Shimano 105 chain, 11-speed", stock: 14 },
  { name: "KMC X11 chain, 11-speed", stock: 6 },
  { name: "SRAM PG-1130 cassette, 11–36", stock: 3 },
  { name: "Shimano Deore rear derailleur", stock: 2 },
  { name: "Brake pads, resin, Shimano B05S", stock: 22 },
  { name: "Brake cable, stainless, 2000 mm", stock: 40 },
  { name: "Inner tube 700×28c, Presta", stock: 31 },
  { name: "Inner tube 29×2.4, Schrader", stock: 9 },
  { name: "Continental GP5000 tyre, 700×28c", stock: 4 },
  { name: "Bar tape, cork, black", stock: 12 },
];

export default function SearchInputDemo() {
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  // Every word has to appear in the part's name.
  const words = searched === null ? [] : searched.toLowerCase().split(/\s+/).filter(Boolean);
  const hits = PARTS.filter((part) => words.every((word) => part.name.toLowerCase().includes(word)));

  return (
    <div className="flex w-full max-w-[380px] flex-col gap-3">
      <SearchInput
        aria-label="Search parts"
        placeholder="Search parts in stock"
        defaultRecent={["chain 11-speed", "brake pads", "inner tube 700"]}
        loading={loading}
        results={searched === null || loading ? undefined : hits.length}
        onSearch={(query) => {
          setLoading(true);
          clearTimeout(timer.current);
          timer.current = setTimeout(() => {
            setLoading(false);
            setSearched(query);
          }, 500);
        }}
      />
      {searched === null ? (
        <p className="text-label text-ink-muted">Press Enter to search, or pick a recent search.</p>
      ) : (
        <ul aria-label={`Parts matching “${searched}”`} className="flex flex-col">
          {hits.slice(0, 4).map((part) => (
            <li key={part.name} className="flex items-baseline justify-between gap-3 border-b border-line-soft py-2 text-body text-ink last:border-0">
              <span className="min-w-0 truncate">{part.name}</span>
              <span className={`shrink-0 text-label tabular-nums ${part.stock < 5 ? "text-caution-ink" : "text-ink-muted"}`}>{part.stock} in stock</span>
            </li>
          ))}
          {hits.length === 0 && <li className="py-2 text-label text-ink-muted">Nothing in stock matches. Try fewer words.</li>}
        </ul>
      )}
    </div>
  );
}
