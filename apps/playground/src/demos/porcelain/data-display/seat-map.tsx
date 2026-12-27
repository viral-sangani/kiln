"use client";

import {
  SeatMap,
  type SeatMapLayout,
  type SeatMapPassenger,
  type SeatMapSelection,
} from "@kilnui/react/porcelain";
import { useState } from "react";

/* Seat map: two travellers choosing seats on a short flight; one already has a seat. */
const CABIN: SeatMapLayout = {
  columns: ["A", "B", "C", "", "D", "E", "F"],
  sections: [
    { from: 1, to: 2, type: "premium", price: 64 },
    { from: 3, to: 4, type: "extra-legroom", price: 36 },
    { from: 5, to: 14, type: "standard" },
  ],
  exitRows: [4],
  skipRows: [13],
};

const TRAVELLERS: SeatMapPassenger[] = [
  { id: "p1", name: "Ines Okafor" },
  { id: "p2", name: "Tomas Reyes" },
];

const SOLD = ["1A", "1F", "2C", "3D", "3E", "5A", "5B", "6F", "7C", "7D", "8A", "9E", "10B", "10C", "11F", "12A", "12D", "14C", "14E"];

export default function SeatPicker() {
  const [seats, setSeats] = useState<SeatMapSelection>({ p1: "4A", p2: null });
  return <SeatMap label="Flight 482, Lisbon to Dublin, seats" layout={CABIN} passengers={TRAVELLERS} taken={SOLD} value={seats} onValueChange={setSeats} currency="EUR" locale="en-IE" />;
}
