// Layers from every family opened inside a modal layer, the way an app combines them. Each one mounts inside the open
// <dialog> (a modal makes the page outside it inert), passes axe there, and closes on Escape on its own: the key is
// cancelled, so the browser makes no close request for the dialog around it, and that dialog stays open, with focus
// inside, until the next Escape. Both checks matter in a browser: a modal reads Escape after the layers inside it,
// and an Escape whose default runs is a close request the browser may carry out without asking the page. The same
// goes for a chart's highlight, which Escape clears before it closes anything, and for the App shell's nav drawer,
// which leaves Escape to a menu open in it or a dialog opened from it.
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import { lazy, Suspense, useState, type ComponentType, type ReactNode } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  BarChart,
  BrushChart,
  Button,
  CitationsMarker,
  ContextMeter,
  DatePicker,
  Dialog,
  Drawer,
  DropdownMenu,
  FunnelChart,
  HoverCard,
  MentionInput,
  MultiSelect,
  PieChart,
  Popover,
  PromptInputModelPicker,
  Select,
  SlopeChart,
  Streamgraph,
  TimePicker,
  Tooltip,
  WaffleChart,
} from "@kilnui/react/porcelain";
import { AppShell } from "@kilnui/react/porcelain/blocks";
import { LayerContainer } from "@kilnui/react";
import { Toaster, toast } from "@kilnui/react/porcelain";
import { violations } from "./axe";

const TODAY = new Date(2026, 2, 18);
const PRIORITIES = [
  { value: "low", label: "Low" },
  { value: "high", label: "High" },
];
const LABELS = [
  { value: "bug", label: "Bug" },
  { value: "docs", label: "Docs" },
];
const PEOPLE = [
  { id: "u1", name: "Maya Ortiz" },
  { id: "u2", name: "Marcus Lee" },
];
const MODELS = [
  { value: "swift", label: "Swift" },
  { value: "deep", label: "Deep" },
];
const SOURCE = { id: "cold", title: "How heat pumps cope with cold winters", url: "https://homeenergy.example/cold" };

/** Floating UI places and focuses in a microtask or the next frame. */
const flush = () => act(() => new Promise<void>((r) => requestAnimationFrame(() => setTimeout(r, 0))));
const focus = async (el: HTMLElement) => {
  await act(async () => el.focus());
  await flush();
};
const keyDown = async (el: Element, key: string) => {
  await act(async () => {
    fireEvent.keyDown(el, { key });
  });
  await flush();
};
const click = async (el: Element) => {
  await act(async () => {
    fireEvent.click(el);
  });
  await flush();
};
/** Escape as the browser sends it to the focused element; returns whether something cancelled it. */
const escape = async () => {
  const target = document.activeElement ?? document.body;
  const down = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
  await act(async () => {
    target.dispatchEvent(down);
    target.dispatchEvent(new KeyboardEvent("keyup", { key: "Escape", bubbles: true }));
  });
  await flush();
  return down.defaultPrevented;
};
const button = (name: string | RegExp) => screen.getByRole("button", { name });

interface Case {
  /** The control, as it sits in the dialog. */
  ui: ReactNode;
  /** Opens its layer the way a keyboard user would, and returns the layer. */
  open: () => Promise<HTMLElement>;
  /** Where focus is once Escape has closed the layer. */
  back: () => HTMLElement;
}

