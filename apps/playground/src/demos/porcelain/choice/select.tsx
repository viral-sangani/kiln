"use client";

import { Button, Select, type SelectGroup, type SelectOption } from "@kilnui/react/porcelain";
import { Footprints, Mountain, Snail, Waves } from "lucide-react";
import { useState } from "react";

/* Select: booking a self-guided walk. The route and room drop a list below the field, as a form wants; the pace and the
   currency in the price line open in place (opening="morph"), and the long currency list gets a search field. */
const ROUTES: (SelectOption | SelectGroup)[] = [
  {
    label: "Alps",
    options: [
      { value: "tmb", label: "Tour du Mont Blanc", description: "11 days · 170 km · three countries", icon: <Mountain /> },
      { value: "haute-route", label: "Walker's Haute Route", description: "Full for 2027", icon: <Mountain />, disabled: true },
    ],
  },
  {
    label: "Britain",
    options: [
      { value: "whw", label: "West Highland Way", description: "8 days · 154 km · Milngavie to Fort William", icon: <Footprints /> },
      { value: "c2c", label: "Coast to Coast", description: "14 days · 309 km · St Bees to Robin Hood's Bay", icon: <Waves /> },
    ],
  },
];

const ROOMS: SelectOption[] = [
  { value: "dorm", label: "Bunk in a shared dorm" },
  { value: "twin", label: "Twin room" },
  { value: "single", label: "Single room" },
];

const PACES: SelectOption[] = [
  { value: "gentle", label: "Gentle", icon: <Snail />, meta: "12 km/day" },
  { value: "steady", label: "Steady", icon: <Footprints />, meta: "17 km/day" },
  { value: "brisk", label: "Brisk", icon: <Mountain />, meta: "24 km/day" },
];

const CURRENCIES: SelectGroup[] = [
  {
    label: "Along the routes",
    options: [
      { value: "EUR", label: "Euro", meta: "EUR", keywords: "france italy" },
      { value: "CHF", label: "Swiss franc", meta: "CHF", keywords: "switzerland" },
      { value: "GBP", label: "British pound", meta: "GBP", keywords: "sterling uk scotland" },
    ],
  },
  {
    label: "More",
    options: [
      { value: "USD", label: "US dollar", meta: "USD", keywords: "america" },
      { value: "CAD", label: "Canadian dollar", meta: "CAD", keywords: "canada" },
      { value: "AUD", label: "Australian dollar", meta: "AUD", keywords: "australia" },
      { value: "NZD", label: "New Zealand dollar", meta: "NZD", keywords: "new zealand" },
      { value: "JPY", label: "Japanese yen", meta: "JPY", keywords: "japan" },
      { value: "SEK", label: "Swedish krona", meta: "SEK", keywords: "sweden" },
    ],
  },
];

/** The walk's price in each currency: a set price list, not a conversion done on the page. */
const PRICES: Record<string, number> = { EUR: 1290, CHF: 1240, GBP: 1090, USD: 1390, CAD: 1890, AUD: 2090, NZD: 2290, JPY: 209000, SEK: 14700 };

export default function SelectDemo() {
  const [route, setRoute] = useState("tmb");
  const [room, setRoom] = useState("");
  const [pace, setPace] = useState("steady");
  const [currency, setCurrency] = useState("EUR");
  const [tried, setTried] = useState(false);
  const price = new Intl.NumberFormat("en-GB", { style: "currency", currency, maximumFractionDigits: 0 }).format(PRICES[currency] ?? 0);
  return (
    <form
      className="flex min-h-[27rem] w-full max-w-sm flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        setTried(true);
      }}
    >
      <Select label="Route" name="route" options={ROUTES} value={route} onValueChange={setRoute} hint="Luggage is moved between stages on every route." />
      <Select
        label="Room"
        name="room"
        options={ROOMS}
        value={room}
        onValueChange={setRoom}
        placeholder="Choose a room"
        required
        error={tried && !room ? "Choose where you'd like to sleep." : undefined}
      />
      <div className="flex items-end justify-between gap-3">
        <Select opening="morph" label="Pace" size="sm" name="pace" options={PACES} value={pace} onValueChange={setPace} />
        <Select
          opening="morph"
          label="Price in"
          size="sm"
          align="end"
          options={CURRENCIES}
          value={currency}
          onValueChange={setCurrency}
          searchPlaceholder="Search currencies"
          listMaxHeight={224}
        />
      </div>
      <div className="flex items-center justify-between gap-3">
        <p className="text-label text-ink-muted">
          From <span className="font-medium tabular-nums text-ink">{price}</span> a person
        </p>
        <Button type="submit" size="sm">
          Book the walk
        </Button>
      </div>
    </form>
  );
}
