import { GlassSurfaces } from "@kilnui/react/glass";
import { fireEvent, render, screen } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import { expect, it } from "vitest";
import { Example, loadExample, THEMES } from "../src/demos";

async function showBlock(slug: string, disabled = false) {
  const block = THEMES.find((theme) => theme.id === "glass")!.demos.find((demo) => demo.category === "blocks" && demo.slug === slug)!;
  await loadExample("glass", block);
  return render(
    <MotionConfig reducedMotion="always">
      <GlassSurfaces disabled={disabled}>
        <main>
          <Example theme="glass" demo={block} />
        </main>
      </GlassSurfaces>
    </MotionConfig>,
  );
}

it("moves each of the two sidebar lenses independently", async () => {
  const { container } = await showBlock("dual-sidebar");
  const current = '[aria-current="page"][data-kiln-glass="lens"]';
  const space = screen.getByRole("button", { name: "Field trips" });
  const folder = screen.getByRole("button", { name: "Reading list" });
  expect(container.querySelectorAll(current)).toHaveLength(2);
  expect(space.matches(current)).toBe(false);
  fireEvent.click(space);
  fireEvent.click(folder);
  expect(space.matches(current)).toBe(true);
  expect(folder.matches(current)).toBe(true);
  expect(container.querySelectorAll(current)).toHaveLength(2);
  expect(screen.getByText("Route map")).toBeTruthy();
});

it("keeps the workspace menu on glass when it opens in a portal", async () => {
  await showBlock("workspace-sidebar");
  fireEvent.click(screen.getByRole("button", { name: /Copperline Studio/ }));
  const menu = await screen.findByRole("menu");
  expect(menu.querySelector('[data-kiln-glass="menu"][data-kiln-look="float"]')).toBeTruthy();
});

it("keeps long tables off the renderer, even when the search field uses it", async () => {
  const { container } = await showBlock("records-table");
  expect(container.querySelector(".kiln-glass-panel [data-kiln-glass=field]")).toBeTruthy();
  expect(container.querySelector("[data-kiln-glass=panel]")).toBeNull();
});

it("keeps sorting usable when the glass renderer is disabled", async () => {
  const { container } = await showBlock("app-shell", true);
  expect(container.querySelector("[data-glass-ready]")).toBeNull();
  expect(screen.getByText("INV-108")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Newest first" }));
  expect(screen.getAllByText(/^INV-/)[0]?.textContent).toBe("INV-103");
});