const CASES: Record<string, Case> = {
  "Dropdown menu": {
    ui: <DropdownMenu trigger={<Button variant="secondary">More</Button>} items={[{ id: "copy", label: "Copy link" }, { id: "archive", label: "Archive" }]} />,
    open: async () => {
      await focus(button("More"));
      await keyDown(button("More"), "ArrowDown");
      return screen.getByRole("menu");
    },
    back: () => button("More"),
  },
  Select: {
    ui: <Select label="Priority" options={PRIORITIES} defaultValue="low" />,
    open: async () => {
      const field = screen.getByRole("combobox", { name: "Priority" });
      await focus(field);
      await keyDown(field, "ArrowDown");
      return screen.getByRole("listbox", { name: "Priority" });
    },
    back: () => screen.getByRole("combobox", { name: "Priority" }),
  },
  "Multi-select": {
    ui: <MultiSelect label="Labels" options={LABELS} />,
    open: async () => {
      await focus(button(/^Labels/));
      await click(button(/^Labels/));
      return screen.getByRole("dialog", { name: "Labels" });
    },
    back: () => button(/^Labels/),
  },
  "Date picker": {
    ui: <DatePicker label="Due date" today={TODAY} />,
    open: async () => {
      await focus(button(/^Due date/));
      await keyDown(button(/^Due date/), "ArrowDown");
      const panel = await screen.findByRole("dialog", { name: "Due date, choose a date" });
      await waitFor(() => expect(panel.contains(document.activeElement)).toBe(true));
      return panel;
    },
    back: () => button(/^Due date/),
  },
  "Time picker": {
    ui: <TimePicker label="Start time" defaultValue="09:30" step={30} />,
    open: async () => {
      await focus(button(/^Start time/));
      await keyDown(button(/^Start time/), "ArrowDown");
      return screen.findByRole("listbox", { name: "Start time" });
    },
    back: () => button(/^Start time/),
  },
  Popover: {
    ui: (
      <Popover portal title="Link expiry" trigger={<Button variant="secondary">Change expiry</Button>}>
        <p>Links expire after 7 days.</p>
      </Popover>
    ),
    open: async () => {
      await focus(button("Change expiry"));
      await click(button("Change expiry"));
      return (await screen.findByText("Links expire after 7 days.")).parentElement!;
    },
    back: () => button("Change expiry"),
  },
  "Hover card": {
    ui: (
      <HoverCard content={<p>Product designer, Payments</p>}>
        <a href="/people/ines">@ines</a>
      </HoverCard>
    ),
    open: async () => {
      await focus(screen.getByRole("link", { name: "@ines" }));
      return screen.getByRole("tooltip");
    },
    back: () => screen.getByRole("link", { name: "@ines" }),
  },
  "Mention input": {
    ui: <MentionInput label="Comment" people={PEOPLE} />,
    open: async () => {
      const box = screen.getByRole("combobox", { name: "Comment" });
      await focus(box);
      await act(async () => {
        fireEvent.change(box, { target: { value: "Ping @ma" } });
      });
      return screen.getByRole("listbox", { name: "People" });
    },
    back: () => screen.getByRole("combobox", { name: "Comment" }),
  },
  "Prompt input model picker": {
    ui: <PromptInputModelPicker models={MODELS} defaultValue="swift" />,
    open: async () => {
      const trigger = screen.getByRole("combobox", { name: "Model, Swift" });
      await focus(trigger);
      await click(trigger);
      return screen.getByRole("listbox", { name: "Model" });
    },
    back: () => screen.getByRole("combobox", { name: "Model, Swift" }),
  },
  "Citations marker": {
    ui: (
      <p>
        Heat pumps work in the cold
        <CitationsMarker index={1} source={SOURCE} />.
      </p>
    ),
    open: async () => {
      await focus(screen.getByRole("link", { name: /^Source 1/ }));
      return screen.getByRole("tooltip");
    },
    back: () => screen.getByRole("link", { name: /^Source 1/ }),
  },
  "Context meter": {
    ui: <ContextMeter segments={[{ key: "messages", label: "Messages", tokens: 62_400 }]} limit={200_000} />,
    open: async () => {
      await focus(button(/^Context window/));
      return screen.getByRole("tooltip");
    },
    back: () => button(/^Context window/),
  },
  Tooltip: {
    ui: (
      <Tooltip content="Copies a link to this task" delay={0}>
        <Button variant="secondary">Copy link</Button>
      </Tooltip>
    ),
    open: async () => {
      await focus(button("Copy link"));
      return screen.getByRole("tooltip");
    },
    back: () => button("Copy link"),
  },
};

function inModal(kind: "dialog" | "drawer", ui: ReactNode) {
  const trigger = <Button>Edit task</Button>;
  return render(
    <MotionConfig reducedMotion="always">
      {kind === "dialog" ? (
        <Dialog trigger={trigger} title="Edit task">
          {ui}
        </Dialog>
      ) : (
        <Drawer trigger={trigger} title="Edit task">
          {ui}
        </Drawer>
      )}
    </MotionConfig>,
  );
}

