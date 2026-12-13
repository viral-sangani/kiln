/* The same scene as Kiln's number-input demo, built from the UI Stacks original. */
import { NumberInput } from "../components/text-entry/number-input";
import { useState } from "react";

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const usd = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD" });

const SEAT_PRICE = 18;

const GB_PRICE = 0.05;

export default function NumberInputDemo() {
  const [seats, setSeats] = useState(12);
  const [storage, setStorage] = useState(100);
  const total = seats * SEAT_PRICE + storage * GB_PRICE;
  return (
    <div className="flex w-full max-w-[380px] flex-col gap-4">
      <div className="grid grid-cols-2 gap-3">
        <NumberInput label="Seats" value={seats} onValueChange={setSeats} min={1} max={50} hint={`${usd(SEAT_PRICE)} each`} />
        <NumberInput
          label="Extra storage"
          variant="end"
          value={storage}
          onValueChange={setStorage}
          min={0}
          max={1000}
          step={50}
          unit="GB"
          hint={`${usd(GB_PRICE)} per GB`}
        />
      </div>
      <div className="flex items-baseline justify-between gap-3 border-t border-border pt-3">
        <span className="text-[13px] text-fg-muted">
          {count(seats, "seat", "seats")} and {storage} GB
        </span>
        <span className="text-[14px] font-medium tabular-nums text-fg">{usd(total)} a month</span>
      </div>
    </div>
  );
}
