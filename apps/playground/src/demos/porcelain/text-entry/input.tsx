"use client";

import { Button, Input, Textarea } from "@kilnui/react/porcelain";
import { Bike, Mail } from "lucide-react";
import { useState, type FormEvent } from "react";

type Field = "name" | "email" | "bike";
type Errors = Partial<Record<Field, string>>;
type Booking = { name: string; email: string; bike: string; notes: string };

const EMAIL = /^[^\s@,;<>]+@[^\s@,;<>]+\.[a-z]{2,}$/i;

function check(data: FormData): Errors {
  const errors: Errors = {};
  const name = String(data.get("name") ?? "").trim();
  const email = String(data.get("email") ?? "").trim();
  const bike = String(data.get("bike") ?? "").trim();
  if (!name) errors.name = "Enter the name we should ask for at the counter.";
  if (!email) errors.email = "Enter an email, so we can confirm a drop-off time.";
  else if (!EMAIL.test(email)) errors.email = "Enter an email like ines@example.com.";
  if (!bike) errors.bike = "Tell us which bike is coming in.";
  return errors;
}

export default function InputDemo() {
  const [errors, setErrors] = useState<Errors>({});
  const [booked, setBooked] = useState<Booking | null>(null);

  // Checked before the action runs: a form with errors stays put and focus goes to the first one.
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    const found = check(new FormData(event.currentTarget));
    setErrors(found);
    const first = (["name", "email", "bike"] as const).find((field) => found[field]);
    if (first) {
      event.preventDefault();
      event.currentTarget.querySelector<HTMLInputElement>(`[name="${first}"]`)?.focus();
    }
  };

  // What a server action would get. React clears the form afterwards, as it does after any form action.
  const book = (data: FormData) => {
    const text = (key: string) => String(data.get(key) ?? "").trim();
    setBooked({ name: text("name"), email: text("email"), bike: text("bike"), notes: text("notes") });
  };

  const clear = (field: Field) => () => setErrors((e) => ({ ...e, [field]: undefined }));

  return (
    <form
      noValidate
      aria-label="Book a service"
      onSubmit={onSubmit}
      action={book}
      onReset={() => setErrors({})}
      className="flex w-full max-w-[380px] flex-col gap-4"
    >
      <Input name="name" label="Your name" autoComplete="name" required error={errors.name} onValueChange={clear("name")} />
      <Input
        name="email"
        type="email"
        label="Email"
        autoComplete="email"
        placeholder="ines@example.com"
        leadingIcon={<Mail />}
        clearable
        required
        error={errors.email}
        onValueChange={clear("email")}
      />
      <Input
        name="bike"
        label="Bike"
        placeholder="Make and model"
        leadingIcon={<Bike />}
        required
        error={errors.bike}
        hint="e.g. Surly Long Haul Trucker, 2019"
        onValueChange={clear("bike")}
      />
      <Textarea name="notes" label="What needs doing?" placeholder="Gears skip on the small cog, front brake squeals." maxLength={280} minRows={2} />
      <div className="flex justify-end gap-2">
        <Button type="reset" variant="ghost">
          Clear
        </Button>
        <Button type="submit">Book service</Button>
      </div>
      <p role="status" className="text-label text-ink-muted empty:hidden">
        {booked ? `Booked: ${booked.bike} for ${booked.name}. We’ll email ${booked.email} with a drop-off time.` : ""}
      </p>
    </form>
  );
}