async function check(kind: "dialog" | "drawer", { ui, open, back }: Case) {
  inModal(kind, ui);
  const opener = button("Edit task");
  await focus(opener);
  await click(opener);
  const modal = screen.getByRole("dialog", { name: "Edit task" });

  const layer = await open();
  expect(modal.contains(layer)).toBe(true);
  expect(await violations()).toEqual([]);

  expect(await escape()).toBe(true);
  await waitFor(() => expect(layer.isConnected).toBe(false));
  expect(screen.getByRole("dialog", { name: "Edit task" })).toBe(modal);
  expect(modal.hasAttribute("open")).toBe(true);
  await waitFor(() => expect(document.activeElement).toBe(back()));

  // The next Escape belongs to the modal.
  await escape();
  await waitFor(() => expect(screen.queryByRole("dialog", { name: "Edit task" })).toBeNull());
  expect(document.activeElement).toBe(opener);
}

describe("A layer inside a Dialog", () => {
  for (const [name, c] of Object.entries(CASES)) {
    it(`${name}: mounts inside, and Escape closes only the layer`, () => check("dialog", c));
  }
});

describe("A layer inside a Drawer", () => {
  for (const name of ["Select", "Date picker", "Dropdown menu"]) {
    it(`${name}: mounts inside, and Escape closes only the layer`, () => check("drawer", CASES[name]));
  }
});

describe("A submenu inside a Dialog", () => {
  it("closes one level per Escape: the submenu, the menu, then the dialog", async () => {
    const items = [
      { id: "copy", label: "Copy link" },
      { type: "sub" as const, id: "move", label: "Move to", items: [{ id: "drafts", label: "Drafts" }] },
    ];
    inModal("dialog", <DropdownMenu trigger={<Button variant="secondary">More</Button>} items={items} />);
    const opener = button("Edit task");
    await focus(opener);
    await click(opener);
    const modal = screen.getByRole("dialog", { name: "Edit task" });
    await focus(button("More"));
    await keyDown(button("More"), "ArrowDown");
    await keyDown(document.activeElement!, "ArrowDown");
    const moveRow = screen.getByRole("menuitem", { name: "Move to" });
    expect(document.activeElement).toBe(moveRow);
    await keyDown(moveRow, "ArrowRight");
    const menus = screen.getAllByRole("menu");
    expect(menus).toHaveLength(2);
    expect(menus.every((menu) => modal.contains(menu))).toBe(true);

    expect(await escape()).toBe(true);
    await waitFor(() => expect(screen.getAllByRole("menu")).toHaveLength(1));
    expect(modal.hasAttribute("open")).toBe(true);
    await waitFor(() => expect(document.activeElement).toBe(moveRow));

    expect(await escape()).toBe(true);
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    expect(modal.hasAttribute("open")).toBe(true);
    await waitFor(() => expect(document.activeElement).toBe(button("More")));

    await escape();
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Edit task" })).toBeNull());
    expect(document.activeElement).toBe(opener);
  });
});

const MONTHS = ["Jul", "Aug", "Sep", "Oct"];
const SHARES = [
  { label: "Wind", value: 34 },
  { label: "Gas", value: 23 },
];
const CHARTS: Record<string, ReactNode> = {
  "Bar chart": <BarChart title="Revenue" categories={MONTHS} series={[{ name: "Revenue", values: [40, 45, 50, 48] }]} />,
  "Brush chart": <BrushChart label="Sign-ups" categories={MONTHS} series={[{ name: "Sign-ups", values: [3, 5, 4, 6] }]} />,
  "Funnel chart": <FunnelChart title="Checkout" stages={[{ label: "Visited", value: 1000 }, { label: "Added to cart", value: 400 }, { label: "Paid", value: 120 }]} />,
  "Slope chart": <SlopeChart label="Conversion" categories={["Q2", "Q3"]} series={[{ name: "Email", values: [5.8, 5.2] }, { name: "Social", values: [1.2, 1.9] }]} />,
  Streamgraph: <Streamgraph label="Tickets" categories={MONTHS} series={[{ name: "Billing", values: [3, 4, 5, 4] }, { name: "Login", values: [2, 2, 3, 1] }]} />,
  "Donut chart": <PieChart variant="donut" title="Electricity" slices={SHARES} />,
  "Waffle chart": <WaffleChart label="Electricity" slices={SHARES} />,
};

