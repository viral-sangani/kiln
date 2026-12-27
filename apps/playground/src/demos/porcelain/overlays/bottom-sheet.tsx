"use client";

import { Button } from "@kiln/ui/porcelain";
import { useState } from "react";
import { BottomSheet } from "@kiln/ui/porcelain";
import { Checkbox, FilterChips } from "@kiln/ui/porcelain";
import { SlidersHorizontal } from "lucide-react";

/* Bottom sheet: filters for a list of stays. It opens at half height; drag it, or press the handle, to see all of
   it. Show closes it through `close`. */
const STAY_TYPES = [
  { value: "home", label: "Entire home" },
  { value: "room", label: "Private room" },
  { value: "hotel", label: "Hotel" },
];

const AMENITIES = ["Wi-Fi", "Kitchen", "Washer", "Free parking", "Air conditioning", "Workspace", "Pool", "EV charger"];

export default function BottomSheetDemo() {
  const [types, setTypes] = useState<string[]>(["home"]);
  const [amenities, setAmenities] = useState<string[]>(["Wi-Fi"]);
  const count = 140 - types.length * 12 - amenities.length * 9;
  return (
    <div className="flex flex-col items-center gap-3">
      <BottomSheet
        trigger={
          <Button variant="secondary" leadingIcon={<SlidersHorizontal />}>
            Filters
          </Button>
        }
        title="Filters"
        description={`${count} stays match`}
      >
        {({ close }) => (
          <div className="flex flex-col gap-6">
            <FilterChips aria-label="Type of place" options={STAY_TYPES} value={types} onValueChange={setTypes} multiple />
            <fieldset className="flex flex-col gap-3">
              <legend className="mb-3 text-label font-medium text-ink-muted">Amenities</legend>
              {AMENITIES.map((a) => (
                <Checkbox
                  key={a}
                  label={a}
                  checked={amenities.includes(a)}
                  onCheckedChange={(on) => setAmenities(on ? [...amenities, a] : amenities.filter((x) => x !== a))}
                />
              ))}
            </fieldset>
            <Button size="lg" onClick={close}>
              Show {count} stays
            </Button>
          </div>
        )}
      </BottomSheet>
      <p aria-live="polite" className="text-label text-ink-muted">
        {types.length + amenities.length} filters on
      </p>
    </div>
  );
}
