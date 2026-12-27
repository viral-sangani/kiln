// How fields take part in a form (packages/kiln/src/core/form-fields.tsx): what posts, what a reset puts back, and what
// stops a form with a missing value.
import { act, fireEvent, render, screen } from "@testing-library/react";
import { useRef, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { FormValue, useFormReset } from "../../../packages/kiln/src/core/form-fields";
import { violations } from "./axe";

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
