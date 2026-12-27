// Everyday controls: Radio group's grid and hidden label, Tabs' panel tab stop, Filter chips' names, the position rule
// in Button and Icon button, and Input's clear button. Each checks what a prop promises, in the DOM and in the
// accessibility tree, and runs axe where the prop changes what people can reach. Then the choice fields in a form: what
// each posts, what a reset puts back, and what stops a form with a missing value.
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import { useForm } from "react-hook-form";
import { describe, expect, it, vi } from "vitest";
import {
  Button,
  Checkbox,
  ColorPicker,
  Combobox,
  Dialog,
  FilterChips,
  IconButton,
  Input,
  MultiSelect,
  RadioGroup,
  Rating,
  SegmentedControl,
  Select,
  Slider,
  Switch,
  TaskCheck,
  Tabs,
} from "@kilnui/react/porcelain";
import { violations } from "./axe";

const still = (ui: ReactNode) => render(<MotionConfig reducedMotion="always">{ui}</MotionConfig>);
const classes = (el: Element) => el.className.split(/\s+/);

const THEMES = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
];

describe("Radio group", () => {
  it("lays the options out in up to `columns` columns, each at least its minimum width", async () => {
    const { container } = still(<RadioGroup label="Theme" options={THEMES} defaultValue="light" layout="cards" columns={3} />);
    const group = screen.getByRole("radiogroup", { name: "Theme" });
    expect(classes(group)).toContain("grid");
    // Three tracks of (100% - two 0.75rem gaps) / 3, never under 9rem (jsdom writes the calc() out as 33.3333% - 0.5rem).
    expect(group.getAttribute("style")).toMatch(/repeat\(auto-fill, minmax\(max\(9rem, (calc\(\(100% - 1\.5rem\) \/ 3\)|33\.333+% - 0\.5rem)\), 1fr\)\)/);
    expect(screen.getAllByRole("radio")).toHaveLength(3);
    expect(await violations(container)).toEqual([]);
  });

  it("stays a flex row without `columns`", () => {
    still(<RadioGroup label="Theme" options={THEMES} defaultValue="light" orientation="horizontal" />);
    const group = screen.getByRole("radiogroup", { name: "Theme" });
    expect(classes(group)).toContain("flex");
    expect(group.hasAttribute("style")).toBe(false);
  });

  it("hideLabel keeps the label and description for screen readers only", async () => {
    const { container } = still(
      <RadioGroup
        label="Going?"
        description="The organiser sees your answer."
        options={[
          { value: "yes", label: "Yes" },
          { value: "no", label: "No" },
        ]}
        orientation="horizontal"
        hideLabel
      />,
    );
    const group = screen.getByRole("radiogroup", { name: "Going?" });
    const description = document.getElementById(group.getAttribute("aria-describedby")!);
    expect(description?.textContent).toBe("The organiser sees your answer.");
    expect(classes(screen.getByText("Going?").parentElement!)).toContain("sr-only");
    expect(await violations(container)).toEqual([]);
  });
});

describe("Tabs", () => {
  it("makes the panel a Tab stop only while nothing in it can take focus", async () => {
    still(
      <Tabs
        label="Sections"
        items={[
          { value: "notes", label: "Notes", content: <p>Plain text only.</p> },
          { value: "form", label: "Form", content: <button type="button">Save</button> },
        ]}
      />,
    );
    const panel = () => screen.getByRole("tabpanel");
    expect(panel().getAttribute("tabindex")).toBe("0");
    await act(async () => fireEvent.click(screen.getByRole("tab", { name: "Form" })));
    expect(panel().textContent).toBe("Save");
    expect(panel().hasAttribute("tabindex")).toBe(false);
    await act(async () => fireEvent.click(screen.getByRole("tab", { name: "Notes" })));
    expect(panel().getAttribute("tabindex")).toBe("0");
  });

  it("names each panel after its tab, whatever characters the values hold", async () => {
    still(
      <Tabs
        label="Plans"
        items={[
          { value: "Free plan", label: "Free", content: <p>Up to 200 scans.</p> },
          { value: "Archive #2", label: "Archive", content: <p>Unlimited scans.</p> },
        ]}
      />,
    );
    expect(screen.getByRole("tabpanel", { name: "Free" }).textContent).toBe("Up to 200 scans.");
    await act(async () => fireEvent.click(screen.getByRole("tab", { name: "Archive" })));
    const panel = screen.getByRole("tabpanel", { name: "Archive" });
    expect(screen.getByRole("tab", { name: "Archive" }).getAttribute("aria-controls")).toBe(panel.id);
  });
});