describe("A chart's highlight inside a Dialog", () => {
  for (const [name, chart] of Object.entries(CHARTS)) {
    it(`${name}: the first Escape clears it, the next closes the dialog`, async () => {
      inModal("dialog", <div data-chart>{chart}</div>);
      const opener = button("Edit task");
      await focus(opener);
      await click(opener);
      const modal = screen.getByRole("dialog", { name: "Edit task" });
      // The chart's roving item, else its first legend button. Focus and an arrow key highlight an item.
      const stop = (modal.querySelector<HTMLElement>('[data-chart] [tabindex="0"]') ?? modal.querySelector<HTMLElement>("[data-chart] button"))!;
      await focus(stop);
      await keyDown(stop, "ArrowRight");

      expect(await escape()).toBe(true);
      expect(opener.getAttribute("aria-expanded")).toBe("true");
      expect(modal.hasAttribute("open")).toBe(true);

      await escape();
      await waitFor(() => expect(screen.queryByRole("dialog", { name: "Edit task" })).toBeNull());
      expect(document.activeElement).toBe(opener);
    });
  }
});

describe("The App shell's nav drawer", () => {
  const NAV = [{ id: "main", items: [{ id: "home", label: "Home", href: "#home" }] }];
  const shell = (userAction: ReactNode) =>
    render(
      <MotionConfig reducedMotion="always">
        <AppShell embedded nav={NAV} activeId="home" user={{ name: "Ines Okafor" }} userAction={userAction}>
          <p>Overview</p>
        </AppShell>
      </MotionConfig>,
    );
  const drawerOpen = () => button("Open menu").getAttribute("aria-expanded") === "true";
  const openDrawer = async () => {
    await click(button("Open menu"));
    expect(drawerOpen()).toBe(true);
  };

  it("leaves Escape to a menu open in it, and closes on the next", async () => {
    shell(<DropdownMenu trigger={<Button size="xs" variant="ghost">Account</Button>} items={[{ id: "out", label: "Sign out" }]} />);
    await openDrawer();
    await focus(button("Account"));
    await keyDown(button("Account"), "ArrowDown");
    const menu = screen.getByRole("menu");
    await escape();
    await waitFor(() => expect(menu.isConnected).toBe(false));
    expect(drawerOpen()).toBe(true);
    expect(document.activeElement).toBe(button("Account"));

    expect(await escape()).toBe(true);
    expect(drawerOpen()).toBe(false);
    expect(document.activeElement).toBe(button("Open menu"));
  });

  it("leaves Escape to a dialog opened from it", async () => {
    shell(
      <Dialog trigger={<Button size="xs" variant="ghost">Settings</Button>} title="Settings">
        <p>Theme and language.</p>
      </Dialog>,
    );
    await openDrawer();
    await focus(button("Settings"));
    await click(button("Settings"));
    expect(screen.getByRole("dialog", { name: "Settings" })).toBeTruthy();
    await escape();
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Settings" })).toBeNull());
    expect(drawerOpen()).toBe(true);
    expect(document.activeElement).toBe(button("Settings"));

    await escape();
    expect(drawerOpen()).toBe(false);
  });

  it("inside a dialog, closes before that dialog: one Escape per layer, the topmost first", async () => {
    inModal(
      "dialog",
      <AppShell
        embedded
        nav={NAV}
        activeId="home"
        user={{ name: "Ines Okafor" }}
        userAction={
          <Dialog trigger={<Button size="xs" variant="ghost">Settings</Button>} title="Settings">
            <p>Theme and language.</p>
          </Dialog>
        }
      >
        <p>Overview</p>
      </AppShell>,
    );
    const opener = button("Edit task");
    await focus(opener);
    await click(opener);
    const modal = screen.getByRole("dialog", { name: "Edit task" });
    await openDrawer();
    await focus(button("Settings"));
    await click(button("Settings"));
    expect(screen.getByRole("dialog", { name: "Settings" })).toBeTruthy();

    expect(await escape()).toBe(true);
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Settings" })).toBeNull());
    expect(drawerOpen()).toBe(true);
    expect(modal.hasAttribute("open")).toBe(true);

    expect(await escape()).toBe(true);
    expect(drawerOpen()).toBe(false);
    expect(modal.hasAttribute("open")).toBe(true);
    expect(document.activeElement).toBe(button("Open menu"));

    await escape();
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Edit task" })).toBeNull());
    expect(document.activeElement).toBe(opener);
  });
});

