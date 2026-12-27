// Navigation's shared conventions: a caller's ref reaches the root, the words come from `labels`, and arrow keys
// follow the writing direction.
import { act, fireEvent, render, screen } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import { createRef, type ReactNode } from "react";
import { describe, expect, it } from "vitest";
import {
  BloomMenu,
  Breadcrumbs,
  ExpandableTabs,
  MorphingTabs,
  Pagination,
  PreviewRail,
  Stepper,
  Tabs,
  UserMenu,
} from "@kiln/ui/porcelain";
import { logicalKey } from "../../../packages/kiln/src/core/menus";

const still = (node: ReactNode) => <MotionConfig reducedMotion="always">{node}</MotionConfig>;
const flush = () => act(() => new Promise<void>((r) => requestAnimationFrame(() => setTimeout(r, 0))));
/** Right to left, as a page with dir="rtl" lays it out (jsdom doesn't inherit `direction` from the attribute). */
const rtl = (node: ReactNode) => (
  <div dir="rtl" style={{ direction: "rtl" }}>
    {node}
  </div>
);

const ROOMS = [
  { id: "prints", label: "Prints", icon: <span />, content: <p>Prints room</p> },
  { id: "maps", label: "Maps", icon: <span />, content: <p>Maps room</p> },
];

describe("Refs", () => {
  it("hands the root element to a caller's ref on ExpandableTabs, MorphingTabs, PreviewRail and BloomMenu", () => {
    const expandable = createRef<HTMLDivElement>();
    const morphing = createRef<HTMLDivElement>();
    const rail = createRef<HTMLDivElement>();
    const bloom = createRef<HTMLDivElement>();
    render(
      still(
        <>
          <ExpandableTabs ref={expandable} items={ROOMS} aria-label="Rooms" data-part="expandable" />
          <MorphingTabs ref={morphing} items={ROOMS.map(({ icon: _icon, ...item }) => item)} aria-label="Open files" data-part="morphing" />
          <PreviewRail ref={rail} items={[{ id: "a", label: "Acquisitions" }, { id: "b", label: "Loans" }]} data-part="rail" />
          <BloomMenu ref={bloom} items={[{ id: "catalogue", label: "Catalogue", icon: <span />, onSelect: () => {} }]} data-part="bloom" />
        </>,
      ),
    );
    expect(expandable.current?.dataset.part).toBe("expandable");
    expect(morphing.current?.dataset.part).toBe("morphing");
    expect(rail.current?.dataset.part).toBe("rail");
    expect(bloom.current?.dataset.part).toBe("bloom");
  });
});

describe("Pagination native props", () => {
  it("passes native props and a ref to its root in both variants", () => {
    const compact = createRef<HTMLElement>();
    const full = createRef<HTMLElement>();
    render(
      still(
        <>
          <Pagination ref={compact} variant="compact" total={90} data-part="compact" aria-label="Plates, top" />
          <Pagination ref={full} total={90} data-part="full" aria-label="Plates" />
        </>,
      ),
    );
    expect(compact.current?.tagName).toBe("NAV");
    expect(compact.current?.dataset.part).toBe("compact");
    expect(full.current?.dataset.part).toBe("full");
    expect(full.current?.querySelector("nav")?.getAttribute("aria-label")).toBe("Plates");
  });
});

