// Calendar, Date picker, Date range picker and Time picker: the keyboard grid, selection in every mode, disabled days,
// opening from the keyboard and handing focus back, presets, the time lists, and axe on every opened state.
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import { useState, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { Calendar, DatePicker, DateRangePicker, TimePicker } from "@kilnui/react/porcelain";
import { violations } from "./axe";

const still = (node: ReactNode) => <MotionConfig reducedMotion="always">{node}</MotionConfig>;
const day = (y: number, m: number, d: number) => new Date(y, m - 1, d);
const TODAY = day(2026, 3, 18);
/** The focused element's date, as its data-date. */
const focused = () => (document.activeElement as HTMLElement | null)?.dataset.date;
const press = async (key: string, init: Partial<KeyboardEventInit> = {}) => {
  await act(async () => {
    fireEvent.keyDown(document.activeElement!, { key, ...init });
  });
};
const cell = (name: string) => screen.getByRole("gridcell", { name });
/** A pointer press: jsdom's click doesn't move focus the way a browser's does. */
const tap = async (el: HTMLElement) => {
  await act(async () => {
    el.focus();
    fireEvent.click(el);
  });
};

describe("Calendar", () => {
  it("moves through the grid with the APG keys, across months", async () => {
    render(still(<Calendar defaultValue={day(2026, 3, 9)} today={TODAY} />));
    const grid = screen.getByRole("grid", { name: "March 2026" });
    expect(within(grid).getAllByRole("columnheader").map((h) => h.getAttribute("aria-label"))).toEqual(["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]);
    // The picked day holds the only tab stop.
    const stops = within(grid).getAllByRole("gridcell").filter((c) => c.tabIndex === 0);
    expect(stops.map((c) => c.dataset.date)).toEqual(["2026-03-09"]);
    act(() => stops[0].focus());
    await press("ArrowRight");
    expect(focused()).toBe("2026-03-10");
    await press("ArrowDown");
    expect(focused()).toBe("2026-03-17");
    await press("Home");
    expect(focused()).toBe("2026-03-15");
    await press("End");
    expect(focused()).toBe("2026-03-21");
    await press("PageDown");
    expect(focused()).toBe("2026-04-21");
    expect(screen.getByRole("grid", { name: "April 2026" })).toBeTruthy();
    await press("PageUp", { shiftKey: true });
    expect(focused()).toBe("2025-04-21");
    await press("PageDown", { shiftKey: true });
    // Into the next month by arrows: April 30 → May 1.
    await press("ArrowDown");
    await press("ArrowDown");
    expect(focused()).toBe("2026-05-05");
    for (let i = 0; i < 5; i++) await press("ArrowLeft");
    expect(focused()).toBe("2026-04-30");
    expect(screen.getByRole("grid", { name: "April 2026" })).toBeTruthy();
    // The month that slid in is announced.
    expect(document.querySelector("[aria-live]")?.textContent).toBe("April 2026");
  });

  it("selects one day in single mode, by click and by Enter", async () => {
    const onValueChange = vi.fn();
    render(still(<Calendar today={TODAY} onValueChange={onValueChange} />));
    await tap(cell("Tuesday, March 10, 2026"));
    expect(onValueChange).toHaveBeenLastCalledWith(day(2026, 3, 10));
    expect(cell("Tuesday, March 10, 2026").getAttribute("aria-selected")).toBe("true");
    await press("ArrowRight");
    await press("Enter");
    expect(onValueChange).toHaveBeenLastCalledWith(day(2026, 3, 11));
    expect(cell("Tuesday, March 10, 2026").getAttribute("aria-selected")).toBe("false");
    // Today is marked for assistive tech too.
    expect(cell("Wednesday, March 18, 2026").getAttribute("aria-current")).toBe("date");
  });

  it("toggles days in multiple mode", async () => {
    function Shifts() {
      const [days, setDays] = useState<Date[]>([day(2026, 3, 4)]);
      return <Calendar mode="multiple" value={days} onValueChange={setDays} today={TODAY} />;
    }
    render(still(<Shifts />));
    expect(screen.getByRole("grid").getAttribute("aria-multiselectable")).toBe("true");
    await act(async () => fireEvent.click(cell("Friday, March 6, 2026")));
    await act(async () => fireEvent.click(cell("Monday, March 2, 2026")));
    const selected = () => screen.getAllByRole("gridcell").filter((c) => c.getAttribute("aria-selected") === "true").map((c) => c.dataset.date);
    expect(selected()).toEqual(["2026-03-02", "2026-03-04", "2026-03-06"]);
    await act(async () => fireEvent.click(cell("Wednesday, March 4, 2026")));
    expect(selected()).toEqual(["2026-03-02", "2026-03-06"]);
  });

  it("picks a range in two presses, in either order, and previews it", async () => {
    const onValueChange = vi.fn();
    render(still(<Calendar mode="range" today={TODAY} onValueChange={onValueChange} />));
    await tap(cell("Thursday, March 12, 2026"));
    expect(onValueChange).toHaveBeenLastCalledWith({ from: day(2026, 3, 12) });
    expect(document.querySelector("[aria-live]")?.textContent).toMatch(/Choose an end date/);
    // Moving the keyboard previews the end; nothing is picked yet.
    await press("ArrowLeft");
    await press("ArrowLeft");
    expect(onValueChange).toHaveBeenCalledTimes(1);
    await press("Enter");
    expect(onValueChange).toHaveBeenLastCalledWith({ from: day(2026, 3, 10), to: day(2026, 3, 12) });
    const selected = screen.getAllByRole("gridcell").filter((c) => c.getAttribute("aria-selected") === "true").map((c) => c.dataset.date);
    expect(selected).toEqual(["2026-03-10", "2026-03-11", "2026-03-12"]);
    expect(document.querySelector("[aria-live]")?.textContent?.replace(/\s/g, " ")).toBe("March 10 – 12, 2026, 3 days");
  });

  it("skips disabled days with the keyboard and won't let a range span them", async () => {
    const weekend = (d: Date) => d.getDay() === 0 || d.getDay() === 6;
    const onValueChange = vi.fn();
    render(still(<Calendar mode="range" defaultValue={{ from: day(2026, 3, 13) }} isDateDisabled={weekend} min={day(2026, 3, 3)} today={TODAY} onValueChange={onValueChange} />));
    expect((cell("Saturday, March 14, 2026") as HTMLButtonElement).disabled).toBe(true);
    expect((cell("Monday, March 2, 2026") as HTMLButtonElement).disabled).toBe(true);
    act(() => (screen.getAllByRole("gridcell").find((c) => c.tabIndex === 0) as HTMLElement).focus());
    expect(focused()).toBe("2026-03-13");
    await press("ArrowRight");
    expect(focused()).toBe("2026-03-16");
    await press("Home");
    expect(focused()).toBe("2026-03-16");
    // Friday 13 to Monday 16 runs over a weekend: the press starts a new range instead.
    await press("Enter");
    expect(onValueChange).toHaveBeenLastCalledWith({ from: day(2026, 3, 16) });
    // Nothing before min.
    for (let i = 0; i < 3; i++) await press("ArrowUp");
    expect(focused()).toBe("2026-03-03");
  });

  it("starts the week on the locale's first day and names everything through Intl", () => {
    render(still(<Calendar locale="de-DE" defaultMonth={day(2026, 3, 1)} today={TODAY} />));
    const grid = screen.getByRole("grid", { name: "März 2026" });
    expect(within(grid).getAllByRole("columnheader")[0].getAttribute("aria-label")).toBe("Montag");
    // March 1, 2026 is a Sunday: on a Monday-first grid the first row starts on February 23.
    expect(within(grid).getAllByRole("gridcell")[0].dataset.date).toBe("2026-02-23");
  });

  it("jumps by month and year through the title", async () => {
    const onMonthChange = vi.fn();
    render(still(<Calendar defaultValue={day(2026, 3, 9)} today={TODAY} onMonthChange={onMonthChange} />));
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "March 2026, choose month and year" })));
    expect(document.activeElement?.getAttribute("aria-label")).toBe("March 2026");
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "2026, choose year" })));
    await waitFor(() => expect(document.activeElement?.getAttribute("aria-label")).toBe("2026"));
    await press("ArrowUp");
    await press("ArrowUp");
    await press("Enter");
    // Back on the months of 2020.
    await waitFor(() => expect(document.activeElement?.getAttribute("aria-label")).toBe("March 2020"));
    await press("ArrowRight");
    await press("Enter");
    expect(onMonthChange).toHaveBeenLastCalledWith(day(2020, 4, 1));
    await waitFor(() => expect(screen.getByRole("grid", { name: "April 2020" })).toBeTruthy());
    expect(focused()).toMatch(/^2020-04-/);
    expect(await violations()).toEqual([]);
  });

  it("keeps its arrow keys when the caller holds a ref", async () => {
    const ref = { current: null as HTMLDivElement | null };
    render(still(<Calendar ref={ref} defaultValue={day(2026, 3, 9)} today={TODAY} />));
    expect(ref.current).toBeInstanceOf(HTMLDivElement);
    const stop = screen.getAllByRole("gridcell").find((c) => c.tabIndex === 0)!;
    act(() => stop.focus());
    await press("ArrowRight");
    expect(focused()).toBe("2026-03-10");
    await press("ArrowDown");
    expect(focused()).toBe("2026-03-17");
  });

  it("takes its words from labels, and its names from the locale", () => {
    render(
      still(
        <Calendar
          defaultValue={day(2026, 3, 9)}
          today={TODAY}
          locale="de-DE"
          showToday
          labels={{ calendar: "Kalender", previousMonth: "Vorheriger Monat", nextMonth: "Nächster Monat", today: "Heute" }}
        />,
      ),
    );
    expect(screen.getByRole("group", { name: "Kalender" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Vorheriger Monat" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Nächster Monat" })).toBeTruthy();
    expect(screen.getByRole("grid", { name: "März 2026" })).toBeTruthy();
    // German weeks start on Monday.
    expect(screen.getAllByRole("columnheader")[0]!.getAttribute("aria-label")).toBe("Montag");
  });

  it("shows several months side by side and passes axe", async () => {
    const { container } = render(still(<Calendar mode="range" numberOfMonths={2} defaultValue={{ from: day(2026, 3, 27), to: day(2026, 4, 3) }} today={TODAY} />));
    expect(screen.getAllByRole("grid").map((g) => g.getAttribute("aria-label"))).toEqual(["March 2026", "April 2026"]);
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Next month" })));
    await waitFor(() => expect(screen.getAllByRole("grid").map((g) => g.getAttribute("aria-label"))).toEqual(["April 2026", "May 2026"]));
    expect(await violations(container)).toEqual([]);
  });
});