/* A layer container: a preview, a phone mock-up or a panel that keeps its layers inside its own box. */

function inContainer(ui: ReactNode) {
  return render(
    <MotionConfig reducedMotion="always">
      <input aria-label="Search the site" />
      <LayerContainer data-testid="box" style={{ width: 390, height: 640 }}>
        <p>Preview</p>
        {ui}
      </LayerContainer>
    </MotionConfig>,
  );
}
const press = async (el: Element) => {
  await act(async () => {
    fireEvent.pointerDown(el);
    fireEvent.mouseDown(el);
    fireEvent.pointerUp(el);
    fireEvent.mouseUp(el);
    fireEvent.click(el);
  });
  await flush();
};
const searchBox = () => screen.getByRole("textbox", { name: "Search the site" });

describe("A layer inside a LayerContainer", () => {
  for (const [name, { ui, open, back }] of Object.entries(CASES)) {
    it(`${name}: mounts inside the container, and Escape there closes it`, async () => {
      inContainer(ui);
      const box = screen.getByTestId("box");
      const layer = await open();
      expect(box.contains(layer)).toBe(true);
      await escape();
      await waitFor(() => expect(layer.isConnected).toBe(false));
      await waitFor(() => expect(document.activeElement).toBe(back()));
    });
  }

  it("ignores Escape and presses outside the container, and lets the key reach the page", async () => {
    inContainer(<DropdownMenu defaultOpen trigger={<Button variant="secondary">Filters</Button>} items={[{ id: "recent", label: "Recently scanned" }]} />);
    await flush();
    const menu = screen.getByRole("menu");
    expect(screen.getByTestId("box").contains(menu)).toBe(true);
    let heard = 0;
    const listen = (e: KeyboardEvent) => e.key === "Escape" && heard++;
    window.addEventListener("keydown", listen);
    await focus(searchBox());
    expect(await escape()).toBe(false);
    window.removeEventListener("keydown", listen);
    expect(heard).toBe(1);
    await press(searchBox());
    expect(menu.isConnected).toBe(true);
    // A press inside the container, outside the menu, closes it.
    await press(screen.getByText("Preview"));
    await waitFor(() => expect(menu.isConnected).toBe(false));
  });

  it("a Popover opened by itself stays open while the page is used", async () => {
    inContainer(
      <Popover portal defaultOpen title="Glass plate negative" trigger={<Button variant="secondary">Details</Button>}>
        <p>Harbour at dusk, about 1912.</p>
      </Popover>,
    );
    await flush();
    const panel = screen.getByRole("dialog", { name: "Glass plate negative" });
    expect(screen.getByTestId("box").contains(panel)).toBe(true);
    await focus(searchBox());
    await escape();
    await press(searchBox());
    expect(panel.isConnected).toBe(true);
    await press(screen.getByText("Preview"));
    await waitFor(() => expect(panel.isConnected).toBe(false));
  });

  it("a menu that opens by itself leaves focus where it was", async () => {
    render(
      <MotionConfig reducedMotion="always">
        <input aria-label="Search the site" autoFocus />
        <LayerContainer>
          <DropdownMenu defaultOpen trigger={<Button variant="secondary">Filters</Button>} items={[{ id: "recent", label: "Recently scanned" }]} />
        </LayerContainer>
      </MotionConfig>,
    );
    await flush();
    expect(screen.getByRole("menu")).toBeTruthy();
    expect(document.activeElement).toBe(searchBox());
  });

  it("a Dialog covers only the container: the page stays usable and keeps focus", async () => {
    render(
      <MotionConfig reducedMotion="always">
        <input aria-label="Search the site" autoFocus />
        <LayerContainer data-testid="box">
          <p>Preview</p>
          <Dialog defaultOpen title="Lend this print">
            <Button>Send request</Button>
          </Dialog>
        </LayerContainer>
      </MotionConfig>,
    );
    await flush();
    const box = screen.getByTestId("box");
    const dialog = screen.getByRole("dialog", { name: "Lend this print" });
    expect(dialog.parentElement).toBe(box);
    expect(dialog.hasAttribute("aria-modal")).toBe(false);
    expect(document.activeElement).toBe(searchBox());
    expect(screen.getByText("Preview").hasAttribute("inert")).toBe(true);
    expect(searchBox().closest("[inert]")).toBeNull();
    expect(document.documentElement.style.overflow).not.toBe("hidden");

    // Escape on the page is the page's; inside the dialog it closes it, and the container comes back to life.
    await escape();
    expect(dialog.isConnected).toBe(true);
    await focus(button("Send request"));
    await escape();
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Lend this print" })).toBeNull());
    expect(screen.getByText("Preview").hasAttribute("inert")).toBe(false);
  });

  it("a Dialog opened from inside takes focus, and gives it back", async () => {
    inContainer(
      <Dialog trigger={<Button>Lend this print</Button>} title="Lend this print">
        <Button>Send request</Button>
      </Dialog>,
    );
    await focus(button("Lend this print"));
    await click(button("Lend this print"));
    const dialog = screen.getByRole("dialog", { name: "Lend this print" });
    expect(dialog.parentElement).toBe(screen.getByTestId("box"));
    await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));
    await escape();
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Lend this print" })).toBeNull());
    expect(document.activeElement).toBe(button("Lend this print"));
  });

  it("keeps a Toaster's region out of the top layer, so the container holds it", async () => {
    inContainer(<Toaster />);
    await act(async () => {
      toast("Scan saved");
    });
    await flush();
    const region = screen.getByRole("region", { name: /Notifications/ });
    expect(screen.getByTestId("box").contains(region)).toBe(true);
    expect(region.hasAttribute("popover")).toBe(false);
    await act(async () => toast.dismiss());
  });
});

