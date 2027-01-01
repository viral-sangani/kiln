"use client";

import { Amount, SegmentedControl } from "@kilnui/react/porcelain";
import { useState } from "react";

/* An invoice, goods and delivery for the same order, in three currencies. The symbol and the cents stay small wherever
   the locale puts them. */
const PLACES = {
  us: { label: "US", currency: "USD", locale: "en-US" },
  germany: { label: "Germany", currency: "EUR", locale: "de-DE" },
  japan: { label: "Japan", currency: "JPY", locale: "ja-JP" },
};
type Place = keyof typeof PLACES;

export default function AmountDemo() {
  const [place, setPlace] = useState<Place>("us");
  const { currency, locale } = PLACES[place];
  const yen = currency === "JPY";
  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-6">
      <div className="@container w-full rounded-panel bg-panel p-6 text-center text-ink shadow-resting">
        <p className="text-label text-ink-muted">Invoice 2207, due today</p>
        <Amount className="mt-3" size="xl" accent value={yen ? 48200 : 312.5} currency={currency} locale={locale} />
        <div className="mt-6 flex items-end justify-between border-t border-line pt-4 text-start">
          <div>
            <p className="mb-1.5 text-label text-ink-muted">Goods</p>
            <Amount size="md" value={yen ? 44000 : 285} currency={currency} locale={locale} trimZeros />
          </div>
          <div className="text-end">
            <p className="mb-1.5 text-label text-ink-muted">Delivery</p>
            <Amount size="md" value={yen ? 4200 : 27.5} currency={currency} locale={locale} />
          </div>
        </div>
      </div>
      <SegmentedControl aria-label="Country" size="sm" value={place} onValueChange={(next) => setPlace(next as Place)} options={Object.entries(PLACES).map(([value, { label }]) => ({ value, label }))} />
    </div>
  );
}
