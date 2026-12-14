# Seat map

Liquid Glass theme · Data display · component · ported from beUI (MIT)

A 3D aircraft cabin for choosing a seat for each passenger on a booking, with prices, taken seats and a total.

```tsx
import { SeatMap } from "@kiln/ui/glass";
```

Search words: seat picker, seat selection, flight seats, cabin map, seating chart, venue seats, booking seats.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import {
  SeatMap,
  type SeatMapLayout,
  type SeatMapPassenger,
  type SeatMapSelection,
} from "@kiln/ui/glass";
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
```

## API

### SeatMap

A 3D aircraft cabin for choosing seats on a booking: the floor tips away from the viewer, every seat stands as a
cushion and seatback, and a passenger's initials rise over the seat they pick. The grid is one tab stop with arrow
keys, and a list of passengers totals the seats.

`SeatMap(props: SeatMapProps)`. Defaults: `taken = NO_TAKEN`, `defaultValue = NONE`, `currency = "USD"`, `locale = "en-US"`, `tilt = 42`, `label = "Seat map"`, `className = ""`.

```ts
export interface SeatMapProps extends Omit<ComponentProps<"div">, "children" | "defaultValue" | "onChange"> {
  /** The cabin: seat columns and aisles, sections, exit rows and skipped rows. */
  layout: SeatMapLayout;
  /** Everyone on the booking who needs a seat, e.g. [{ id: "p1", name: "Ines Okafor" }]. One makes it a single-seat picker. */
  passengers: SeatMapPassenger[];
  /** Seat ids already sold to someone else, e.g. ["3C", "12A"]. */
  taken?: string[];
  /** The seat each passenger holds (controlled), e.g. { p1: "12A", p2: null }. */
  value?: SeatMapSelection;
  /** The seats held at first (uncontrolled; default none). */
  defaultValue?: SeatMapSelection;
  /** Called with the whole selection whenever a passenger's seat changes. */
  onValueChange?: (value: SeatMapSelection) => void;
  /** The id of the passenger being seated (controlled), e.g. "p2". */
  passenger?: string;
  /** The passenger being seated at first (uncontrolled; default the first without a seat). */
  defaultPassenger?: string;
  /** Called with a passenger's id when they become the one being seated. */
  onPassengerChange?: (id: string) => void;
  /** ISO 4217 currency code for the prices, e.g. "EUR" (default "USD"). */
  currency?: string;
  /** Locale for the prices, e.g. "de-DE" (default "en-US"). */
  locale?: string;
  /** How far the floor tips away from the viewer, in degrees, e.g. 30. 0 draws it flat from above (default 42). */
  tilt?: number;
  /** Names the seat grid for screen readers, e.g. "Flight KL 482 seats" (default "Seat map"). */
  label?: string;
}
```

### Types

```ts
/** How a seat is sold: a plain seat, one with more room in front, or a premium cabin seat. */
export type SeatMapSeatType = SeatKind;

export interface SeatMapSection {
  /** First row number in the section, e.g. 1. */
  from: number;
  /** Last row number in the section, inclusive, e.g. 4. */
  to: number;
  /** Seat type for every seat in these rows, e.g. "extra-legroom" (default "standard"). */
  type?: SeatMapSeatType;
  /** Price of each seat in these rows, in `currency`, e.g. 35. Leave it out or pass 0 for seats included in the fare. */
  price?: number;
}

export interface SeatMapLayout {
  /** Seat letters from left to right; an empty string marks an aisle, e.g. ["A", "B", "C", "", "D", "E", "F"]. */
  columns: string[];
  /** Row ranges from front to back, e.g. [{ from: 1, to: 3, type: "premium", price: 60 }]. Rows outside them are not drawn. */
  sections: SeatMapSection[];
  /** Rows with an emergency exit beside them, marked at both edges of the floor, e.g. [10]. */
  exitRows?: number[];
  /** Row numbers the airline skips, e.g. [13]. */
  skipRows?: number[];
}

export interface SeatMapPassenger {
  /** A stable id, the key in the selection, e.g. "p1". */
  id: string;
  /** Name shown in the passenger list and the seat labels, e.g. "Ines Okafor". */
  name: string;
  /** A photo URL for the passenger's avatar, e.g. "/people/ines.jpg". */
  avatar?: string;
}

/** Passenger id to seat id (such as "12A"), or null for a passenger without a seat. */
export type SeatMapSelection = Record<string, string | null>;
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/data-display/seat-map.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/data-display/seat-map` in the playground.