describe("Date picker", () => {
  it("opens from the keyboard on the picked day, picks with Enter and hands focus back", async () => {
    function Delivery() {
      const [date, setDate] = useState<Date | null>(day(2026, 3, 9));
      return <DatePicker label="Delivery date" value={date} onValueChange={setDate} today={TODAY} name="delivery" />;
    }
    const { container } = render(still(<Delivery />));
    const trigger = screen.getByRole("button", { name: "Delivery date Mar 9, 2026" });
    act(() => trigger.focus());
    await press("ArrowDown");
    const dialog = await screen.findByRole("dialog", { name: "Delivery date, choose a date" });
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(trigger.getAttribute("aria-controls")).toBe(dialog.id);
    await waitFor(() => expect(focused()).toBe("2026-03-09"));
    expect(await violations()).toEqual([]);
    await press("ArrowRight");
    await press("Enter");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.activeElement).toBe(trigger);
    expect(trigger.textContent).toContain("Mar 10, 2026");
    expect((container.querySelector('input[name="delivery"]') as HTMLInputElement).value).toBe("2026-03-10");
  });

  it("closes on Escape without picking, and clears", async () => {
    const onValueChange = vi.fn();
    render(still(<DatePicker label="Start date" defaultValue={day(2026, 3, 9)} onValueChange={onValueChange} today={TODAY} />));
    const trigger = screen.getByRole("button", { name: /^Start date/ });
    await act(async () => fireEvent.click(trigger));
    await waitFor(() => expect(focused()).toBe("2026-03-09"));
    await press("ArrowRight");
    const escape = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
    await act(async () => {
      document.activeElement!.dispatchEvent(escape);
    });
    // Cancelled, so a modal dialog around the picker would stay open.
    expect(escape.defaultPrevented).toBe(true);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.activeElement).toBe(trigger);
    expect(onValueChange).not.toHaveBeenCalled();
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Clear date" })));
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    expect(trigger.textContent).toContain("Pick a date");
  });

  it("mounts its panel inside the open dialog that holds it", async () => {
    render(
      still(
        <dialog open>
          <DatePicker label="Due date" defaultOpen today={TODAY} />
        </dialog>,
      ),
    );
    const panel = await screen.findByRole("dialog", { name: "Due date, choose a date" });
    expect(panel.closest("dialog[open]")).toBeTruthy();
  });
});

