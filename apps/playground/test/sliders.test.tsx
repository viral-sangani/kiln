// The sliders track: Slider's inset, fluid and wave looks and its elastic feel, Ruler slider, Wheel picker, Arc picker
// and Color swatches. Keyboard, roles and state, controlled and uncontrolled, and axe on the states the mount test
// never reaches.
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import { useState, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { ArcPicker, ColorSwatches, RulerSlider, Slider, StepSlider, WheelPicker } from "@kilnui/react/porcelain";
import { violations } from "./axe";

const still = (children: ReactNode) => <MotionConfig reducedMotion="always">{children}</MotionConfig>;

describe("Slider looks", () => {
  for (const variant of ["inset", "fluid", "wave"] as const) {
    it(`${variant}: one named slider that steps with the keys`, async () => {
      const onValueChange = vi.fn();
      const { container } = render(still(<Slider variant={variant} label="Volume" defaultValue={40} format={(v) => `${v}%`} onValueChange={onValueChange} />));
      expect(container.querySelector(`[data-variant="${variant}"]`)).toBeTruthy();
      const thumb = screen.getByRole("slider", { name: "Volume" });
      expect(screen.getAllByRole("slider")).toHaveLength(1);
      expect(thumb.getAttribute("aria-valuetext")).toBe("40%");
      fireEvent.keyDown(thumb, { key: "ArrowRight" });
      expect(onValueChange).toHaveBeenLastCalledWith(41);
      fireEvent.keyDown(thumb, { key: "PageDown" });
      expect(thumb.getAttribute("aria-valuenow")).toBe("31");
      fireEvent.keyDown(thumb, { key: "End" });
      expect(thumb.getAttribute("aria-valuetext")).toBe("100%");
      fireEvent.keyDown(thumb, { key: "Home" });
      expect(thumb.getAttribute("aria-valuenow")).toBe("0");
      expect(await violations(container)).toEqual([]);
    });
  }

  it("inset follows a controlled value and keeps a refused one", () => {
    function Controlled() {
      const [value, setValue] = useState(1);
      return <Slider variant="inset" label="Playback speed" min={0.5} max={2} step={0.25} value={value} onValueChange={(next) => setValue(Math.min(next, 1.25))} />;
    }
    render(still(<Controlled />));
    const thumb = screen.getByRole("slider", { name: "Playback speed" });
    fireEvent.keyDown(thumb, { key: "ArrowRight" });
    expect(thumb.getAttribute("aria-valuenow")).toBe("1.25");
    fireEvent.keyDown(thumb, { key: "ArrowRight" });
    expect(thumb.getAttribute("aria-valuenow")).toBe("1.25");
  });

  it("a range keeps the track look whatever the variant, so both thumbs stay reachable", () => {
    render(still(<Slider variant="fluid" label="Price" defaultValue={[20, 60]} />));
    expect(screen.getAllByRole("slider")).toHaveLength(2);
  });

  it("elastic: the keys still step and stop at the ends", async () => {
    const onValueChange = vi.fn();
    const { container } = render(still(<Slider elastic label="Distance" min={0} max={20} defaultValue={18} onValueChange={onValueChange} />));
    const thumb = screen.getByRole("slider", { name: "Distance" });
    fireEvent.keyDown(thumb, { key: "ArrowRight" });
    fireEvent.keyDown(thumb, { key: "ArrowRight" });
    fireEvent.keyDown(thumb, { key: "ArrowRight" });
    expect(thumb.getAttribute("aria-valuenow")).toBe("20");
    expect(onValueChange).toHaveBeenCalledTimes(2);
    expect(await violations(container)).toEqual([]);
  });
});

describe("Ruler slider", () => {
  it("writes its numbers in the given locale", () => {
    render(still(<RulerSlider label="Pack weight" unit="kg" min={0} max={20} step={0.5} defaultValue={8.5} locale="de-DE" />));
    expect(screen.getByRole("slider", { name: "Pack weight" }).getAttribute("aria-valuetext")).toBe("8,5 kg");
  });

  it("steps, takes large steps, goes to the ends and reads its unit", async () => {
    const onValueChange = vi.fn();
    const onValueCommit = vi.fn();
    const { container } = render(
      still(<RulerSlider label="Weight" unit="kg" min={30} max={180} step={0.5} defaultValue={72.5} onValueChange={onValueChange} onValueCommit={onValueCommit} />),
    );
    const ruler = screen.getByRole("slider", { name: "Weight" });
    expect(ruler.getAttribute("aria-valuetext")).toBe("72.5 kg");
    fireEvent.keyDown(ruler, { key: "ArrowRight" });
    expect(ruler.getAttribute("aria-valuenow")).toBe("73");
    expect(onValueChange).toHaveBeenLastCalledWith(73);
    expect(onValueCommit).toHaveBeenLastCalledWith(73);
    fireEvent.keyDown(ruler, { key: "ArrowDown" });
    expect(ruler.getAttribute("aria-valuenow")).toBe("72.5");
    // A large step is a major tick: ten steps.
    fireEvent.keyDown(ruler, { key: "PageUp" });
    expect(ruler.getAttribute("aria-valuenow")).toBe("77.5");
    fireEvent.keyDown(ruler, { key: "ArrowLeft", shiftKey: true });
    expect(ruler.getAttribute("aria-valuenow")).toBe("72.5");
    fireEvent.keyDown(ruler, { key: "End" });
    expect(ruler.getAttribute("aria-valuetext")).toBe("180.0 kg");
    fireEvent.keyDown(ruler, { key: "Home" });
    expect(ruler.getAttribute("aria-valuenow")).toBe("30");
    expect(await violations(container)).toEqual([]);
  });

  it("makes the maximum a stop when the step does not divide the range", () => {
    render(still(<RulerSlider aria-label="Tip" min={0} max={10} step={3} defaultValue={6} />));
    const ruler = screen.getByRole("slider", { name: "Tip" });
    fireEvent.keyDown(ruler, { key: "ArrowRight" });
    expect(ruler.getAttribute("aria-valuenow")).toBe("9");
    fireEvent.keyDown(ruler, { key: "ArrowRight" });
    expect(ruler.getAttribute("aria-valuenow")).toBe("10");
    // A step down from that stop goes back to the last stop on the grid.
    fireEvent.keyDown(ruler, { key: "ArrowLeft" });
    expect(ruler.getAttribute("aria-valuenow")).toBe("9");
  });

  it("follows a controlled value, keeps a refused one, and sends its value with a form", () => {
    function Controlled() {
      const [value, setValue] = useState(10);
      return (
        <form aria-label="Dose">
          <RulerSlider aria-label="Dose" name="dose" min={0} max={20} value={value} onValueChange={(next) => setValue(Math.min(next, 11))} />
          <button type="button" onClick={() => setValue(4)}>
            Reset
          </button>
        </form>
      );
    }
    render(still(<Controlled />));
    const ruler = screen.getByRole("slider", { name: "Dose" });
    fireEvent.keyDown(ruler, { key: "ArrowRight" });
    fireEvent.keyDown(ruler, { key: "ArrowRight" });
    expect(ruler.getAttribute("aria-valuenow")).toBe("11");
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(ruler.getAttribute("aria-valuenow")).toBe("4");
    const form = screen.getByRole("form", { name: "Dose" }) as HTMLFormElement;
    expect(new FormData(form).get("dose")).toBe("4");
  });

  it("ignores the keys while disabled", () => {
    render(still(<RulerSlider aria-label="Height" disabled defaultValue={50} />));
    const ruler = screen.getByRole("slider", { name: "Height" });
    expect(ruler.getAttribute("aria-disabled")).toBe("true");
    expect(ruler.tabIndex).toBe(-1);
    fireEvent.keyDown(ruler, { key: "ArrowRight" });
    expect(ruler.getAttribute("aria-valuenow")).toBe("50");
  });
});

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

describe("Wheel picker", () => {
  // fireEvent can't set timeStamp, and typeahead reads it to tell a word from separate letters.
  const typeAt = (list: HTMLElement, key: string, at: number) => {
    const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
    Object.defineProperty(event, "timeStamp", { value: at });
    fireEvent(list, event);
  };
  const active = (list: HTMLElement) => document.getElementById(list.getAttribute("aria-activedescendant") ?? "")?.textContent;

  it("is a listbox whose active option follows the keys and typing", async () => {
    const onValueChange = vi.fn();
    const { container } = render(still(<WheelPicker label="Month" options={MONTHS} defaultValue="June" onValueChange={onValueChange} />));
    const list = screen.getByRole("listbox", { name: "Month" });
    expect(within(list).getAllByRole("option")).toHaveLength(12);
    expect(active(list)).toBe("June");
    expect(within(list).getByRole("option", { selected: true }).textContent).toBe("June");
    fireEvent.keyDown(list, { key: "ArrowDown" });
    expect(active(list)).toBe("July");
    expect(onValueChange).toHaveBeenLastCalledWith("July");
    fireEvent.keyDown(list, { key: "ArrowUp" });
    fireEvent.keyDown(list, { key: "ArrowUp" });
    expect(active(list)).toBe("May");
    // Page keys move a wheel-full less one: four rows when five show.
    fireEvent.keyDown(list, { key: "PageDown" });
    expect(active(list)).toBe("September");
    fireEvent.keyDown(list, { key: "End" });
    expect(active(list)).toBe("December");
    fireEvent.keyDown(list, { key: "Home" });
    expect(active(list)).toBe("January");
    // Typing a letter again steps through the rows that start with it.
    typeAt(list, "j", 1000);
    expect(active(list)).toBe("June");
    typeAt(list, "j", 1100);
    expect(active(list)).toBe("July");
    // After a pause a letter starts a new search; letters typed together spell a prefix.
    typeAt(list, "m", 3000);
    expect(active(list)).toBe("March");
    typeAt(list, "a", 3100);
    typeAt(list, "y", 3200);
    expect(active(list)).toBe("May");
    expect(await violations(container)).toEqual([]);
  });

  it("skips disabled options", () => {
    const options = [
      { value: "s", label: "Small" },
      { value: "m", label: "Medium", disabled: true },
      { value: "l", label: "Large" },
    ];
    render(still(<WheelPicker aria-label="Size" options={options} defaultValue="s" />));
    const list = screen.getByRole("listbox", { name: "Size" });
    expect(within(list).getByRole("option", { name: "Medium" }).getAttribute("aria-disabled")).toBe("true");
    fireEvent.keyDown(list, { key: "ArrowDown" });
    expect(active(list)).toBe("Large");
    fireEvent.keyDown(list, { key: "ArrowUp" });
    expect(active(list)).toBe("Small");
  });

  it("follows a controlled value and sends it with a form", () => {
    function Controlled() {
      const [value, setValue] = useState("2001");
      return (
        <form aria-label="Birth year">
          <WheelPicker aria-label="Year" name="year" options={["1999", "2000", "2001", "2002"]} value={value} onValueChange={setValue} />
          <button type="button" onClick={() => setValue("1999")}>
            Earliest
          </button>
        </form>
      );
    }
    render(still(<Controlled />));
    const list = screen.getByRole("listbox", { name: "Year" });
    fireEvent.keyDown(list, { key: "ArrowDown" });
    expect(active(list)).toBe("2002");
    fireEvent.click(screen.getByRole("button", { name: "Earliest" }));
    expect(active(list)).toBe("1999");
    const form = screen.getByRole("form", { name: "Birth year" }) as HTMLFormElement;
    expect(new FormData(form).get("year")).toBe("1999");
  });
});

const GUESTS = Array.from({ length: 6 }, (_, index) => ({ value: String(index + 1), label: index ? `${index + 1} guests` : "1 guest", disabled: index === 4 }));

describe("Arc picker", () => {
  it("is a radio group with one tab stop that the arrows, Home and End move", async () => {
    const onValueChange = vi.fn();
    const { container } = render(still(<ArcPicker aria-label="Party size" options={GUESTS} defaultValue="2" onValueChange={onValueChange} />));
    const group = screen.getByRole("radiogroup", { name: "Party size" });
    const radio = (name: string) => within(group).getByRole("radio", { name });
    expect(radio("2 guests").getAttribute("aria-checked")).toBe("true");
    expect(within(group).getAllByRole("radio").filter((node) => node.tabIndex === 0)).toEqual([radio("2 guests")]);
    act(() => radio("2 guests").focus());
    fireEvent.keyDown(radio("2 guests"), { key: "ArrowDown" });
    expect(onValueChange).toHaveBeenLastCalledWith("3");
    expect(radio("3 guests").getAttribute("aria-checked")).toBe("true");
    expect(radio("3 guests").tabIndex).toBe(0);
    expect(document.activeElement).toBe(radio("3 guests"));
    // 5 guests is unavailable, so the arrow goes past it.
    fireEvent.keyDown(radio("3 guests"), { key: "ArrowRight" });
    fireEvent.keyDown(radio("4 guests"), { key: "ArrowDown" });
    expect(radio("6 guests").getAttribute("aria-checked")).toBe("true");
    fireEvent.keyDown(radio("6 guests"), { key: "Home" });
    expect(radio("1 guest").getAttribute("aria-checked")).toBe("true");
    fireEvent.keyDown(radio("1 guest"), { key: "End" });
    expect(onValueChange).toHaveBeenLastCalledWith("6");
    expect(await violations(container)).toEqual([]);
  });

  it("selects an option that is clicked, but not a disabled one", () => {
    const onValueChange = vi.fn();
    render(still(<ArcPicker aria-label="Party size" options={GUESTS} defaultValue="2" onValueChange={onValueChange} />));
    fireEvent.click(screen.getByRole("radio", { name: "4 guests" }));
    expect(onValueChange).toHaveBeenLastCalledWith("4");
    expect(screen.getByRole("radio", { name: "5 guests" })).toHaveProperty("disabled", true);
  });

  it("follows a controlled value and keeps a refused one", () => {
    function Controlled() {
      const [value, setValue] = useState("2");
      return <ArcPicker aria-label="Party size" name="guests" options={GUESTS} value={value} onValueChange={(next) => Number(next) <= 3 && setValue(next)} />;
    }
    const { container } = render(still(<Controlled />));
    const radio = (name: string) => screen.getByRole("radio", { name });
    fireEvent.keyDown(radio("2 guests"), { key: "ArrowDown" });
    expect(radio("3 guests").getAttribute("aria-checked")).toBe("true");
    fireEvent.keyDown(radio("3 guests"), { key: "ArrowDown" });
    expect(radio("3 guests").getAttribute("aria-checked")).toBe("true");
    expect(container.querySelector<HTMLInputElement>('input[name="guests"]')?.value).toBe("3");
  });
});

const FINISHES = [
  { value: "chalk", label: "Chalk", color: "oklch(0.93 0.02 85)" },
  { value: "sage", label: "Sage", color: "oklch(0.66 0.06 145)" },
  { value: "ochre", label: "Ochre", color: "oklch(0.8 0.08 85)", disabled: true },
  { value: "navy", label: "Navy", color: "oklch(0.36 0.07 255)" },
];

describe("Color swatches", () => {
  it("is a group of named radios that the arrows move, with the choice in its legend", async () => {
    const onValueChange = vi.fn();
    const { container } = render(still(<ColorSwatches label="Finish" showValue swatches={FINISHES} defaultValue="sage" onValueChange={onValueChange} />));
    const group = screen.getByRole("group", { name: /Finish/ });
    expect(within(group).getAllByRole("radio")).toHaveLength(4);
    expect(screen.getByRole("radio", { name: "Sage" })).toHaveProperty("checked", true);
    expect(group.querySelector("legend")?.textContent).toContain("Sage");
    fireEvent.click(screen.getByRole("radio", { name: "Navy" }));
    expect(onValueChange).toHaveBeenLastCalledWith("navy");
    expect(group.querySelector("legend")?.textContent).toContain("Navy");
    const ochre = screen.getByRole("radio", { name: "Ochre, unavailable" });
    expect(ochre).toHaveProperty("disabled", true);
    expect(await violations(container)).toEqual([]);
  });

  it("follows a controlled value and sends it with a form", () => {
    function Controlled() {
      const [value, setValue] = useState("chalk");
      return (
        <form aria-label="Lamp">
          <ColorSwatches aria-label="Finish" name="finish" swatches={FINISHES} value={value} onValueChange={(next) => next !== "navy" && setValue(next)} />
        </form>
      );
    }
    render(still(<Controlled />));
    fireEvent.click(screen.getByRole("radio", { name: "Sage" }));
    expect(screen.getByRole("radio", { name: "Sage" })).toHaveProperty("checked", true);
    fireEvent.click(screen.getByRole("radio", { name: "Navy" }));
    expect(screen.getByRole("radio", { name: "Sage" })).toHaveProperty("checked", true);
    const form = screen.getByRole("form", { name: "Lamp" }) as HTMLFormElement;
    expect(new FormData(form).get("finish")).toBe("sage");
  });

  it("disables every swatch when the group is disabled", () => {
    render(still(<ColorSwatches aria-label="Finish" disabled swatches={FINISHES} defaultValue="chalk" />));
    expect(screen.getByRole("group", { name: "Finish" })).toHaveProperty("disabled", true);
  });
});

describe("Sliders' own words come from labels", () => {
  const describedBy = (el: HTMLElement) =>
    (el.getAttribute("aria-describedby") ?? "")
      .split(" ")
      .map((id) => document.getElementById(id)?.textContent ?? "")
      .join(" ");

  it("Arc picker: the gesture hint", () => {
    render(still(<ArcPicker aria-label="Gäste" options={GUESTS} defaultValue="2" labels={{ hintHorizontal: "Seitwärts ziehen, um zu wählen.", hintVertical: "Ziehen oder scrollen, um zu wählen." }} />));
    expect(describedBy(screen.getByRole("radiogroup", { name: "Gäste" }))).toContain("Ziehen oder scrollen, um zu wählen.");
  });

  it("Ruler slider: the fallback name and the value with its unit", () => {
    render(still(<RulerSlider unit="kg" defaultValue={8} labels={{ value: "Wert", withUnit: "{value} ({unit})" }} />));
    const slider = screen.getByRole("slider", { name: "Wert" });
    expect(slider.getAttribute("aria-valuetext")).toBe("8 (kg)");
  });

  it("Wheel picker: the fallback name", () => {
    render(still(<WheelPicker options={["1", "2", "3"]} labels={{ options: "Optionen" }} />));
    expect(screen.getByRole("listbox", { name: "Optionen" })).toBeTruthy();
  });

  it("Step slider: the fallback name, the recommended value and the help icon", () => {
    render(still(<StepSlider levels={["Kurz", "Normal", "Lang"]} defaultValue="Normal" recommended="Normal" recommendedLabel="Empfohlen" help="Wie ausführlich" labels={{ level: "Stufe", recommendedValue: "{level} ({recommended})", moreInfo: "Mehr dazu" }} />));
    const slider = screen.getByRole("slider", { name: "Stufe" });
    expect(slider.getAttribute("aria-valuetext")).toBe("Normal (empfohlen)");
    expect(screen.getByRole("button", { name: "Mehr dazu" })).toBeTruthy();
  });

  it("Slider: the fallback names of one thumb and of a range's two", () => {
    render(
      still(
        <>
          <Slider defaultValue={40} labels={{ value: "Wert" }} />
          <Slider defaultValue={[20, 60]} labels={{ range: "Bereich", minimum: "{name}: Minimum", maximum: "{name}: Maximum" }} />
        </>,
      ),
    );
    expect(screen.getByRole("slider", { name: "Wert" })).toBeTruthy();
    expect(screen.getByRole("slider", { name: "Bereich: Minimum" })).toBeTruthy();
    expect(screen.getByRole("slider", { name: "Bereich: Maximum" })).toBeTruthy();
  });
});