describe("Right to left", () => {
  it("logicalKey swaps the horizontal arrows only in a right-to-left element", () => {
    const ltr = document.createElement("div");
    const rtlEl = document.createElement("div");
    rtlEl.style.direction = "rtl";
    document.body.append(ltr, rtlEl);
    expect(logicalKey({ key: "ArrowLeft", currentTarget: ltr })).toBe("ArrowLeft");
    expect(logicalKey({ key: "ArrowLeft", currentTarget: rtlEl })).toBe("ArrowRight");
    expect(logicalKey({ key: "ArrowRight", currentTarget: rtlEl })).toBe("ArrowLeft");
    expect(logicalKey({ key: "ArrowDown", currentTarget: rtlEl })).toBe("ArrowDown");
    ltr.remove();
    rtlEl.remove();
  });

  it("Tabs: ArrowLeft moves to the next tab when the row runs right to left", async () => {
    render(
      still(
        rtl(
          <Tabs
            items={[
              { value: "prints", label: "Prints", content: "Prints room" },
              { value: "maps", label: "Maps", content: "Maps room" },
            ]}
            aria-label="Rooms"
          />,
        ),
      ),
    );
    const first = screen.getByRole("tab", { name: "Prints" });
    act(() => first.focus());
    fireEvent.keyDown(first, { key: "ArrowLeft" });
    await flush();
    expect(screen.getByRole("tab", { name: "Maps" }).getAttribute("aria-selected")).toBe("true");
  });

  it("ExpandableTabs: ArrowLeft moves focus to the next tab right to left", async () => {
    render(still(rtl(<ExpandableTabs items={ROOMS} aria-label="Rooms" />)));
    const first = screen.getByRole("tab", { name: "Prints" });
    act(() => first.focus());
    fireEvent.keyDown(first, { key: "ArrowLeft" });
    await flush();
    expect(document.activeElement).toBe(screen.getByRole("tab", { name: "Maps" }));
  });
});

describe("Labels", () => {
  it("Pagination writes its words from labels", () => {
    render(
      still(
        <Pagination
          total={120}
          defaultPage={2}
          pageSize={10}
          aria-label="Photograph pages"
          labels={{ previous: "Précédente", next: "Suivante", page: (n) => `Page ${n} (fr)` }}
        />,
      ),
    );
    expect(screen.getByRole("button", { name: "Précédente" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Suivante" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Page 3 (fr)" })).toBeTruthy();
  });

  it("Stepper announces the step and reads statuses from labels", () => {
    const { container } = render(
      still(
        <Stepper
          steps={[
            { id: "scan", label: "Scan" },
            { id: "caption", label: "Caption" },
            { id: "publish", label: "Publish" },
          ]}
          defaultValue={1}
          labels={{ complete: "Terminé", upcoming: "À venir", position: (n, count, label) => `Étape ${n} sur ${count} : ${label}` }}
        />,
      ),
    );
    expect(container.textContent).toContain("Étape 2 sur 3 : Caption");
    expect(container.textContent).toContain("Terminé");
    expect(container.textContent).toContain("À venir");
    expect(container.textContent).not.toContain("Not started");
  });

  it("Breadcrumbs names its fold from labels and passes native props to the nav", () => {
    render(
      still(
        <Breadcrumbs
          id="trail"
          maxItems={3}
          items={[
            { label: "Archive", href: "/" },
            { label: "Photographs", href: "/photos" },
            { label: "Harbour", href: "/photos/harbour" },
            { label: "1912", href: "/photos/harbour/1912" },
            { label: "Plate 041" },
          ]}
          labels={{ more: (n) => `${n} de plus` }}
        />,
      ),
    );
    expect(screen.getByRole("navigation", { name: "Breadcrumb" }).id).toBe("trail");
    expect(screen.getByRole("button", { name: /de plus$/ })).toBeTruthy();
  });

  it("MorphingTabs titles each close button from labels", () => {
    const { container } = render(
      still(<MorphingTabs items={ROOMS.map(({ icon: _icon, ...item }) => item)} onClose={() => {}} labels={{ close: (label) => `Fermer ${label}` }} />),
    );
    expect(container.querySelector('[data-close][title="Fermer Prints"]')).not.toBeNull();
  });

  it("UserMenu names its trigger, statuses and sign out from labels", async () => {
    render(
      still(
        <UserMenu
          user={{ name: "Ana Ruiz", email: "ana@museum.org" }}
          defaultStatus="busy"
          onStatusChange={() => {}}
          onSignOut={() => {}}
          sheetOnPhones={false}
          labels={{
            statuses: { available: "Disponible", busy: "Occupée", away: "Absente" },
            signOut: "Se déconnecter",
            account: (name, status) => `Compte, ${name}, ${status}`,
          }}
        />,
      ),
    );
    const trigger = screen.getByRole("button", { name: "Compte, Ana Ruiz, Occupée" });
    fireEvent.click(trigger);
    await flush();
    expect(screen.getByRole("menuitem", { name: "Se déconnecter" })).toBeTruthy();
    expect(screen.getByRole("menuitemradio", { name: "Absente" })).toBeTruthy();
    expect(screen.getByRole("group", { name: "Status" })).toBeTruthy();
  });
});
