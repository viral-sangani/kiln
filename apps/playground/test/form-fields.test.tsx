// How fields take part in a form (packages/kiln/src/core/form-fields.tsx): what posts, what a reset puts back, and what
// stops a form with a missing value.
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useRef, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { MotionConfig } from "motion/react";
import { Controller, useForm } from "react-hook-form";
import type { ReactNode } from "react";
import { Checkbox, ChipInput, CopyField, CurrencyInput, InlineEdit, Input, NumberInput, OtpInput, PasswordInput, Rating, SearchInput, ShortcutRecorder, SignaturePad, Slider, Textarea } from "@kilnui/react/porcelain";
import type { CopyFieldHandle } from "@kilnui/react/porcelain";
import { FormValue, useFormReset } from "../../../packages/kiln/src/core/form-fields";
import { violations } from "./axe";
import BookingDemo from "../src/demos/porcelain/text-entry/input";

const still = (node: ReactNode) => <MotionConfig reducedMotion="always">{node}</MotionConfig>;

const posted = (form: HTMLElement) => [...new FormData(form as HTMLFormElement).entries()].map(([name, value]) => `${name}=${String(value)}`);

function Picker({ name = "size", required, disabled, start = "", onMissing }: { name?: string; required?: boolean; disabled?: boolean; start?: string; onMissing?: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const [value, setValue] = useState(start);
  useFormReset(root, () => setValue(start));
  return (
    <div ref={root} className="relative">
      <button type="button" onClick={() => setValue("large")}>
        {value || "Pick a size"}
      </button>
      <FormValue name={name} value={value} required={required} disabled={disabled} onMissing={onMissing} />
    </div>
  );
}

describe("FormValue", () => {
  it("posts one value, several under one name, an empty one for an empty string, and nothing for none", () => {
    render(
      <form aria-label="Order">
        <FormValue name="one" value="a" />
        <FormValue name="many" value={["a", "b"]} />
        <FormValue name="empty" value="" />
        <FormValue name="none" value={null} />
        <FormValue name="list" value={[]} />
        <FormValue value="unnamed" />
      </form>,
    );
    expect(posted(screen.getByRole("form"))).toEqual(["one=a", "many=a", "many=b", "empty="]);
  });

  it("posts nothing while disabled, on its own or in a disabled fieldset", () => {
    render(
      <form aria-label="Order">
        <FormValue name="own" value="a" disabled />
        <fieldset disabled>
          <FormValue name="theirs" value="a" />
        </fieldset>
      </form>,
    );
    expect(posted(screen.getByRole("form"))).toEqual([]);
  });

  it("stops the form while a required value is missing, points at the field, and lets it go once there is one", async () => {
    const onMissing = vi.fn();
    const { container } = render(
      <form aria-label="Order">
        <Picker required onMissing={onMissing} />
      </form>,
    );
    const form = screen.getByRole<HTMLFormElement>("form");
    expect(form.checkValidity()).toBe(false);
    act(() => form.querySelector<HTMLInputElement>("input[required]")!.focus());
    expect(onMissing).toHaveBeenCalledOnce();
    expect(await violations(container)).toEqual([]);
    fireEvent.click(screen.getByRole("button"));
    expect(form.checkValidity()).toBe(true);
    expect(posted(form)).toEqual(["size=large"]);
  });
});

describe("useFormReset", () => {
  it("puts the field back when its form is reset, by a button or by script, and leaves another form's fields", () => {
    render(
      <>
        <form aria-label="Order">
          <Picker start="small" />
          <button type="reset">Reset</button>
        </form>
        <form aria-label="Other">
          <Picker start="medium" />
        </form>
      </>,
    );
    const [order, other] = screen.getAllByRole<HTMLFormElement>("form");
    const pick = () => screen.getAllByRole("button", { name: /small|medium|large/ }).forEach((b) => fireEvent.click(b));
    pick();
    expect([posted(order!), posted(other!)]).toEqual([["size=large"], ["size=large"]]);
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect([posted(order!), posted(other!)]).toEqual([["size=small"], ["size=large"]]);
    act(() => other!.reset());
    expect(posted(other!)).toEqual(["size=medium"]);
  });

  it("stays put when the page cancels the reset", () => {
    render(
      <form aria-label="Order" onReset={(event) => event.preventDefault()}>
        <Picker start="small" />
      </form>,
    );
    fireEvent.click(screen.getByRole("button", { name: "small" }));
    act(() => screen.getByRole<HTMLFormElement>("form").reset());
    expect(posted(screen.getByRole("form"))).toEqual(["size=large"]);
  });

  it("goes back after a React form action, as native fields do", async () => {
    const seen: string[] = [];
    render(
      <form aria-label="Order" action={async (data) => void seen.push(String(data.get("size")))}>
        <Picker start="small" />
        <button type="submit">Send</button>
      </form>,
    );
    fireEvent.click(screen.getByRole("button", { name: "small" }));
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Send" })));
    expect(seen).toEqual(["large"]);
    expect(screen.getByRole("button", { name: "small" })).toBeTruthy();
  });
});

// The native fields: without `value` the control is the browser's own, so what a form library writes through the ref
// shows, and the parts drawn from it (the clear button, the counter, the strength meter) follow what is really there.
describe("Native text fields in a form", () => {
  type Booking = { name: string; notes: string; secret: string };
  const BOOKING: Booking = { name: "Ines Duarte", notes: "Rear brake rubs", secret: "" };

  function Booked({ onForm }: { onForm: (form: ReturnType<typeof useForm<Booking>>) => void }) {
    const form = useForm<Booking>({ defaultValues: BOOKING });
    onForm(form);
    return (
      <form aria-label="Booking" onSubmit={form.handleSubmit(() => {})}>
        <Input label="Name" clearable {...form.register("name")} />
        <Textarea label="Notes" maxLength={120} {...form.register("notes")} />
        <PasswordInput label="Password" meter={false} {...form.register("secret")} />
      </form>
    );
  }

  it("shows react-hook-form's defaults, reset() and setValue(), with the clear button and counter following", async () => {
    let form!: ReturnType<typeof useForm<Booking>>;
    const { container } = render(still(<Booked onForm={(f) => (form = f)} />));
    const name = screen.getByLabelText<HTMLInputElement>("Name");
    const notes = screen.getByLabelText<HTMLTextAreaElement>("Notes");
    expect(name.value).toBe("Ines Duarte");
    expect(notes.value).toBe("Rear brake rubs");
    expect(screen.getByRole("button", { name: "Clear" })).toBeTruthy();
    expect(container.textContent).toContain("15/120");

    act(() => form.setValue("notes", "Squeaks on the left"));
    expect(notes.value).toBe("Squeaks on the left");
    expect(container.textContent).toContain("19/120");

    act(() => form.reset({ name: "", notes: "", secret: "" }));
    expect(name.value).toBe("");
    await waitFor(() => expect(screen.queryByRole("button", { name: "Clear" })).toBeNull());
    expect(container.textContent).toContain("0/120");
    expect(await violations(container)).toEqual([]);
  });

  it("clears like typing: react-hook-form and onValueChange hear the empty value", () => {
    let form!: ReturnType<typeof useForm<Booking>>;
    render(still(<Booked onForm={(f) => (form = f)} />));
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(form.getValues("name")).toBe("");
    cleanup();
    const onValueChange = vi.fn();
    render(still(<Input aria-label="Frame size" clearable defaultValue="54 cm" onValueChange={onValueChange} />));
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(onValueChange).toHaveBeenLastCalledWith("");
    expect(screen.getByLabelText<HTMLInputElement>("Frame size").value).toBe("");
  });

  it("goes back to its default on a form reset, and the parts drawn from it follow", async () => {
    const { container } = render(
      still(
        <form aria-label="Booking">
          <Input label="Name" name="name" clearable defaultValue="Ines Duarte" />
          <Textarea label="Notes" name="notes" maxLength={120} defaultValue="Rear brake rubs" />
          <button type="reset">Start over</button>
        </form>,
      ),
    );
    const name = screen.getByLabelText<HTMLInputElement>("Name");
    fireEvent.change(name, { target: { value: "" } });
    fireEvent.change(screen.getByLabelText("Notes"), { target: { value: "" } });
    await waitFor(() => expect(screen.queryByRole("button", { name: "Clear" })).toBeNull());
    expect(container.textContent).toContain("0/120");
    act(() => screen.getByRole<HTMLFormElement>("form").reset());
    expect(name.value).toBe("Ines Duarte");
    expect(screen.getByRole("button", { name: "Clear" })).toBeTruthy();
    expect(container.textContent).toContain("15/120");
    expect(posted(screen.getByRole("form"))).toEqual(["name=Ines Duarte", "notes=Rear brake rubs"]);
  });

  it("keeps a caller's ref and its own: the clear button still empties the field", () => {
    let held: HTMLInputElement | null = null;
    render(still(<Input aria-label="Serial number" clearable defaultValue="WTU123" ref={(node) => void (held = node)} />));
    expect(held).toBe(screen.getByLabelText("Serial number"));
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(held!.value).toBe("");
    expect(document.activeElement).toBe(held);
  });
});

// Fields that format what they show or gather several values: they post a plain value through FormValue, nothing while
// disabled, can be required, and go back on a form reset.
describe("Formatted and gathered fields in a form", () => {
  it("Number input reads the locale's marks, takes a percent as typed, can be emptied, and posts a plain number", () => {
    const onValueChange = vi.fn();
    render(
      still(
        <form aria-label="Quote">
          <NumberInput label="Discount" name="discount" defaultValue={0.5} formatOptions={{ style: "percent" }} onValueChange={onValueChange} />
          <NumberInput label="Labour hours" name="hours" locale="de-DE" defaultValue={1.5} step={0.25} />
        </form>,
      ),
    );
    const discount = screen.getByRole<HTMLInputElement>("spinbutton", { name: "Discount" });
    expect(discount.value).toBe("50%");
    fireEvent.change(discount, { target: { value: "60" } });
    fireEvent.blur(discount);
    expect(discount.value).toBe("60%");
    expect(onValueChange).toHaveBeenLastCalledWith(0.6);
    const hours = screen.getByRole<HTMLInputElement>("spinbutton", { name: "Labour hours" });
    expect(hours.value).toBe("1,5");
    fireEvent.change(hours, { target: { value: "2,75" } });
    fireEvent.keyDown(hours, { key: "Enter" });
    expect(posted(screen.getByRole("form"))).toEqual(["discount=0.6", "hours=2.75"]);
    fireEvent.change(discount, { target: { value: "" } });
    fireEvent.blur(discount);
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    expect(discount.value).toBe("");
    expect(posted(screen.getByRole("form"))).toEqual(["hours=2.75"]);
    act(() => screen.getByRole<HTMLFormElement>("form").reset());
    expect(discount.value).toBe("50%");
    expect(posted(screen.getByRole("form"))).toEqual(["discount=0.5", "hours=1.5"]);
  });

  it("Number input posts nothing while disabled and stops the form while required and empty", () => {
    render(
      <form aria-label="Order">
        <NumberInput aria-label="Wheels" name="wheels" defaultValue={2} disabled />
        <NumberInput aria-label="Tubes" name="tubes" defaultValue={null} required />
      </form>,
    );
    const form = screen.getByRole<HTMLFormElement>("form");
    expect(posted(form)).toEqual([]);
    expect(form.checkValidity()).toBe(false);
    fireEvent.keyDown(screen.getByRole("spinbutton", { name: "Tubes" }), { key: "ArrowUp" });
    expect(form.checkValidity()).toBe(true);
    expect(posted(form)).toEqual(["tubes=0"]);
  });

  it("Number input works with react-hook-form's Controller, reset() and setValue()", () => {
    let form!: ReturnType<typeof useForm<{ bikes: number | null }>>;
    function Repairs() {
      form = useForm<{ bikes: number | null }>({ defaultValues: { bikes: 2 } });
      return (
        <Controller
          control={form.control}
          name="bikes"
          render={({ field }) => <NumberInput aria-label="Bikes" min={1} value={field.value} onValueChange={field.onChange} onBlur={field.onBlur} ref={field.ref} />}
        />
      );
    }
    render(still(<Repairs />));
    const bikes = screen.getByRole<HTMLInputElement>("spinbutton", { name: "Bikes" });
    fireEvent.keyDown(bikes, { key: "ArrowUp" });
    expect(form.getValues("bikes")).toBe(3);
    act(() => form.setValue("bikes", 5));
    expect(bikes.value).toBe("5");
    act(() => form.reset());
    expect(bikes.value).toBe("2");
  });

  it("Number input's pill look turns minus into remove at the minimum", () => {
    const onRemove = vi.fn();
    render(still(<NumberInput variant="pill" aria-label="Quantity, Chain checker" min={1} defaultValue={2} onRemove={onRemove} />));
    fireEvent.keyDown(screen.getByRole("spinbutton"), { key: "ArrowDown" });
    fireEvent.click(screen.getByRole("button", { name: "Remove Chain checker" }));
    expect(onRemove).toHaveBeenCalledOnce();
  });

  it("Currency input keeps a minus, posts a plain number, keeps working with a caller's ref and goes back on reset", () => {
    const onValueChange = vi.fn();
    let held: HTMLInputElement | null = null;
    render(
      still(
        <form aria-label="Refund">
          <CurrencyInput label="Adjustment" name="amount" currencyName="currency" defaultValue={-50} onValueChange={onValueChange} ref={(node) => void (held = node)} />
        </form>,
      ),
    );
    const field = screen.getByLabelText<HTMLInputElement>("Adjustment");
    expect(held).toBe(field);
    expect(field.value).toBe("-50.00");
    fireEvent.change(field, { target: { value: "-1234.5", selectionStart: 7 } });
    expect(field.value).toBe("-1,234.5");
    expect(onValueChange).toHaveBeenLastCalledWith(-1234.5);
    expect(posted(screen.getByRole("form"))).toEqual(["amount=-1234.50", "currency=USD"]);
    act(() => screen.getByRole<HTMLFormElement>("form").reset());
    expect(field.value).toBe("-50.00");
  });

  it("Currency input reads and posts a German amount, and posts nothing while disabled", () => {
    render(
      still(
        <form aria-label="Booking">
          <CurrencyInput label="Deposit" name="deposit" locale="de-DE" defaultCurrency="EUR" defaultValue={null} />
          <CurrencyInput label="Old balance" name="old" defaultValue={12} disabled />
        </form>,
      ),
    );
    fireEvent.change(screen.getByLabelText("Deposit"), { target: { value: "1234,5" } });
    expect(screen.getByLabelText<HTMLInputElement>("Deposit").value).toBe("1.234,5");
    expect(posted(screen.getByRole("form"))).toEqual(["deposit=1234.50"]);
  });

  it("OTP input posts nothing while disabled, needs every cell when required, and goes back on reset", () => {
    render(
      still(
        <form aria-label="Verify">
          <OtpInput name="code" length={4} required defaultValue="" />
          <OtpInput name="old" length={4} aria-label="Old code" defaultValue="1234" disabled />
        </form>,
      ),
    );
    const form = screen.getByRole<HTMLFormElement>("form");
    expect(form.checkValidity()).toBe(false);
    const first = screen.getAllByLabelText(/Character 1 of 4/)[0]!;
    fireEvent.change(first, { target: { value: "48" } });
    expect(form.checkValidity()).toBe(false);
    fireEvent.paste(first, { clipboardData: { getData: () => "4821" } });
    expect(form.checkValidity()).toBe(true);
    expect(posted(form)).toEqual(["code=4821"]);
    act(() => form.reset());
    expect(posted(form)).toEqual(["code="]);
  });

  it("Chip input posts every chip under its name, nothing while disabled, and goes back on reset", () => {
    render(
      still(
        <form aria-label="Notify">
          <ChipInput label="Send updates to" name="cc" defaultValue={["ines@example.com"]} />
          <ChipInput label="Old list" name="old" defaultValue={["tom@example.com"]} disabled />
        </form>,
      ),
    );
    const field = screen.getByLabelText("Send updates to");
    fireEvent.change(field, { target: { value: "oskar@example.com" } });
    fireEvent.keyDown(field, { key: "Enter" });
    expect(posted(screen.getByRole("form"))).toEqual(["cc=ines@example.com", "cc=oskar@example.com"]);
    act(() => screen.getByRole<HTMLFormElement>("form").reset());
    expect(posted(screen.getByRole("form"))).toEqual(["cc=ines@example.com"]);
  });

  it("Search input is a native field: react-hook-form's register, a clear and a form reset all reach it", async () => {
    let form!: ReturnType<typeof useForm<{ q: string }>>;
    function Find() {
      form = useForm<{ q: string }>({ defaultValues: { q: "derailleur" } });
      return (
        <form aria-label="Find">
          <SearchInput aria-label="Search parts" shortcut={false} {...form.register("q")} />
        </form>
      );
    }
    render(still(<Find />));
    const field = screen.getByRole<HTMLInputElement>("combobox", { name: "Search parts" });
    expect(field.value).toBe("derailleur");
    fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
    expect(form.getValues("q")).toBe("");
    act(() => form.setValue("q", "cassette"));
    expect(field.value).toBe("cassette");
    expect(screen.getByRole("button", { name: "Clear search" })).toBeTruthy();
  });
});

describe("Fields that keep their own value, in a form", () => {
  it("a field outside its form, tied by `form`, still goes back on that form's reset", () => {
    render(
      still(
        <>
          <form id="ticket" aria-label="Ticket" />
          <ChipInput label="Parts" name="parts" form="ticket" defaultValue={["chain"]} />
        </>,
      ),
    );
    const field = screen.getByLabelText("Parts");
    fireEvent.change(field, { target: { value: "cassette" } });
    fireEvent.keyDown(field, { key: "Enter" });
    const form = screen.getByRole<HTMLFormElement>("form");
    expect(posted(form)).toEqual(["parts=chain", "parts=cassette"]);
    act(() => form.reset());
    expect(posted(form)).toEqual(["parts=chain"]);
  });

  it("Copy field posts its value, nothing while disabled, gives its input to `ref` and its actions to `actionsRef`", () => {
    const input = { current: null as HTMLInputElement | null };
    const actions = { current: null as CopyFieldHandle | null };
    render(
      still(
        <form aria-label="Share">
          <CopyField label="Tracking link" name="link" value="https://shop.example/t/4821" ref={input} actionsRef={actions} />
          <CopyField label="Old link" name="old" value="https://shop.example/t/1" disabled />
        </form>,
      ),
    );
    expect(posted(screen.getByRole("form"))).toEqual(["link=https://shop.example/t/4821"]);
    expect(input.current).toBe(screen.getByRole("textbox", { name: "Tracking link" }));
    act(() => actions.current!.flash());
    expect(screen.getAllByText("Copied").length).toBeGreaterThan(0);
  });

  it("Inline edit posts the saved text, its ref is the element, and a reset puts the start back", async () => {
    const root = { current: null as HTMLDivElement | null };
    render(
      still(
        <form aria-label="Customer">
          <InlineEdit label="Name" name="name" defaultValue="Ines Duarte" ref={root} data-testid="edit" />
          <InlineEdit label="Old" name="old" defaultValue="x" disabled />
        </form>,
      ),
    );
    const form = screen.getByRole<HTMLFormElement>("form");
    expect(root.current).toBe(screen.getByTestId("edit"));
    expect(posted(form)).toEqual(["name=Ines Duarte"]);
    fireEvent.click(screen.getByRole("button", { name: "Name: Ines Duarte. Edit" }));
    const field = screen.getByRole("textbox", { name: "Name" });
    fireEvent.change(field, { target: { value: "Inês Duarte" } });
    fireEvent.keyDown(field, { key: "Enter" });
    expect(posted(form)).toEqual(["name=Inês Duarte"]);
    act(() => form.reset());
    expect(posted(form)).toEqual(["name=Ines Duarte"]);
    await waitFor(() => expect(screen.getByRole("button", { name: "Name: Ines Duarte. Edit" })).toBeTruthy());
  });

  it("Shortcut recorder posts the shortcut, nothing while disabled, and stops the form while required and empty", () => {
    render(
      still(
        <form aria-label="Keys">
          <ShortcutRecorder label="New ticket" name="new" defaultValue="mod+shift+n" />
          <ShortcutRecorder label="Old" name="old" defaultValue="mod+o" disabled />
          <ShortcutRecorder label="Search" name="search" required />
        </form>,
      ),
    );
    const form = screen.getByRole<HTMLFormElement>("form");
    expect(posted(form)).toEqual(["new=mod+shift+n", "search="]);
    expect(form.checkValidity()).toBe(false);
  });

  it("Signature pad posts the signature as SVG, stops the form while required and unsigned, and a reset clears it", () => {
    render(
      still(
        <form aria-label="Work order">
          <SignaturePad label="Customer signature" name="signature" required />
        </form>,
      ),
    );
    const form = screen.getByRole<HTMLFormElement>("form");
    expect(posted(form)).toEqual(["signature="]);
    expect(form.checkValidity()).toBe(false);
    fireEvent.click(screen.getByRole("tab", { name: "Type" }));
    fireEvent.change(screen.getByLabelText("Type your full name"), { target: { value: "Ines Duarte" } });
    const [entry] = posted(form);
    expect(entry).toMatch(/^signature=<svg [^]*Ines Duarte<\/text><\/svg>$/);
    expect(form.checkValidity()).toBe(true);
    act(() => form.reset());
    expect(posted(form)).toEqual(["signature="]);
  });
});

describe("Fields around a form's edges", () => {
  it("reset with a form they only name, from outside it", () => {
    render(
      still(
        <>
          <form aria-label="Review" id="review" />
          <Rating aria-label="Score" name="score" form="review" defaultValue={2} />
          <Slider aria-label="Volume" name="volume" form="review" defaultValue={40} />
        </>,
      ),
    );
    const form = screen.getByRole<HTMLFormElement>("form");
    const before = posted(form);
    expect(before).toEqual(["score=2", "volume=40"]);
    for (const name of ["Score", "Volume"]) fireEvent.keyDown(screen.getByRole("slider", { name }), { key: "End" });
    expect(posted(form)).toEqual(["score=5", "volume=100"]);
    act(() => form.reset());
    expect(posted(form)).toEqual(before);
  });

  it("turn off with a disabled fieldset, and back on with it", async () => {
    const Page = ({ off }: { off: boolean }) =>
      still(
        <fieldset disabled={off}>
          <Slider aria-label="Volume" defaultValue={40} />
        </fieldset>,
      );
    const { rerender } = render(<Page off />);
    const value = () => screen.getByRole("slider").getAttribute("aria-valuenow");
    expect(screen.getByRole("slider").getAttribute("aria-disabled")).toBe("true");
    fireEvent.keyDown(screen.getByRole("slider"), { key: "ArrowRight" });
    expect(value()).toBe("40");
    rerender(<Page off={false} />);
    await waitFor(() => expect(screen.getByRole("slider").getAttribute("aria-disabled")).not.toBe("true"));
    fireEvent.keyDown(screen.getByRole("slider"), { key: "ArrowRight" });
    expect(value()).not.toBe("40");
  });

  it("stay on in the first legend of a disabled fieldset", () => {
    render(
      still(
        <fieldset disabled>
          <legend>
            <Slider aria-label="Volume" defaultValue={40} />
          </legend>
        </fieldset>,
      ),
    );
    expect(screen.getByRole("slider").getAttribute("aria-disabled")).not.toBe("true");
  });

  it("keep a checkbox mixed when its caller does not take the click", () => {
    const onCheckedChange = vi.fn();
    render(still(<Checkbox label="All rows" checked="mixed" onCheckedChange={onCheckedChange} />));
    const box = screen.getByRole<HTMLInputElement>("checkbox");
    fireEvent.click(box);
    expect(onCheckedChange).toHaveBeenCalledWith(true);
    expect(box.indeterminate).toBe(true);
  });

  it("leave a shortcut that something else has taken", () => {
    render(still(<SearchInput aria-label="Search" shortcut="k" />));
    const box = screen.getByLabelText("Search");
    vi.spyOn(Element.prototype, "getClientRects").mockReturnValue([{}] as unknown as DOMRectList);
    const taken = (event: KeyboardEvent) => event.preventDefault();
    window.addEventListener("keydown", taken, true);
    fireEvent.keyDown(document.body, { key: "k", metaKey: true });
    expect(document.activeElement).not.toBe(box);
    window.removeEventListener("keydown", taken, true);
    fireEvent.keyDown(document.body, { key: "k", metaKey: true });
    expect(document.activeElement).toBe(box);
    vi.restoreAllMocks();
  });
});

describe("The booking form demo", () => {
  it("stops on missing fields with a message at each, then posts, says so and clears", async () => {
    render(still(<BookingDemo />));
    const form = screen.getByRole<HTMLFormElement>("form", { name: "Book a service" });
    fireEvent.click(screen.getByRole("button", { name: "Book service" }));
    expect(screen.getAllByText("Enter the name we should ask for at the counter.").length).toBeGreaterThan(0);
    expect(document.activeElement).toBe(screen.getByLabelText(/Your name/));
    fireEvent.change(screen.getByLabelText(/Your name/), { target: { value: "Ines Duarte" } });
    fireEvent.change(screen.getByLabelText(/Email/), { target: { value: "ines@example" } });
    fireEvent.change(screen.getByLabelText(/Bike/), { target: { value: "Surly Long Haul Trucker" } });
    fireEvent.click(screen.getByRole("button", { name: "Book service" }));
    expect(screen.getAllByText("Enter an email like ines@example.com.").length).toBeGreaterThan(0);
    fireEvent.change(screen.getByLabelText(/Email/), { target: { value: "ines@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Book service" }));
    await waitFor(() => expect(screen.getByText(/^Booked: Surly Long Haul Trucker for Ines Duarte\./)).toBeTruthy());
    await waitFor(() => expect(screen.getByLabelText<HTMLInputElement>(/Your name/).value).toBe(""));
    expect(await violations(form)).toEqual([]);
  });
});
