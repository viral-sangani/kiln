// axe on states the mount test never reaches: lists, menus and panels that only exist once opened, and the
// moments while one state animates into the next. Add a case here whenever a fix depends on such a state.
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import { describe, expect, it } from "vitest";
import { Combobox, GenerationProgress, SearchInput } from "@kilnui/react/porcelain";
import { AppShell, type AppShellLabels } from "@kilnui/react/porcelain/blocks";
import { violations } from "./axe";

describe("opened states pass axe", () => {
  it("Search input with its Recent list open", async () => {
    const { container } = render(
      <MotionConfig reducedMotion="always">
        <SearchInput aria-label="Search the docs" defaultRecent={["refund policy", "invoices", "api keys"]} shortcut={false} />
      </MotionConfig>,
    );
    await act(async () => {
      fireEvent.focus(screen.getByRole("combobox"));
    });
    expect(screen.getAllByRole("option")).toHaveLength(3);
    expect(await violations(container)).toEqual([]);
  });

  it("Combobox with a query that matches nothing", async () => {
    const { container } = render(
      <MotionConfig reducedMotion="always">
        <Combobox
          label="Time zone"
          options={[
            { value: "utc", label: "Coordinated Universal Time" },
            { value: "cet", label: "Central European Time" },
          ]}
        />
      </MotionConfig>,
    );
    const input = screen.getByRole("combobox", { name: "Time zone" });
    await act(async () => {
      fireEvent.click(input);
    });
    await act(async () => {
      fireEvent.change(input, { target: { value: "zzz" } });
    });
    // The message shows, but outside the listbox: a listbox may only hold options and groups.
    const list = screen.getByRole("listbox");
    expect(within(list).queryAllByRole("option")).toHaveLength(0);
    expect(screen.getByText("No matches for “zzz”")).toBeTruthy();
    expect(list.textContent).toBe("");
    expect(await violations(container)).toEqual([]);
  });

  it("Generation progress leaving Done with its output open, reduced motion", async () => {
    const props = { title: "Summarising the thread", output: "Three short paragraphs.", elapsed: 12 };
    const { container, rerender } = render(
      <MotionConfig reducedMotion="always">
        <GenerationProgress {...props} status="done" defaultOutputOpen />
      </MotionConfig>,
    );
    expect(screen.getByRole("button", { expanded: true })).toBeTruthy();
    rerender(
      <MotionConfig reducedMotion="always">
        <GenerationProgress {...props} status="queued" queuePosition={2} defaultOutputOpen />
      </MotionConfig>,
    );
    // The output panel leaves at once with reduced motion. The header's Show/Hide button must not outlive it while
    // it still says it is expanded and points at the panel (aria-valid-attr-value). Sample the exit as it runs.
    const stale = () =>
      [...container.querySelectorAll('[aria-expanded="true"][aria-controls]')]
        .filter((el) => !document.getElementById(el.getAttribute("aria-controls") ?? ""))
        .map((el) => el.outerHTML.slice(0, 80));
    for (let t = 0; t <= 600; t += 50) {
      expect(stale(), `+${t}ms`).toEqual([]);
      await act(() => new Promise<void>((r) => setTimeout(r, 50)));
    }
    expect(await violations(container)).toEqual([]);
  });

  it("App shell with its drawer open", async () => {
    const { container } = render(
      <MotionConfig reducedMotion="always">
        <AppShell embedded nav={[{ id: "main", items: [{ id: "home", label: "Home", href: "#home" }] }]} activeId="home" breadcrumbs={[{ label: "Home" }]}>
          <p>Content</p>
        </AppShell>
      </MotionConfig>,
    );
    const menu = screen.getByRole("button", { name: "Open menu" });
    await act(async () => {
      fireEvent.click(menu);
    });
    expect(menu.getAttribute("aria-expanded")).toBe("true");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Close menu" }));
    expect(await violations(container)).toEqual([]);
    await act(async () => {
      fireEvent.keyDown(document, { key: "Escape" });
    });
    expect(menu.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(menu);
  });

  it("App shell with every word replaced, its drawer open", async () => {
    const labels: AppShellLabels = {
      openMenu: "Menü öffnen",
      closeMenu: "Menü schließen",
      search: "Suchen…",
      searchInput: { search: "Suche" },
      breadcrumbs: { more: (count) => `${count} weitere zeigen` },
    };
    const crumbs = ["Start", "Projekte", "Website", "Seiten", "Preise"].map((label) => ({ label, href: `#${label}` }));
    const { container } = render(
      <MotionConfig reducedMotion="always">
        <AppShell embedded search={{}} nav={[{ id: "main", items: [{ id: "home", label: "Start", href: "#home" }] }]} activeId="home" breadcrumbs={crumbs} labels={labels}>
          <p>Inhalt</p>
        </AppShell>
      </MotionConfig>,
    );
    expect(screen.getByRole("button", { name: "2 weitere zeigen" })).toBeTruthy();
    const menu = screen.getByRole("button", { name: "Menü öffnen" });
    await act(async () => {
      fireEvent.click(menu);
    });
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Menü schließen" }));
    const search = screen.getByRole("combobox", { name: "Suche" });
    expect(search.getAttribute("placeholder")).toBe("Suchen…");
    expect(await violations(container)).toEqual([]);
  });
});
