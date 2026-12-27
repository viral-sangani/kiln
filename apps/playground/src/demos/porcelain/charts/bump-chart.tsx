"use client";

import { BumpChart, type BumpChartSeries } from "@kilnui/react/porcelain";

/* Bump chart: London's busiest stations by entries and exits each year. Stratford rose while people stayed local in
   2020; once the Elizabeth line opened in 2022, Liverpool Street and Paddington climbed past Waterloo. */
const YEARS = ["2019", "2020", "2021", "2022", "2023", "2024"];
const STATIONS: BumpChartSeries[] = [
  { name: "Waterloo", ranks: [1, 1, 1, 1, 2, 3] },
  { name: "Victoria", ranks: [2, 3, 3, 4, 5, 5] },
  { name: "Liverpool Street", ranks: [3, 4, 5, 2, 1, 1] },
  { name: "London Bridge", ranks: [4, 5, 4, 6, 6, 6] },
  { name: "Stratford", ranks: [5, 2, 2, 3, 4, 4] },
  { name: "Paddington", ranks: [6, 6, 6, 5, 3, 2] },
];

export default function BusiestStations() {
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <BumpChart
        title="Busiest stations in London"
        description="Rank by entries and exits each year, 2019 to 2024"
        categories={YEARS}
        series={STATIONS}
        categoryLabel={(year) => `In ${year}`}
      />
    </div>
  );
}