describe("A LayerContainer around server-rendered content", () => {
  it("keeps the ready-made HTML of a part that hydrates after the container has mounted", async () => {
    let load!: (module: { default: () => ReactNode }) => void;
    const Late = lazy(() => new Promise<{ default: () => ReactNode }>((resolve) => (load = resolve)));
    const Part = () => <p>Ready made</p>;
    const page = (Inner: ComponentType) => (
      <LayerContainer>
        <Suspense fallback={<p>Loading</p>}>
          <Inner />
        </Suspense>
      </LayerContainer>
    );
    const box = document.body.appendChild(document.createElement("div"));
    box.innerHTML = renderToString(page(Part));
    const made = box.querySelector("p");
    const errors: unknown[] = [];
    let root!: Root;
    await act(async () => (root = hydrateRoot(box, page(Late), { onRecoverableError: (error) => errors.push(error) })));
    expect(box.querySelector("p")).toBe(made); // still waiting for its code
    await act(async () => load({ default: Part }));
    expect(errors).toEqual([]);
    expect(box.querySelector("p")).toBe(made);
    await act(async () => root.unmount());
    box.remove();
  });
});

/* Layers inside layers: Floating UI's tree, so a layer opened inside another counts as inside it. */

const pressOn = async (el: Element) => {
  await act(async () => {
    fireEvent.pointerDown(el);
    fireEvent.mouseDown(el);
    fireEvent.pointerUp(el);
    fireEvent.mouseUp(el);
  });
  await flush();
};

