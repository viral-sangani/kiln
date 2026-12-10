// The playground page as a whole: every section renders, the theme toggle and the token dials reach <html>,
// and the full page (all demos together) passes axe. Page-level problems such as duplicate ids between demos only
// show up here.
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import axe from "axe-core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App";
import { CATEGORIES } from "../src/demos";

const errors: string[] = [];
beforeEach(() => {
  errors.length = 0;
  document.documentElement.className = "";
  document.documentElement.removeAttribute("style");
  localStorage.clear();
  vi.spyOn(console, "error").mockImplementation((...args: unknown[]) => {
    errors.push(args.map(String).join(" "));
  });
});
afterEach(() => vi.restoreAllMocks());

describe("playground page", () => {
  it("renders every section, and the theme and dials reach <html>", async () => {
    render(<App />);
    for (const id of ["tokens", ...CATEGORIES.map((c) => c.id)]) expect(document.getElementById(id), id).not.toBeNull();

    // Testing Library counts every <header> as a banner (each demo tile has one), so find the page header from
    // its one-of-a-kind dials button. Its theme toggle is not the Theme toggle demo's.
    const tune = screen.getByRole("button", { name: "Tune the tokens" });
    const header = tune.closest("header");
    expect(header).not.toBeNull();
    await act(async () => {
      fireEvent.click(within(header!).getByRole("radio", { name: "Dark" }));
    });
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(localStorage.getItem("kiln-theme")).toBe("dark");

    await act(async () => {
      fireEvent.click(tune);
    });
    const dialog = await screen.findByRole("dialog", { name: "Tune the tokens" });
    await act(async () => {
      fireEvent.click(within(dialog).getByRole("radio", { name: "Teal" }));
    });
    expect(document.documentElement.style.getPropertyValue("--kiln-signal-hue")).toBe("190");
    expect(localStorage.getItem("kiln-hue")).toBe("190");
    expect(errors).toEqual([]);
  });

  it("passes axe as one page (WCAG 2.2 A and AA)", async () => {
    const { container } = render(<App />);
    const result = await axe.run(container, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
      rules: { "color-contrast": { enabled: false } },
    });
    const violations = result.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(" ")).join(", ")})`);
    expect(violations).toEqual([]);
  }, 60_000);
});