describe("Filter chips", () => {
  const STATUSES = [
    { value: "open", label: "Open", count: 4 },
    { value: "closed", label: "Closed", count: 1250 },
  ];

  it("names each chip with its label and count as one phrase, as toggle buttons and as radios", () => {
    const { unmount } = still(<FilterChips aria-label="Filter by status" options={STATUSES} />);
    expect(screen.getByRole("button", { name: "All 1,254" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("button", { name: "Open 4" }).getAttribute("aria-pressed")).toBe("false");
    expect(screen.getByRole("button", { name: "Closed 1,250" })).toBeTruthy();
    unmount();

    still(<FilterChips aria-label="Filter by status" options={STATUSES} multiple={false} defaultValue={["open"]} />);
    expect(screen.getByRole("radio", { name: "Open 4" }).getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("radio", { name: "All 1,254" }).getAttribute("aria-checked")).toBe("false");
  });
});

describe("Button and Icon button", () => {
  it("are relative for their own layers, unless className positions them", () => {
    still(
      <>
        <IconButton aria-label="Close">×</IconButton>
        <IconButton aria-label="Dismiss" className="absolute right-3 top-3">
          ×
        </IconButton>
        <Button>Save</Button>
        <Button className="sticky top-0">Pinned</Button>
      </>,
    );
    const button = (name: string) => classes(screen.getByRole("button", { name }));
    expect(button("Close")).toContain("relative");
    expect(button("Dismiss")).toContain("absolute");
    expect(button("Dismiss")).not.toContain("relative");
    expect(button("Save")).toContain("relative");
    expect(button("Pinned")).toContain("sticky");
    expect(button("Pinned")).not.toContain("relative");
  });
});

describe("Input", () => {
  it("clears with its button: an empty value, both callbacks, and focus back in the field", async () => {
    const onValueChange = vi.fn();
    const onClear = vi.fn();
    const { container } = still(<Input label="Search invoices" type="search" clearable defaultValue="overdue" onValueChange={onValueChange} onClear={onClear} />);
    const field = screen.getByRole("searchbox", { name: "Search invoices" }) as HTMLInputElement;
    // The browser's own clear glyph would be a second clear button.
    expect(classes(field)).toContain("[&::-webkit-search-cancel-button]:hidden");
    const clear = screen.getByRole("button", { name: "Clear" });
    // A 24 px glyph with a 32 px hit area.
    expect(classes(clear)).toEqual(expect.arrayContaining(["size-6", "before:-inset-1"]));
    expect(await violations(container)).toEqual([]);

    await act(async () => fireEvent.click(clear));
    expect(field.value).toBe("");
    expect(onValueChange).toHaveBeenCalledWith("");
    expect(onClear).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(field);
    await waitFor(() => expect(screen.queryByRole("button", { name: "Clear" })).toBeNull());
  });
});

const posted = (form: HTMLElement) => [...new FormData(form as HTMLFormElement).entries()].map(([name, value]) => `${name}=${String(value)}`);
const formNamed = (name: string) => screen.getByRole<HTMLFormElement>("form", { name });

const STAGES = [
  { value: "valley", label: "Valley path" },
  { value: "ridge", label: "Ridge walk" },
  { value: "summit", label: "Summit day" },
];

describe("Filter chips' root", () => {
  it("takes a ref and native props on its outermost element, folded or not", () => {
    const flat = { current: null as HTMLDivElement | null };
    const folded = { current: null as HTMLDivElement | null };
    const TRAILS = [
      { value: "loop", label: "Loops", count: 14 },
      { value: "summit", label: "Summits", count: 6 },
      { value: "coast", label: "Coastal", count: 9 },
    ];
    render(
      <>
        <FilterChips ref={flat} aria-label="Trail type" data-testid="flat" options={TRAILS} />
        <FilterChips ref={folded} aria-label="Trail type, folded" data-testid="folded" options={TRAILS} maxVisible={1} />
      </>,
    );
    expect(flat.current).toBe(screen.getByTestId("flat"));
    expect(screen.getByTestId("flat").getAttribute("role")).toBe("group");
    expect(folded.current).toBe(screen.getByTestId("folded"));
    expect(within(folded.current!).getByRole("group", { name: "Trail type, folded" })).toBeTruthy();
  });
});

describe("Choice fields in a form", () => {
  it("Checkbox leaves its state to the browser, so a form library's value and a reset both show", async () => {
    // What react-hook-form's `register` does: it writes the default straight onto the element through the ref.
    const register = (el: HTMLInputElement | null) => {
      if (el) el.checked = true;
    };
    function Packing({ note }: { note: string }) {
      return (
        <form aria-label="Packing">
          <Checkbox label="Rain jacket" description={note} name="jacket" ref={register} />
          <Checkbox label="Gaiters" description={note} name="gaiters" defaultChecked />
        </form>
      );
    }
    const { rerender } = still(<Packing note="Wet week" />);
    const form = formNamed("Packing");
    const jacket = screen.getByRole<HTMLInputElement>("checkbox", { name: "Rain jacket" });
    const gaiters = screen.getByRole<HTMLInputElement>("checkbox", { name: "Gaiters" });
    // A later render must not undo what the library or the reset put in the box.
    rerender(
      <MotionConfig reducedMotion="always">
        <Packing note="Still wet" />
      </MotionConfig>,
    );
    expect(jacket.checked).toBe(true);
    expect(posted(form)).toEqual(["jacket=on", "gaiters=on"]);
    await act(async () => fireEvent.click(gaiters));
    expect(posted(form)).toEqual(["jacket=on"]);
    act(() => form.reset());
    rerender(
      <MotionConfig reducedMotion="always">
        <Packing note="Dry spell" />
      </MotionConfig>,
    );
    expect(gaiters.checked).toBe(true);
    expect(posted(form)).toEqual(["gaiters=on"]);
  });

  it("Checkbox works with react-hook-form's register: its defaults show, and reset puts them back", async () => {
    type Packed = { jacket: boolean; poles: boolean };
    let form!: ReturnType<typeof useForm<Packed>>;
    function Packing() {
      form = useForm<Packed>({ defaultValues: { jacket: true, poles: false } });
      return (
        <form aria-label="Packing list">
          <Checkbox label="Rain jacket" {...form.register("jacket")} />
          <Checkbox label="Walking poles" {...form.register("poles")} />
        </form>
      );
    }
    still(<Packing />);
    const jacket = screen.getByRole<HTMLInputElement>("checkbox", { name: "Rain jacket" });
    const poles = screen.getByRole<HTMLInputElement>("checkbox", { name: "Walking poles" });
    expect([jacket.checked, poles.checked]).toEqual([true, false]);
    await act(async () => fireEvent.click(poles));
    await act(async () => fireEvent.click(jacket));
    expect(form.getValues()).toEqual({ jacket: false, poles: true });
    await act(async () => form.reset());
    expect([jacket.checked, poles.checked]).toEqual([true, false]);
    await act(async () => form.setValue("poles", true));
    expect(poles.checked).toBe(true);
  });

  it("TaskCheck follows react-hook-form and a reset: the box and the struck-through text both show the state", async () => {
    type Prep = { boots: boolean; maps: boolean };
    let form!: ReturnType<typeof useForm<Prep>>;
    function Prep() {
      form = useForm<Prep>({ defaultValues: { boots: true, maps: false } });
      return (
        <form aria-label="Before the walk">
          <TaskCheck {...form.register("boots")}>Break in the boots</TaskCheck>
          <TaskCheck {...form.register("maps")}>Download offline maps</TaskCheck>
        </form>
      );
    }
    still(<Prep />);
    const boots = screen.getByRole<HTMLInputElement>("checkbox", { name: "Break in the boots" });
    const maps = screen.getByRole<HTMLInputElement>("checkbox", { name: "Download offline maps" });
    // A done task's text is dimmed.
    const dimmed = (name: string) => screen.getByText(name).className.includes("text-ink-muted");
    expect([boots.checked, maps.checked]).toEqual([true, false]);
    expect([dimmed("Break in the boots"), dimmed("Download offline maps")]).toEqual([true, false]);
    await act(async () => fireEvent.click(maps));
    expect(form.getValues()).toEqual({ boots: true, maps: true });
    expect(dimmed("Download offline maps")).toBe(true);
    await act(async () => form.reset());
    expect(maps.checked).toBe(false);
    expect(dimmed("Download offline maps")).toBe(false);
  });

  it("Checkbox gets its dash back on reset and has a 24 px target without a label", () => {
    still(
      <form aria-label="Gear">
        <Checkbox aria-label="All gear" defaultChecked="mixed" name="all" />
      </form>,
    );
    const box = screen.getByRole<HTMLInputElement>("checkbox", { name: "All gear" });
    expect(box.indeterminate).toBe(true);
    fireEvent.click(box);
    expect(box.indeterminate).toBe(false);
    act(() => formNamed("Gear").reset());
    expect(box.indeterminate).toBe(true);
    expect(classes(box)).toContain("-inset-1");
  });

  it("Switch posts its value while on, nothing while off or disabled, and goes back on reset", async () => {
    still(
      <form aria-label="Alerts">
        <Switch label="Weather warnings" name="weather" defaultChecked />
        <Switch label="Hut news" name="huts" value="yes" />
        <Switch label="Trail closures" name="closures" defaultChecked disabled />
      </form>,
    );
    const form = formNamed("Alerts");
    expect(posted(form)).toEqual(["weather=on"]);
    await act(async () => fireEvent.click(screen.getByRole("switch", { name: "Hut news" })));
    await act(async () => fireEvent.click(screen.getByRole("switch", { name: "Weather warnings" })));
    expect(posted(form)).toEqual(["huts=yes"]);
    act(() => form.reset());
    expect(posted(form)).toEqual(["weather=on"]);
    expect(screen.getByRole("switch", { name: "Weather warnings" }).getAttribute("aria-checked")).toBe("true");
  });

  it("Switch can be required, and its target is 24 px high", async () => {
    const { container } = still(
      <form aria-label="Booking">
        <Switch label="I have read the hut rules" name="rules" required />
      </form>,
    );
    const form = formNamed("Booking");
    expect(form.checkValidity()).toBe(false);
    await act(async () => fireEvent.click(screen.getByRole("switch")));
    expect(form.checkValidity()).toBe(true);
    expect(classes(screen.getByRole("switch"))).toEqual(expect.arrayContaining(["before:absolute", "before:-inset-y-0.5"]));
    expect(await violations(container)).toEqual([]);
  });

  it("Radio group posts its choice, nothing while disabled, can be required, and resets", async () => {
    still(
      <form aria-label="Route">
        <RadioGroup label="First stage" name="stage" options={STAGES} required />
        <RadioGroup label="Pace" name="pace" options={STAGES} defaultValue="ridge" disabled />
      </form>,
    );
    const form = formNamed("Route");
    expect(posted(form)).toEqual([]);
    expect(form.checkValidity()).toBe(false);
    await act(async () => fireEvent.click(screen.getAllByRole("radio", { name: "Summit day" })[0]!));
    expect(posted(form)).toEqual(["stage=summit"]);
    expect(form.checkValidity()).toBe(true);
    act(() => form.reset());
    expect(posted(form)).toEqual([]);
  });

  it("Select, Combobox and Multi-select post, reset, can be required and post nothing while disabled", async () => {
    still(
      <form aria-label="Trip">
        <Select label="Start" name="start" options={STAGES} defaultValue="valley" />
        <Combobox label="End" name="end" options={STAGES} required />
        <MultiSelect label="Stages" name="stages" options={STAGES} defaultValue={["ridge"]} />
        <Select label="Guide" name="guide" options={STAGES} defaultValue="ridge" disabled />
      </form>,
    );
    const form = formNamed("Trip");
    expect(posted(form)).toEqual(["start=valley", "stages=ridge"]);
    expect(form.checkValidity()).toBe(false);
    const end = screen.getByRole("combobox", { name: "End" });
    await act(async () => fireEvent.change(end, { target: { value: "sum" } }));
    await act(async () => fireEvent.keyDown(end, { key: "Enter" }));
    expect(posted(form)).toEqual(["start=valley", "end=summit", "stages=ridge"]);
    expect(form.checkValidity()).toBe(true);
    act(() => form.reset());
    expect(posted(form)).toEqual(["start=valley", "stages=ridge"]);
    expect((end as HTMLInputElement).value).toBe("");
  });

  it("Segmented control, Rating, Slider and Color picker post and reset; Rating can be required", async () => {
    still(
      <form aria-label="Day">
        <SegmentedControl aria-label="Length" name="length" options={STAGES} defaultValue="ridge" />
        <Rating aria-label="Stage rating" name="stars" required />
        <Slider label="Distance" name="km" defaultValue={18} />
        <Slider label="Climb" name="climb" defaultValue={[400, 900]} min={0} max={2000} />
        <ColorPicker label="Route colour" name="colour" defaultValue="#2F6BFF" alpha={false} />
      </form>,
    );
    const form = formNamed("Day");
    expect(posted(form)).toEqual(["length=ridge", "stars=", "km=18", "climb=400", "climb=900", "colour=#2F6BFF"]);
    expect(form.checkValidity()).toBe(false);
    await act(async () => fireEvent.click(screen.getByRole("radio", { name: "Summit day" })));
    const stars = screen.getByRole("slider", { name: "Stage rating" });
    await act(async () => fireEvent.keyDown(stars, { key: "4" }));
    const km = screen.getByRole("slider", { name: "Distance" });
    await act(async () => fireEvent.keyDown(km, { key: "ArrowRight" }));
    expect(posted(form)).toEqual(["length=summit", "stars=4", "km=19", "climb=400", "climb=900", "colour=#2F6BFF"]);
    expect(form.checkValidity()).toBe(true);
    act(() => form.reset());
    expect(posted(form)).toEqual(["length=ridge", "stars=", "km=18", "climb=400", "climb=900", "colour=#2F6BFF"]);
  });

  it("Slider's type follows a number default, not the literal", () => {
    // A type test as much as a runtime one: `v === 100` would not compile if the type were `40`.
    const seen: number[] = [];
    still(<Slider label="Pack weight" defaultValue={40} onValueChange={(v) => v === 100 || seen.push(v)} />);
    fireEvent.keyDown(screen.getByRole("slider", { name: "Pack weight" }), { key: "ArrowRight" });
    expect(seen).toEqual([41]);
  });
});

describe("Combobox", () => {
  it("opens its list outside a dialog's panel, so the dialog can't clip it", async () => {
    const huts = Array.from({ length: 30 }, (_, i) => ({ value: `hut-${i}`, label: `Hut ${i + 1}` }));
    still(
      <Dialog open onOpenChange={() => {}} title="Add a night">
        <Combobox label="Hut" options={huts} />
      </Dialog>,
    );
    const field = screen.getByRole("combobox", { name: "Hut" });
    await act(async () => fireEvent.keyDown(field, { key: "ArrowDown" }));
    const list = screen.getByRole("listbox");
    expect(within(list).getAllByRole("option")).toHaveLength(30);
    // In the <dialog> itself (so it stays in the top layer and clickable), but not inside the panel that clips.
    const dialog = field.closest("dialog")!;
    expect(dialog.contains(list)).toBe(true);
    expect(field.closest("[class*='overflow']")?.contains(list) ?? false).toBe(false);
  });

  it("takes the shared sizes and replaces its words", async () => {
    still(<Combobox aria-label="Hut" size="lg" options={STAGES} labels={{ placeholder: "Suchen", showOptions: "Optionen zeigen" }} />);
    const field = screen.getByRole("combobox", { name: "Hut" });
    expect(field.getAttribute("placeholder")).toBe("Suchen");
    expect(classes(field.parentElement!)).toContain("h-10");
    expect(screen.getByRole("button", { name: "Optionen zeigen" })).toBeTruthy();
  });
});

describe("Multi-select", () => {
  it("without a search field, the list takes focus: arrows move, Enter and Space pick, nothing presses Select all", async () => {
    still(<MultiSelect label="Stages" options={STAGES} searchable={false} />);
    await act(async () => fireEvent.click(screen.getByRole("button", { name: /Stages/ })));
    const list = screen.getByRole("listbox", { name: "Stages" });
    await waitFor(() => expect(document.activeElement).toBe(list));
    expect(list.getAttribute("aria-activedescendant")).toBe(screen.getByRole("option", { name: "Valley path" }).id);
    await act(async () => fireEvent.keyDown(list, { key: "ArrowDown" }));
    expect(list.getAttribute("aria-activedescendant")).toBe(screen.getByRole("option", { name: "Ridge walk" }).id);
    await act(async () => fireEvent.keyDown(list, { key: "Enter" }));
    await act(async () => fireEvent.keyDown(list, { key: "End" }));
    await act(async () => fireEvent.keyDown(list, { key: " " }));
    const picked = screen.getAllByRole("option").filter((o) => o.getAttribute("aria-selected") === "true");
    expect(picked.map((o) => o.textContent)).toEqual(["Ridge walk", "Summit day"]);
  });
});

describe("Switch's own words come from labels", () => {
  it("names a switch that has no label", () => {
    still(<Switch labels={{ toggle: "Umschalten" }} />);
    expect(screen.getByRole("switch", { name: "Umschalten" })).toBeTruthy();
  });
});