describe("A layer inside a Popover", () => {
  for (const name of ["Date picker", "Multi-select", "Time picker", "Dropdown menu", "Select"]) {
    it(`${name}: a press in it keeps the Popover open, and Escape closes one at a time`, async () => {
      const { ui, open, back } = CASES[name];
      render(
        <MotionConfig reducedMotion="always">
          <Popover portal title="Catalogue entry" trigger={<Button variant="secondary">Edit entry</Button>}>
            {ui}
          </Popover>
        </MotionConfig>,
      );
      await focus(button("Edit entry"));
      await click(button("Edit entry"));
      const panel = screen.getByRole("dialog", { name: "Catalogue entry" });
      const layer = await open();
      expect(panel.contains(layer)).toBe(false); // its own portal
      await pressOn(layer);
      expect(panel.isConnected).toBe(true);

      expect(await escape()).toBe(true);
      await waitFor(() => expect(layer.isConnected).toBe(false));
      expect(panel.isConnected).toBe(true);
      await waitFor(() => expect(document.activeElement).toBe(back()));

      await escape();
      await waitFor(() => expect(screen.queryByRole("dialog", { name: "Catalogue entry" })).toBeNull());
    });
  }

  it("a Dialog opened from it keeps it open while it is used", async () => {
    render(
      <MotionConfig reducedMotion="always">
        <Popover portal title="Catalogue entry" trigger={<Button variant="secondary">Edit entry</Button>}>
          <Dialog trigger={<Button>Replace scan</Button>} title="Replace scan">
            <Button>Upload</Button>
          </Dialog>
        </Popover>
      </MotionConfig>,
    );
    await focus(button("Edit entry"));
    await click(button("Edit entry"));
    await click(button("Replace scan"));
    const dialog = screen.getByRole("dialog", { name: "Replace scan" });
    await pressOn(button("Upload"));
    expect(screen.getByRole("dialog", { name: "Catalogue entry" })).toBeTruthy();
    await escape();
    await waitFor(() => expect(dialog.isConnected).toBe(false));
    expect(screen.getByRole("dialog", { name: "Catalogue entry" })).toBeTruthy();
  });

  it("a press outside both still closes it", async () => {
    render(
      <MotionConfig reducedMotion="always">
        <p>Archive</p>
        <Popover portal title="Catalogue entry" trigger={<Button variant="secondary">Edit entry</Button>}>
          {CASES["Date picker"].ui}
        </Popover>
      </MotionConfig>,
    );
    await focus(button("Edit entry"));
    await click(button("Edit entry"));
    await pressOn(screen.getByText("Archive"));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Catalogue entry" })).toBeNull());
  });
});

describe("Layers three deep", () => {
  it("a Popover in a Dialog in a Drawer: one Escape per layer, the topmost first", async () => {
    render(
      <MotionConfig reducedMotion="always">
        <Drawer trigger={<Button>Box 14</Button>} title="Box 14">
          <Dialog trigger={<Button>Edit print</Button>} title="Edit print">
            <Popover portal title="Date taken" trigger={<Button variant="secondary">About 1912</Button>}>
              <p>Taken from the harbour wall.</p>
            </Popover>
          </Dialog>
        </Drawer>
      </MotionConfig>,
    );
    await focus(button("Box 14"));
    await click(button("Box 14"));
    await click(button("Edit print"));
    await click(button("About 1912"));
    const dialog = screen.getByRole("dialog", { name: "Edit print" });
    const panel = screen.getByRole("dialog", { name: "Date taken" });
    expect(dialog.contains(panel)).toBe(true);
    await pressOn(screen.getByText("Taken from the harbour wall."));
    expect(panel.isConnected).toBe(true);

    await escape();
    await waitFor(() => expect(panel.isConnected).toBe(false));
    expect(dialog.isConnected).toBe(true);
    await escape();
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Edit print" })).toBeNull());
    expect(screen.getByRole("dialog", { name: "Box 14" })).toBeTruthy();
    await escape();
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Box 14" })).toBeNull());
  });

  it("a Select in a Dialog opened from a submenu: Escape closes the list, then the dialog", async () => {
    function Archive() {
      const [moving, setMoving] = useState(false);
      return (
        <>
          <DropdownMenu
            trigger={<Button variant="secondary">Print actions</Button>}
            items={[{ type: "sub", id: "move", label: "Move to", items: [{ id: "box", label: "Another box…", onSelect: () => setMoving(true) }] }]}
          />
          <Dialog open={moving} onOpenChange={setMoving} title="Move print">
            <Select label="Box" options={PRIORITIES} defaultValue="low" />
          </Dialog>
        </>
      );
    }
    render(
      <MotionConfig reducedMotion="always">
        <Archive />
      </MotionConfig>,
    );
    await focus(button("Print actions"));
    await keyDown(button("Print actions"), "ArrowDown");
    await keyDown(screen.getByRole("menuitem", { name: "Move to" }), "ArrowRight");
    await click(screen.getByRole("menuitem", { name: "Another box…" }));
    const dialog = await screen.findByRole("dialog", { name: "Move print" });
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    const field = screen.getByRole("combobox", { name: "Box" });
    await focus(field);
    await keyDown(field, "ArrowDown");
    const list = screen.getByRole("listbox", { name: "Box" });
    expect(dialog.contains(list)).toBe(true);
    expect(await escape()).toBe(true);
    await waitFor(() => expect(list.isConnected).toBe(false));
    expect(dialog.isConnected).toBe(true);
    await escape();
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Move print" })).toBeNull());
  });
});