describe("Date range picker", () => {
  const presets = () => within(screen.getByRole("toolbar", { name: "Presets" })).getAllByRole("button");
  const preset = (name: string) => within(screen.getByRole("toolbar", { name: "Presets" })).getByRole("button", { name });

  it("applies a preset, hands focus back and posts the range", async () => {
    const onValueChange = vi.fn();
    const { container } = render(
      still(<DateRangePicker label="Report period" numberOfMonths={2} min={day(2026, 3, 1)} max={TODAY} today={TODAY} onValueChange={onValueChange} name="period" />),
    );
    const trigger = screen.getByRole("button", { name: "Report period Pick dates" });
    expect(trigger.getAttribute("aria-haspopup")).toBe("dialog");
    act(() => trigger.focus());
    await press("ArrowDown");
    await screen.findByRole("dialog", { name: "Report period, choose a range" });
    // Two months, the second holding today, where focus starts.
    expect(screen.getAllByRole("grid").map((g) => g.getAttribute("aria-label"))).toEqual(["February 2026", "March 2026"]);
    await waitFor(() => expect(focused()).toBe("2026-03-18"));
    // Presets outside min are off: March 1 is the earliest day.
    expect(presets().filter((b) => (b as HTMLButtonElement).disabled).map((b) => b.textContent)).toEqual(["Last 30 days", "Last month", "This quarter", "Year to date"]);
    expect(await violations()).toEqual([]);

    await act(async () => fireEvent.click(preset("Last 7 days")));
    expect(preset("Last 7 days").getAttribute("aria-pressed")).toBe("true");
    const selected = screen.getAllByRole("gridcell").filter((c) => c.getAttribute("aria-selected") === "true").map((c) => c.dataset.date);
    expect(selected).toEqual(["2026-03-12", "2026-03-13", "2026-03-14", "2026-03-15", "2026-03-16", "2026-03-17", "2026-03-18"]);
    expect(screen.getByText("7 days")).toBeTruthy();
    // Nothing is applied until Apply.
    expect(onValueChange).not.toHaveBeenCalled();
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Apply" })));
    expect(onValueChange).toHaveBeenLastCalledWith({ from: day(2026, 3, 12), to: day(2026, 3, 18) });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.activeElement).toBe(trigger);
    expect(trigger.textContent?.replace(/\s/g, " ")).toContain("Mar 12 – 18, 2026");
    expect((container.querySelector('input[name="period"]') as HTMLInputElement).value).toBe("2026-03-12/2026-03-18");
  });

  it("moves between presets with the arrows as one Tab stop", async () => {
    render(still(<DateRangePicker aria-label="Stay" numberOfMonths={2} min={day(2026, 3, 1)} today={TODAY} defaultOpen />));
    await screen.findByRole("dialog", { name: "Stay, choose a range" });
    expect(presets().filter((b) => b.tabIndex === 0).map((b) => b.textContent)).toEqual(["Today"]);
    act(() => preset("Today").focus());
    await press("ArrowDown");
    expect(document.activeElement?.textContent).toBe("Yesterday");
    await press("ArrowDown");
    await press("ArrowDown");
    // Last 30 days is off, so the arrows skip it.
    expect(document.activeElement?.textContent).toBe("This month");
    await press("Home");
    expect(document.activeElement?.textContent).toBe("Today");
    await press("ArrowUp");
    expect(document.activeElement?.textContent).toBe("This month");
    expect(presets().filter((b) => b.tabIndex === 0).map((b) => b.textContent)).toEqual(["This month"]);
  });

  it("picks a range in the months, and Escape cancels it", async () => {
    const onValueChange = vi.fn();
    render(still(<DateRangePicker label="Trip" numberOfMonths={2} today={TODAY} onValueChange={onValueChange} />));
    const trigger = screen.getByRole("button", { name: "Trip Pick dates" });
    await act(async () => fireEvent.click(trigger));
    await waitFor(() => expect(focused()).toBe("2026-03-18"));
    const apply = () => screen.getByRole("button", { name: "Apply" }) as HTMLButtonElement;
    expect(apply().disabled).toBe(true);
    await press("Enter");
    expect(screen.getByText("Pick an end date")).toBeTruthy();
    await press("ArrowRight");
    await press("ArrowRight");
    await press("Enter");
    expect(screen.getByText("3 days")).toBeTruthy();
    expect(apply().disabled).toBe(false);
    const escape = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
    await act(async () => {
      document.activeElement!.dispatchEvent(escape);
    });
    expect(escape.defaultPrevented).toBe(true);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.activeElement).toBe(trigger);
    expect(onValueChange).not.toHaveBeenCalled();
    // Opening again starts from the applied range: none.
    await act(async () => fireEvent.click(trigger));
    await screen.findByRole("dialog");
    expect(apply().disabled).toBe(true);
  });

  it("applies at once without confirm, from a preset or the end of a range", async () => {
    function Stay() {
      const [range, setRange] = useState<{ from: Date; to: Date } | null>(null);
      return (
        <>
          <DateRangePicker label="Stay" numberOfMonths={1} confirm={false} value={range} onValueChange={setRange} today={TODAY} />
          <output>{range ? `${range.from.getDate()}-${range.to.getDate()}` : "none"}</output>
        </>
      );
    }
    render(still(<Stay />));
    const trigger = screen.getByRole("button", { name: /^Stay/ });
    await act(async () => fireEvent.click(trigger));
    await screen.findByRole("dialog");
    expect(screen.queryByRole("button", { name: "Apply" })).toBeNull();
    await act(async () => fireEvent.click(preset("Yesterday")));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.querySelector("output")?.textContent).toBe("17-17");
    await act(async () => fireEvent.click(trigger));
    await screen.findByRole("dialog");
    await tap(cell("Friday, March 20, 2026"));
    await tap(cell("Sunday, March 22, 2026"));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.querySelector("output")?.textContent).toBe("20-22");
    expect(document.activeElement).toBe(trigger);
  });
});

