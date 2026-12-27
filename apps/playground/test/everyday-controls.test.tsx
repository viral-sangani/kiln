// Everyday controls: Radio group's grid and hidden label, Tabs' panel tab stop, Filter chips' names, the position rule
// in Button and Icon button, and Input's clear button. Each checks what a prop promises, in the DOM and in the
// accessibility tree, and runs axe where the prop changes what people can reach.
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { Button, FilterChips, IconButton, Input, RadioGroup, Tabs } from "@kiln/ui/porcelain";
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
