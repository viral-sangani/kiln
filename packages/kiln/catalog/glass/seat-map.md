# Seat map

Liquid Glass theme · Data display · component · ported from beUI (MIT)

A 3D aircraft cabin for choosing a seat for each passenger on a booking, with prices, taken seats and a total.

```tsx
import { SeatMap } from "@kilnui/react/glass";
```

Search words: seat picker, seat selection, flight seats, cabin map, seating chart, venue seats, booking seats.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import {
  SeatMap,
  type SeatMapLayout,
  type SeatMapPassenger,
  type SeatMapSelection,
} from "@kilnui/react/glass";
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
  /** Every word the map writes itself, e.g. `{ taken: "Occupé", total: "Total" }`. */
  labels?: Partial<SeatMapLabels>;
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

/** What a seat is as screen readers hear it, for `SeatMapLabels.seat`. */
export interface SeatMapSeatWords {
  /** The seat's id, e.g. "12A". */
  seat: string;
  /** Its position, from `labels.window`, `labels.middle` or `labels.aisle`. */
  position: string;
  /** Its type, from `labels.standard`, `labels.extraLegroom` or `labels.premium`. */
  type: string;
  /** Its price, or `labels.included`. */
  price: string;
  /** Who has it, from `labels.statusTaken`, `labels.statusSelected` or `labels.statusAvailable`. */
  status: string;
}

/** Every word SeatMap writes itself. `{name}` slots are filled in. */
export interface SeatMapLabels {
  // Seat types and positions
  /** "Standard" */
  standard: string;
  /** "Extra legroom" */
  extraLegroom: string;
  /** "Premium" */
  premium: string;
  /** "Window" */
  window: string;
  /** "Middle" */
  middle: string;
  /** "Aisle": a seat by the aisle. */
  aisle: string;
  /** "Included": the price of a seat included in the fare. */
  included: string;

  // The grid
  /** "Seat {seat}, {position}, {type}, {price}, {status}", with the words in lower case: a seat's name. */
  seat: (seat: SeatMapSeatWords) => string;
  /** "taken": a seat sold to someone else, in its name. */
  statusTaken: string;
  /** "selected for {name}": a seat held on this booking, in its name. */
  statusSelected: string;
  /** "available": a free seat, in its name. */
  statusAvailable: string;
  /** "Row": the header over the column of row numbers. */
  rowColumn: string;
  /** "Aisle": the header over the other aisles. */
  aisleColumn: string;

  // Under the cabin
  /** "Seat {seat}": the detail line for the seat pointed at or focused. */
  seatDetail: string;
  /** "{position} · {type}": the same line's kind of seat. */
  seatKind: string;
  /** "Pick a seat for {name}": the detail line with nothing pointed at; `{name}` is the first name. */
  pickFor: string;
  /** "Seat types": the legend. */
  seatTypes: string;
  /** "Selected": in the legend. */
  selected: string;
  /** "Taken": in the legend and the detail line. */
  taken: string;
  /** "Exit row": in the legend. */
  exitRow: string;

  // Passengers
  /** "Passengers": the passenger list. */
  passengers: string;
  /** "Window, standard": a passenger's seat, with the type in lower case. */
  passengerSeat: (seat: { position: string; type: string }) => string;
  /** "Choosing a seat": the passenger being seated. */
  choosing: string;
  /** "No seat yet" */
  noSeat: string;
  /** "Remove seat for {name}" */
  removeSeat: string;
  /** "Total": under the passengers. */
  total: string;

  // Announcements
  /** "Seat {seat} is taken" */
  seatTaken: string;
  /** "Seating {name}": announced when picking someone else's seat switches to them. */
  seating: string;
  /** "Seat removed for {name}" */
  seatRemoved: string;
  /** "Seat {seat} selected for {name}" */
  seatSelected: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/data-display/seat-map. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/data-display/seat-map.tsx`.
