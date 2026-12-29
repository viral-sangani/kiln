import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { THEMES } from "../src/demos";
import { hrefOf } from "../src/gallery/route";
import { violations } from "./axe";
import { go, open } from "./site";

vi.mock("../src/originals", () => ({ useOriginals: () => [] }));

beforeEach(() => {
  localStorage.clear();
  document.documentElement.className = "";
});
afterEach(() => vi.restoreAllMocks());

const toggle = () => screen.getByRole("button", { name: "Explore variations" });
const editor = () => within(screen.getByRole("region", { name: "Explore variations" }));
const field = () => editor().getByRole<HTMLInputElement>("textbox", { name: "Label" });
const choose = (name: string) => fireEvent.click(editor().getByRole("radio", { name }));
const edit = (value: string) => fireEvent.change(field(), { target: { value } });
const press = (name: string) => fireEvent.click(editor().getByRole("button", { name }));

async function explore(name: string) {
  await act(async () => { fireEvent.click(toggle()); });
  return editor().findByRole("radiogroup", { name: `${name} variations` });
}

describe("Explore variations", () => {
  it("opens eight real buttons separately from the live demo and its example, and keeps the draft on collapse", async () => {
    await open("/actions/button");
    expect(toggle().getAttribute("aria-expanded")).toBe("false");
    expect(editor().queryByRole("radiogroup")).toBeNull();
    const demo = screen.getByTestId("preview-stage");
    const original = within(demo).getByRole("button", { name: "Start cooking" });
    const group = await explore("Button");
    expect(within(group).getAllByRole("radio")).toHaveLength(8);
    expect(within(group).getByRole("radio", { checked: true, name: "Classic pill" })).toBeTruthy();
    const buttons = group.querySelectorAll('[data-kiln-stage="porcelain"][inert] button');
    expect(buttons).toHaveLength(8);
    expect([...buttons].every((button) => button.textContent === "Start free")).toBe(true);
    choose("Launch");
    edit("Join now");
    expect([...buttons].every((button) => button.textContent === "Join now")).toBe(true);
    fireEvent.click(toggle());
    expect(editor().queryByRole("radiogroup")).toBeNull();
    await explore("Button");
    expect(field().value).toBe("Join now");
    expect(editor().getByRole("radio", { name: "Launch", checked: true })).toBeTruthy();
    expect(within(demo).getByRole("button", { name: "Start cooking" })).toBe(original);
    fireEvent.click(screen.getByRole("button", { name: "Show code" }));
    expect((await screen.findByText("button.tsx")).textContent).toBe("button.tsx");
    expect(document.getElementById("example-code")?.textContent).toContain("Start cooking");
    expect(await violations(screen.getByRole("region", { name: "Explore variations" }))).toEqual([]);
  });

  it("keeps more than one style and label, restores them in Glass and copies only the active style's imports", async () => {
    const write = vi.spyOn(navigator.clipboard, "writeText");
    await open("/actions/button");
    await explore("Button");
    press("Keep version");
    choose("Next step");
    const label = 'Try "Kiln" <now> & {later}';
    edit(label);
    press("Keep version");
    press("Classic pill · Start free");
    expect(field().value).toBe("Start free");
    press("Copy TSX");
    await waitFor(() => expect(write).toHaveBeenCalledOnce());
    expect(write.mock.calls[0][0]).toContain('import { Button } from "@kilnui/react/porcelain";');
    expect(write.mock.calls[0][0]).not.toContain("lucide-react");

    await go("/glass/actions/button");
    const group = await explore("Button");
    expect(group.querySelectorAll('[data-kiln-stage="glass"]')).toHaveLength(8);
    expect(field().value).toBe(label);
    expect(editor().getByRole("radio", { name: "Next step", checked: true })).toBeTruthy();
    press("Copy TSX");
    await waitFor(() => expect(write).toHaveBeenCalledTimes(2));
    const code = write.mock.calls[1][0];
    expect(code).toContain('import { Button } from "@kilnui/react/glass";');
    expect(code).toContain("GlassSurfaces");
    expect(code).toContain('import { ArrowRight } from "lucide-react";');
    expect(code).toContain('shape="rounded" trailingIcon={<ArrowRight />}');
    expect(code).toContain(`{${JSON.stringify(label)}}`);
    press("Remove version");
    expect(within(editor().getByRole("group", { name: "Kept versions" })).getAllByRole("button")).toHaveLength(1);
  });

  it("previews another theme in place while retaining the unsaved label and selected treatment", async () => {
    const write = vi.spyOn(navigator.clipboard, "writeText");
    await open("/actions/button");
    await explore("Button");
    choose("Next step");
    edit("Continue");
    const switcher = editor().getByRole("combobox", { name: "Preview theme" });
    await act(async () => { fireEvent.change(switcher, { target: { value: "glass" } }); });
    const group = await editor().findByRole("radiogroup", { name: "Button variations" });
    expect(group.querySelectorAll('[data-kiln-stage="glass"]')).toHaveLength(8);
    expect(within(group).getByRole("radio", { checked: true, name: "Next step" })).toBeTruthy();
    expect(field().value).toBe("Continue");
    expect(location.pathname).toBe("/actions/button");
    press("Copy TSX");
    await waitFor(() => expect(write).toHaveBeenCalledOnce());
    expect(write.mock.calls[0][0]).toContain("@kilnui/react/glass");
    expect(write.mock.calls[0][0]).toContain("Continue");
  });

  it.each([
    ["/feedback/badge", "Badge", "Broadcast", "Radio", 'icon={<Radio />}'],
    ["/text-entry/input", "Input", "Filled", "Mail", 'leadingIcon={<Mail />}'],
  ])("copies the selected %s treatment with a literal label", async (path, name, treatment, icon, prop) => {
    const write = vi.spyOn(navigator.clipboard, "writeText");
    await open(path);
    const group = await explore(name);
    expect(within(group).getAllByRole("radio")).toHaveLength(8);
    choose(treatment);
    const label = 'A "quote" & <tag>';
    edit(label);
    press("Copy TSX");
    await waitFor(() => expect(write).toHaveBeenCalledOnce());
    const code = write.mock.calls[0][0];
    expect(code).toContain(`import { ${name} } from "@kilnui/react/porcelain";`);
    expect(code).toContain(`import { ${icon} } from "lucide-react";`);
    expect(code).toContain(prop);
    expect(code).toContain(`${name === "Input" ? "label=" : ""}{${JSON.stringify(label)}}`);
    expect(await violations(screen.getByRole("region", { name: "Explore variations" }))).toEqual([]);
  });

  it("leaves other component pages alone", async () => {
    await open("/actions/icon-button");
    expect(screen.queryByRole("button", { name: "Explore variations" })).toBeNull();
  });

  it("uses each registered theme for both the previews and the selected TSX", async () => {
    const route = { page: "component", category: "actions", slug: "button" } as const;
    const write = vi.spyOn(navigator.clipboard, "writeText");
    await open("/actions/button");
    for (const theme of THEMES) {
      const href = hrefOf(route, theme);
      if (location.pathname !== href) await go(href);
      const group = await explore("Button");
      expect(group.querySelectorAll(`[data-kiln-stage="${theme.id}"]`)).toHaveLength(8);
      choose("Launch");
      press("Copy TSX");
      await waitFor(() => expect(write).toHaveBeenLastCalledWith(expect.stringContaining(`import { Button } from "@kilnui/react/${theme.id}";`)));
      const code = write.mock.calls.at(-1)![0];
      expect(code).toContain("ripple");
      expect(code).toContain('className="bg-none! bg-signal-ink"');
      expect(code).toContain('import { Rocket } from "lucide-react";');
    }
  });

  it("keeps the editor usable when browser storage is blocked", async () => {
    await open("/actions/button");
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("Storage denied"); });
    await explore("Button");
    edit(" ");
    press("Keep version");
    expect(editor().getByText("Classic pill kept for this visit only.")).toBeTruthy();
    edit("Pay");
    press("Classic pill · Start free");
    expect(field().value).toBe("Start free");
  });
});