describe("Time picker", () => {
  const BOOKED = ["10:30", "11:00"];
  const activeOption = () => {
    const list = screen.getByRole("listbox");
    return document.getElementById(list.getAttribute("aria-activedescendant") ?? "")?.textContent;
  };

  it("opens a list from the keyboard, skips booked times, jumps and picks", async () => {
    const onValueChange = vi.fn();
    const { container } = render(
      still(
        <TimePicker
          label="Appointment"
          defaultValue="09:30"
          step={30}
          min="09:00"
          max="17:00"
          isTimeDisabled={(t) => BOOKED.includes(t)}
          onValueChange={onValueChange}
          name="appointment"
        />,
      ),
    );
    const trigger = screen.getByRole("button", { name: "Appointment 9:30 AM" });
    expect(trigger.getAttribute("aria-haspopup")).toBe("listbox");
    act(() => trigger.focus());
    await press("ArrowDown");
    const list = await screen.findByRole("listbox", { name: "Appointment" });
    expect(document.activeElement).toBe(list);
    expect(trigger.getAttribute("aria-controls")).toBe(list.id);
    const options = within(list).getAllByRole("option");
    expect(options[0].textContent).toBe("9:00 AM");
    expect(options[options.length - 1].textContent).toBe("5:00 PM");
    expect(within(list).getByRole("option", { name: "10:30 AM" }).getAttribute("aria-disabled")).toBe("true");
    expect(within(list).getByRole("option", { selected: true }).textContent).toBe("9:30 AM");
    expect(activeOption()).toBe("9:30 AM");
    expect(await violations()).toEqual([]);

    await press("ArrowDown");
    expect(activeOption()).toBe("10:00 AM");
    await press("ArrowDown");
    expect(activeOption()).toBe("11:30 AM");
    await press("End");
    expect(activeOption()).toBe("5:00 PM");
    await press("Home");
    expect(activeOption()).toBe("9:00 AM");
    await press("PageDown");
    expect(activeOption()).toBe("10:00 AM");
    // Typing jumps to the next time that starts with it.
    await press("2");
    expect(activeOption()).toBe("2:00 PM");
    await press("Enter");
    expect(onValueChange).toHaveBeenLastCalledWith("14:00");
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
    expect(document.activeElement).toBe(trigger);
    expect((container.querySelector('input[name="appointment"]') as HTMLInputElement).value).toBe("14:00");
  });

  it("types a time into hour and minute boxes, and says when it is outside the limits", async () => {
    const onValueChange = vi.fn();
    render(still(<TimePicker label="Leave the hut" typeable min="05:00" max="10:00" onValueChange={onValueChange} name="setOff" />));
    const hours = screen.getByRole("spinbutton", { name: "Hours" });
    const minutes = screen.getByRole("spinbutton", { name: "Minutes" });
    // The label points at the hour box, so it names the field.
    expect(screen.getAllByLabelText("Leave the hut")).toContain(hours);
    act(() => hours.focus());
    await press("6");
    // A 6 can't start a two-digit hour, so the minutes come next.
    expect(document.activeElement).toBe(minutes);
    await press("4");
    await press("5");
    expect(onValueChange).toHaveBeenLastCalledWith("06:45");
    expect(screen.queryByText(/Pick a time from/)).toBeNull();
    // Up steps the hour: 11 is past the latest time.
    act(() => hours.focus());
    for (let i = 0; i < 5; i++) await press("ArrowUp");
    expect(onValueChange).toHaveBeenLastCalledWith("11:45");
    // Shown under the field and announced.
    expect(screen.getByRole("status").textContent).toBe("Pick a time from 5:00 AM to 10:00 AM.");
    expect(hours.getAttribute("aria-invalid")).toBe("true");
  });

  it("opens the list from the typed boxes with the button beside them", async () => {
    render(still(<TimePicker label="Ferry" typeable defaultValue="09:30" step={30} />));
    await tap(screen.getByRole("button", { name: "Show times" }));
    expect(screen.getByRole("listbox")).toBeTruthy();
    await tap(screen.getByRole("option", { name: /^10:00\sAM/ }));
    expect((screen.getByRole("spinbutton", { name: "Hours" }) as HTMLInputElement).value).toBe("10");
    expect((screen.getByRole("spinbutton", { name: "Minutes" }) as HTMLInputElement).value).toBe("00");
  });

  it("writes a 24-hour clock and closes on Escape without a change", async () => {
    const onValueChange = vi.fn();
    render(still(<TimePicker label="Departure" locale="en-GB" step={60} defaultValue="16:00" onValueChange={onValueChange} />));
    const trigger = screen.getByRole("button", { name: "Departure 16:00" });
    await act(async () => fireEvent.click(trigger));
    const list = await screen.findByRole("listbox", { name: "Departure" });
    expect(within(list).getAllByRole("option").map((o) => o.textContent).slice(0, 3)).toEqual(["00:00", "01:00", "02:00"]);
    await press("ArrowUp");
    expect(activeOption()).toBe("15:00");
    const escape = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
    await act(async () => {
      document.activeElement!.dispatchEvent(escape);
    });
    expect(escape.defaultPrevented).toBe(true);
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
    expect(document.activeElement).toBe(trigger);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("sets hours, minutes and AM or PM in columns", async () => {
    function Reminder() {
      const [time, setTime] = useState<string | null>("16:30");
      return (
        <>
          <TimePicker label="Reminder" view="columns" step={15} hourCycle={12} value={time} onValueChange={setTime} />
          <output>{time ?? "none"}</output>
        </>
      );
    }
    render(still(<Reminder />));
    const trigger = screen.getByRole("button", { name: "Reminder 4:30 PM" });
    act(() => trigger.focus());
    await press("ArrowDown");
    await screen.findByRole("dialog", { name: "Reminder, choose a time" });
    const hours = screen.getByRole("listbox", { name: "Reminder, hours" });
    expect(document.activeElement).toBe(hours);
    expect(within(hours).getByRole("option", { selected: true }).textContent).toBe("4");
    expect(await violations()).toEqual([]);
    await press("ArrowDown");
    expect(within(hours).getByRole("option", { selected: true }).textContent).toBe("5");
    await press("ArrowRight");
    const minutes = screen.getByRole("listbox", { name: "Reminder, minutes" });
    expect(document.activeElement).toBe(minutes);
    expect(within(minutes).getAllByRole("option").map((o) => o.textContent)).toEqual(["00", "15", "30", "45"]);
    await press("ArrowDown");
    await press("ArrowRight");
    expect(document.activeElement).toBe(screen.getByRole("listbox", { name: "Reminder, AM or PM" }));
    await press("ArrowUp");
    // Nothing changes until Set (or Enter).
    expect(document.querySelector("output")?.textContent).toBe("16:30");
    await press("Enter");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.querySelector("output")?.textContent).toBe("05:45");
    expect(document.activeElement).toBe(trigger);
  });

  it("turns off hours and minutes outside min and max in columns", async () => {
    render(still(<TimePicker label="Shift start" view="columns" hourCycle={24} step={30} min="09:00" max="17:00" defaultValue="17:00" defaultOpen />));
    const hours = await screen.findByRole("listbox", { name: "Shift start, hours" });
    const off = (list: HTMLElement) => within(list).getAllByRole("option").filter((o) => o.getAttribute("aria-disabled") === "true").map((o) => o.textContent);
    expect(off(hours)).toEqual(["00", "01", "02", "03", "04", "05", "06", "07", "08", "18", "19", "20", "21", "22", "23"]);
    // At 17 only :00 is in range.
    expect(off(screen.getByRole("listbox", { name: "Shift start, minutes" }))).toEqual(["30"]);
    act(() => hours.focus());
    await press("Home");
    expect(within(hours).getByRole("option", { selected: true }).textContent).toBe("09");
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Set" })));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(screen.getByRole("button", { name: "Shift start 09:00" })).toBeTruthy();
  });
});

describe("Date and time fields in a form", () => {
  const posted = (form: HTMLElement) => [...new FormData(form as HTMLFormElement).entries()].map(([name, value]) => `${name}=${String(value)}`);

  it("post the local day, range and time as native inputs do, nothing while disabled, and go back on reset", () => {
    render(
      still(
        <form aria-label="Walk">
          <DatePicker label="Set off" name="start" defaultValue={day(2026, 5, 9)} />
          <DateRangePicker label="Huts" name="huts" defaultValue={{ from: day(2026, 5, 9), to: day(2026, 5, 12) }} />
          <TimePicker label="Bus" name="bus" defaultValue="07:45" />
          <TimePicker label="Ferry" name="ferry" defaultValue="16:10" disabled />
        </form>,
      ),
    );
    const form = screen.getByRole<HTMLFormElement>("form", { name: "Walk" });
    expect(posted(form)).toEqual(["start=2026-05-09", "huts=2026-05-09/2026-05-12", "bus=07:45"]);
    fireEvent.click(screen.getAllByRole("button", { name: /^Clear/ })[0]!);
    // With no day it posts nothing.
    expect(posted(form)).toEqual(["huts=2026-05-09/2026-05-12", "bus=07:45"]);
    act(() => form.reset());
    expect(posted(form)).toEqual(["start=2026-05-09", "huts=2026-05-09/2026-05-12", "bus=07:45"]);
  });

  it("can be required: the form waits for a value and points at the field", () => {
    render(
      still(
        <form aria-label="Booking">
          <DatePicker label="Arrival" name="arrival" required />
        </form>,
      ),
    );
    const form = screen.getByRole<HTMLFormElement>("form", { name: "Booking" });
    expect(form.checkValidity()).toBe(false);
    act(() => form.querySelector<HTMLInputElement>("input[required]")!.focus());
    expect(document.activeElement).toBe(screen.getByRole("button", { name: /Arrival/ }));
  });
});
