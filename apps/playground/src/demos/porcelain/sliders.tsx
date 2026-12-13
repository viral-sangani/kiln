import { useMemo, useState } from "react";
import { ArcPicker, Button, ColorSwatches, RulerSlider, WheelPicker, type ArcPickerOption, type ColorSwatchesSwatch } from "@kiln/ui/porcelain";
import type { Demo } from "../types";

/* Ruler slider: logging today's weight on a tape measure, against last week's. */

const LAST_WEEK_KG = 73.4;

function RulerSliderDemo() {
  const [weight, setWeight] = useState(72.5);
  const change = Math.round((weight - LAST_WEEK_KG) * 10) / 10;
  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <RulerSlider label="Today's weight" unit="kg" min={30} max={180} step={0.5} majorEvery={10} spacing={12} value={weight} onValueChange={setWeight} name="weight" />
      <p className="text-center text-caption leading-4 text-ink-muted">
        {change === 0 ? "Same as" : `${Math.abs(change).toFixed(1)} kg ${change < 0 ? "down on" : "up on"}`} last week ({LAST_WEEK_KG} kg)
      </p>
    </div>
  );
}

/* Wheel picker: a date of birth on three wheels; the day wheel follows the month's length. */

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const YEARS = Array.from({ length: 90 }, (_, i) => String(2010 - i));

function WheelPickerDemo() {
  const [month, setMonth] = useState("June");
  const [day, setDay] = useState("14");
  const [year, setYear] = useState("1994");
  const length = new Date(Number(year), MONTHS.indexOf(month) + 1, 0).getDate();
  const days = useMemo(() => Array.from({ length }, (_, i) => String(i + 1)), [length]);
  const shownDay = Number(day) > length ? String(length) : day;
  return (
    <fieldset className="m-0 w-full max-w-sm min-w-0 border-0 p-0">
      <legend className="mb-3 p-0 text-label font-medium leading-5 text-ink">Date of birth</legend>
      <div className="grid grid-cols-[1.5fr_0.8fr_1fr] gap-2">
        <WheelPicker aria-label="Month" options={MONTHS} value={month} onValueChange={setMonth} />
        <WheelPicker aria-label="Day" options={days} value={shownDay} onValueChange={setDay} />
        <WheelPicker aria-label="Year" options={YEARS} value={year} onValueChange={setYear} />
      </div>
      <p className="mt-3 text-caption leading-4 text-ink-muted">
        {month} {shownDay}, {year}
      </p>
    </fieldset>
  );
}

/* Arc picker: a table booking's party size on a dial; groups over eight call the restaurant instead. */

const PARTY_SIZES: ArcPickerOption[] = Array.from({ length: 10 }, (_, i) => ({
  value: String(i + 1),
  label: `${i + 1} ${i === 0 ? "guest" : "guests"}`,
  disabled: i + 1 > 8,
}));

function ArcPickerDemo() {
  const [guests, setGuests] = useState("2");
  return (
    <div className="grid w-full max-w-md grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
      <ArcPicker aria-label="Party size" options={PARTY_SIZES} value={guests} onValueChange={setGuests} name="guests" radius={240} visibleCount={5} />
      <div className="flex flex-col items-end gap-3 text-right">
        <p className="text-label leading-5 text-ink-muted">
          Friday, 8:00 pm
          <br />
          <span className="font-medium text-ink">Table for {guests}</span>
        </p>
        <Button size="sm">Reserve</Button>
      </div>
    </div>
  );
}

/* Color swatches: a lamp's finishes, one sold out, and a smaller square palette for a calendar's colour. */

const FINISHES: ColorSwatchesSwatch[] = [
  { value: "chalk", label: "Chalk", color: "#EEE9DF" },
  { value: "sage", label: "Sage", color: "#8BA888" },
  { value: "clay", label: "Clay", color: "#C46F4E" },
  { value: "ochre", label: "Ochre", color: "#C99A3A", disabled: true },
  { value: "harbour", label: "Harbour blue", color: "#2E4A6B" },
  { value: "charcoal", label: "Charcoal", color: "#383838" },
];

const CALENDAR_COLORS: ColorSwatchesSwatch[] = [
  { value: "blue", label: "Blue", color: "#2F6BFF" },
  { value: "teal", label: "Teal", color: "#12A594" },
  { value: "amber", label: "Amber", color: "#F59E0B" },
  { value: "red", label: "Red", color: "#E5484D" },
  { value: "violet", label: "Violet", color: "#7C3AED" },
  { value: "slate", label: "Slate", color: "#64748B" },
];

function ColorSwatchesDemo() {
  const [finish, setFinish] = useState("sage");
  return (
    <div className="flex w-full max-w-sm flex-col gap-6">
      <ColorSwatches label="Finish" swatches={FINISHES} value={finish} onValueChange={setFinish} size="lg" name="finish" />
      <ColorSwatches label="Calendar colour" swatches={CALENDAR_COLORS} defaultValue="teal" size="sm" shape="square" />
    </div>
  );
}

export const slidersDemos: Demo[] = [
  {
    slug: "ruler-slider",
    name: "Ruler slider",
    category: "choice",
    origin: "ported",
    summary: "Picks a precise number on a tape measure that slides under a fixed needle, with momentum, a rolling readout and a unit.",
    keywords: ["ruler", "tape measure", "scale picker", "weight picker", "height picker", "number dial", "measure slider", "momentum slider"],
    render: () => <RulerSliderDemo />,
  },
  {
    slug: "wheel-picker",
    name: "Wheel picker",
    category: "choice",
    origin: "ported",
    summary: "Picks one option on a turning 3D drum, like a phone's date wheels, by flick, scroll, tap, keys or typing.",
    keywords: ["picker wheel", "drum picker", "scroll picker", "ios picker", "date wheel", "spinner", "slot picker", "rotating list"],
    render: () => <WheelPickerDemo />,
  },
  {
    slug: "arc-picker",
    name: "Arc picker",
    category: "choice",
    origin: "ported",
    summary: "Picks one option from a short list laid along a curve that you drag or scroll like a dial, with brackets around the choice.",
    keywords: ["dial picker", "radial picker", "curved list", "rotary selector", "party size", "carousel select", "radio group"],
    render: () => <ArcPickerDemo />,
  },
  {
    slug: "color-swatches",
    name: "Color swatches",
    category: "choice",
    origin: "ported",
    summary: "Picks one colour from a small palette of swatches, such as a product's finishes, with a ring that hops to the choice.",
    keywords: ["colour swatches", "color selector", "swatch picker", "product color", "variant picker", "palette", "label colour"],
    render: () => <ColorSwatchesDemo />,
  },
];
