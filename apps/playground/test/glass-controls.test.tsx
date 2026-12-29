// The component API is shared. Exercise the extra DOM in Liquid Glass, including the fallback when WebGL is absent.
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { GlassSurfaces, Input, Select, SegmentedControl, Slider, Switch, Tabs, type TabItem } from "@kilnui/react/glass";
import { MotionConfig } from "motion/react";
import { describe, expect, it } from "vitest";
import { violations } from "./axe";

const items: TabItem[] = [
  { value: "draft", label: "Draft", content: "In progress" },
  { value: "published", label: "Published", content: "Public" },
];

describe("Liquid Glass controls", () => {
  it("keeps the input, label and form value intact under the field surface", () => {
    const { container } = render(
      <GlassSurfaces>
        <form>
          <Input label="Project" name="project" />
        </form>
      </GlassSurfaces>,
    );
    const input = screen.getByRole("textbox", { name: "Project" });
    const host = input.closest('[data-kiln-glass="field"]');
    expect(host?.querySelector(':scope > canvas[aria-hidden="true"]')).toBeTruthy();
    fireEvent.change(input, { target: { value: "Northbound" } });
    expect(new FormData(container.querySelector("form")!).get("project")).toBe("Northbound");
  });

  it("keeps the listbox as the scroll target and puts the material outside its scroll area", async () => {
    render(
      <GlassSurfaces>
        <Select label="Status" options={items} defaultOpen />
      </GlassSurfaces>,
    );
    const list = await screen.findByRole("listbox");
    expect(screen.getByRole("combobox").getAttribute("aria-controls")).toBe(list.id);
    expect(list.classList.contains("overflow-y-auto")).toBe(true);
    expect(list.querySelector("canvas")).toBeNull();
    expect(list.parentElement?.matches('[data-kiln-glass="menu"]')).toBe(true);
    expect(list.parentElement?.querySelector(":scope > canvas")).toBeTruthy();
    expect(within(list).getAllByRole("option")).toHaveLength(2);
    expect(await violations(list.parentElement!)).toEqual([]);
  });

  it("moves the default tab lens with keyboard selection and honors explicit underline tabs", async () => {
    const { rerender, container } = render(
      <GlassSurfaces>
        <Tabs items={items} label="Status" />
      </GlassSurfaces>,
    );
    const [draft, published] = screen.getAllByRole("tab");
    const lens = '[data-glass-highlight]';
    const track = screen.getByRole("tablist");
    expect(track.getAttribute("data-kiln-glass")).toBe("track");
    await waitFor(() => expect(track.querySelectorAll(":scope > canvas")).toHaveLength(2));
    expect(draft.querySelector(lens)).toBeTruthy();
    fireEvent.keyDown(draft, { key: "ArrowRight" });
    expect(published.getAttribute("aria-selected")).toBe("true");
    expect(published.querySelector(lens)).toBeTruthy();
    expect(draft.querySelector(lens)).toBeNull();
    rerender(<GlassSurfaces><Tabs items={items} label="Status" variant="underline" /></GlassSurfaces>);
    expect(container.querySelector(lens)).toBeNull();
    rerender(<Tabs items={items} label="Status" />);
    expect(container.querySelector("[data-glass-host]")).toBeNull();
  });

  it("keeps one shared track while the active option changes and submits the selected value", async () => {
    const { container } = render(
      <GlassSurfaces>
        <form>
          <SegmentedControl aria-label="Period" name="period" options={[
            { value: "day", label: "Day" },
            { value: "week", label: "Week", disabled: true },
            { value: "month", label: "Month" },
          ]} />
        </form>
      </GlassSurfaces>,
    );
    const group = screen.getByRole("radiogroup");
    expect(group.getAttribute("data-kiln-look")).toBe("segmented");
    await waitFor(() => expect(group.querySelectorAll(":scope > canvas")).toHaveLength(2));
    const lens = group.querySelectorAll(":scope > canvas");
    const [day, , month] = screen.getAllByRole("radio");
    expect(day.querySelector("[data-glass-highlight]")).toBeTruthy();
    expect(day.querySelector("canvas")).toBeNull();
    fireEvent.keyDown(day, { key: "ArrowRight" });
    expect(month.querySelector("[data-glass-highlight]")).toBeTruthy();
    expect(group.querySelectorAll("[data-glass-highlight]")).toHaveLength(1);
    expect(group.querySelectorAll(":scope > canvas")[1]).toBe(lens[1]);
    expect(new FormData(container.querySelector("form")!).get("period")).toBe("month");
  });

  it("keeps a single lens on each thumb when motion is reduced", () => {
    const { container } = render(
      <MotionConfig reducedMotion="always">
        <GlassSurfaces>
          <Switch label="Alerts" />
          <Slider label="Volume" defaultValue={25} />
        </GlassSurfaces>
      </MotionConfig>,
    );
    expect(container.querySelectorAll('[data-kiln-glass="lens"][data-kiln-look="thumb"]')).toHaveLength(2);
    const toggle = screen.getByRole("switch");
    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-checked")).toBe("true");
    const slider = screen.getByRole("slider");
    fireEvent.keyDown(slider, { key: "ArrowRight" });
    expect(slider.getAttribute("aria-valuenow")).toBe("26");
  });
});
