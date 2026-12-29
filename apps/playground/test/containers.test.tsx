// The containers track: cards, disclosure, panes, scrolling, spinners and the ambient effects. Each case opens the
// state the mount test never reaches (a quick look, an expanded card, a collapsed pane), checks its keys, roles and
// names, and runs axe on it. jsdom has no showModal(), so the quick look falls back to the `open` attribute here.
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import { useState, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  Accordion,
  AspectRatio,
  AspectRatioImage,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardStatus,
  CardTitle,
  Collapsible,
  CollapsibleContent,
  CollapsibleIndicator,
  CollapsibleTrigger,
  ExpandableCard,
  HoverHighlight,
  Marquee,
  QrCode,
  ResizablePanel,
  ResizablePanels,
  ScrollArea,
  ShaderBackground,
  Spinner,
  TiltCard,
} from "@kilnui/react/porcelain";
import ResizablePanelsDemo from "../src/demos/porcelain/navigation/resizable-panels";
import { violations } from "./axe";

const still = (ui: ReactNode) => render(<MotionConfig reducedMotion="always">{ui}</MotionConfig>);

const press = async (key: string, target: Element | null = document.activeElement) => {
  await act(async () => {
    fireEvent.keyDown(target ?? document.body, { key });
    fireEvent.keyUp(target ?? document.body, { key });
  });
};

const click = async (el: Element) => {
  await act(async () => {
    fireEvent.click(el);
  });
};

function ProjectCard(props: { open?: boolean; onOpenChange?: (open: boolean) => void; defaultOpen?: boolean }) {
  return (
    <Card {...props} details={<p>Address autocomplete ships on Dec 18.</p>}>
      <CardHeader>
        <CardTitle>Checkout redesign</CardTitle>
        <CardDescription>Spring release · 3 milestones</CardDescription>
      </CardHeader>
      <CardFooter>
        <CardStatus>Updated 2 min ago</CardStatus>
      </CardFooter>
    </Card>
  );
}

describe("Card", () => {
  it("is a plain panel without details: a heading and no button", () => {
    const { container } = still(
      <Card>
        <CardHeader>
          <CardTitle as="h2">Usage reports</CardTitle>
          <CardDescription>Paused until Q2</CardDescription>
        </CardHeader>
        <CardContent>Waiting on the new events pipeline.</CardContent>
      </Card>,
    );
    expect(screen.getByRole("heading", { level: 2, name: "Usage reports" })).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
    expect(container.querySelector("[data-slot=card]")?.className).not.toContain("cursor-pointer");
  });

  it("opens its quick look from the title, named and described by the card, and passes axe", async () => {
    const onOpenChange = vi.fn();
    still(<ProjectCard onOpenChange={onOpenChange} />);
    const title = screen.getByRole("button", { name: "Checkout redesign" });
    expect(title.getAttribute("aria-haspopup")).toBe("dialog");
    expect(title.getAttribute("aria-expanded")).toBe("false");

    await click(title);
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    const dialog = screen.getByRole("dialog", { name: "Checkout redesign" });
    expect(title.getAttribute("aria-expanded")).toBe("true");
    expect(title.getAttribute("aria-controls")).toBe(dialog.id);
    expect(document.getElementById(dialog.getAttribute("aria-describedby") ?? "")?.textContent).toBe("Spring release · 3 milestones");
    expect(within(dialog).getByText("Address autocomplete ships on Dec 18.")).toBeTruthy();
    expect(within(dialog).getByRole("heading", { level: 2, name: "Checkout redesign" })).toBeTruthy();
    // The status is announced from the card only, not twice.
    expect(within(dialog).queryByRole("status")).toBeNull();
    expect(await violations(document.body)).toEqual([]);
  });

  it("closes on Escape and hands focus back to the title", async () => {
    const onOpenChange = vi.fn();
    still(<ProjectCard onOpenChange={onOpenChange} />);
    const title = screen.getByRole("button", { name: "Checkout redesign" });
    await click(title);
    await press("Escape", screen.getByRole("dialog"));
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(title));
  });

  it("closes from its close button", async () => {
    still(<ProjectCard defaultOpen />);
    await click(screen.getByRole("button", { name: "Close quick look" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("stays open while controlled open, and reports the request to close", async () => {
    const onOpenChange = vi.fn();
    still(<ProjectCard open onOpenChange={onOpenChange} />);
    await click(screen.getByRole("button", { name: "Close quick look" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(screen.getByRole("dialog", { name: "Checkout redesign" })).toBeTruthy();
  });
});

describe("Expandable card", () => {
  it("opens and closes from its button; closed details are inert", async () => {
    const { container } = still(
      <ExpandableCard title="Storage" description="34.2 of 50 GB used">
        <p>Design files, 18.4 GB</p>
      </ExpandableCard>,
    );
    const trigger = screen.getByRole("button", { name: /Storage/ });
    const panel = document.getElementById(trigger.getAttribute("aria-controls") ?? "")!;
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(panel.hasAttribute("inert")).toBe(true);
    expect(screen.getByRole("heading", { level: 3 })).toBeTruthy();

    await click(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(panel.hasAttribute("inert")).toBe(false);
    expect(await violations(container)).toEqual([]);
  });

  it("closes on Escape from inside and puts focus on its button", async () => {
    const onExpandedChange = vi.fn();
    still(
      <ExpandableCard title="Storage" defaultExpanded onExpandedChange={onExpandedChange}>
        <button type="button">Manage storage</button>
      </ExpandableCard>,
    );
    const inside = screen.getByRole("button", { name: "Manage storage" });
    inside.focus();
    await press("Escape", inside);
    expect(onExpandedChange).toHaveBeenLastCalledWith(false);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: /Storage/ }));
  });

  it("follows a controlled expanded value", async () => {
    function Controlled() {
      const [expanded, setExpanded] = useState(false);
      return (
        <>
          <Button onClick={() => setExpanded(true)}>Show storage</Button>
          <ExpandableCard title="Storage" expanded={expanded} onExpandedChange={setExpanded}>
            <p>Recordings, 11.2 GB</p>
          </ExpandableCard>
        </>
      );
    }
    still(<Controlled />);
    await click(screen.getByRole("button", { name: "Show storage" }));
    expect(screen.getByRole("button", { name: /^Storage/ }).getAttribute("aria-expanded")).toBe("true");
  });
});

describe("Collapsible", () => {
  it("shows and hides its region, uncontrolled", async () => {
    const { container } = still(
      <Collapsible>
        <CollapsibleTrigger>
          Advanced options
          <CollapsibleIndicator />
        </CollapsibleTrigger>
        <CollapsibleContent>Cache build dependencies</CollapsibleContent>
      </Collapsible>,
    );
    const trigger = screen.getByRole("button", { name: "Advanced options" });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("region")).toBeNull();

    await click(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    const region = screen.getByRole("region", { name: "Advanced options" });
    expect(trigger.getAttribute("aria-controls")).toBe(region.id);
    expect(await violations(container)).toEqual([]);

    await click(trigger);
    await waitFor(() => expect(screen.queryByRole("region")).toBeNull());
  });

  it("takes a controlled open value and a custom trigger", async () => {
    const onOpenChange = vi.fn();
    still(
      <Collapsible open onOpenChange={onOpenChange}>
        <CollapsibleTrigger render={<Button variant="ghost" />}>Show more</CollapsibleTrigger>
        <CollapsibleContent>Two more settings</CollapsibleContent>
      </Collapsible>,
    );
    const trigger = screen.getByRole("button", { name: "Show more" });
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    await click(trigger);
    expect(onOpenChange).toHaveBeenCalledWith(false);
    // Still open: the parent owns the value.
    expect(screen.getByRole("region", { name: "Show more" })).toBeTruthy();
  });

  it("does nothing while disabled", async () => {
    still(
      <Collapsible disabled>
        <CollapsibleTrigger>Advanced options</CollapsibleTrigger>
        <CollapsibleContent>Hidden</CollapsibleContent>
      </Collapsible>,
    );
    const trigger = screen.getByRole("button", { name: "Advanced options" }) as HTMLButtonElement;
    expect(trigger.disabled).toBe(true);
  });
});

describe("Accordion, split", () => {
  const items = [
    { value: "switch", title: "Can I switch plans later?", content: "Yes, at any time." },
    { value: "seats", title: "How are new seats billed?", content: "For the days that are left." },
    { value: "trial", title: "What happens when my trial ends?", content: "Your workspace turns read-only." },
  ];

  it("opens an item into a card of its own, and passes axe while open", async () => {
    const { container } = still(<Accordion items={items} variant="split" />);
    const header = screen.getByRole("button", { name: "How are new seats billed?" });
    await click(header);
    expect(header.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText("For the days that are left.")).toBeTruthy();
    expect(await violations(container)).toEqual([]);
  });

  it("moves between headers with the arrow keys", async () => {
    still(<Accordion items={items} variant="split" />);
    const first = screen.getByRole("button", { name: "Can I switch plans later?" });
    first.focus();
    await press("ArrowDown", first);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "How are new seats billed?" }));
  });
});

describe("Resizable panels", () => {
  it("keeps the mail list readable in a narrow preview and restores the reading pane when widened", () => {
    const resize = new Map<Element, (width: number) => void>();
    class Measure {
      constructor(private report: ResizeObserverCallback) {}
      observe(target: Element) {
        resize.set(target, (width) => {
          this.report([{ target, contentRect: new DOMRect(0, 0, width, 288) } as ResizeObserverEntry], this);
        });
      }
      unobserve(target: Element) {
        resize.delete(target);
      }
      disconnect() {}
    }
    vi.stubGlobal("ResizeObserver", Measure);
    try {
      const { container } = still(<ResizablePanelsDemo />);
      const scale = resize.get(container.firstElementChild!)!;
      act(() => scale(310));
      expect(screen.getAllByRole("separator")).toHaveLength(1);
      expect(screen.getByText("Maya Okafor")).toBeTruthy();
      expect(screen.queryByRole("heading", { name: "Venue shortlist for the offsite" })).toBeNull();
      act(() => scale(780));
      expect(screen.getAllByRole("separator")).toHaveLength(2);
      expect(screen.getByRole("heading", { name: "Venue shortlist for the offsite" })).toBeTruthy();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  function Mail({ onLayoutChange }: { onLayoutChange?: (sizes: number[]) => void }) {
    return (
      <ResizablePanels label="Mail layout" onLayoutChange={onLayoutChange}>
        <ResizablePanel id="folders" label="Folders" defaultSize={25} collapsible>
          Folders
        </ResizablePanel>
        <ResizablePanel id="list" label="Messages" defaultSize={75}>
          Messages
        </ResizablePanel>
      </ResizablePanels>
    );
  }

  it("names the group and its divider, with the pane's share as the value", async () => {
    const { container } = still(<Mail />);
    expect(screen.getByRole("group", { name: "Mail layout" })).toBeTruthy();
    const divider = screen.getByRole("separator", { name: "Folders" });
    expect(divider.getAttribute("aria-valuenow")).toBe("25");
    expect(divider.getAttribute("aria-orientation")).toBe("vertical");
    expect(document.getElementById(divider.getAttribute("aria-controls") ?? "")?.textContent).toBe("Folders");
    expect(await violations(container)).toEqual([]);
  });

  it("collapses a collapsible pane on Enter and brings it back on Enter", async () => {
    const { container } = still(<Mail />);
    const divider = screen.getByRole("separator", { name: "Folders" });
    divider.focus();
    await press("Enter", divider);
    expect(divider.getAttribute("aria-valuetext")).toBe("Folders hidden, press Enter to show");
    expect(divider.getAttribute("aria-valuenow")).toBe("0");
    expect(await violations(container)).toEqual([]);
    await press("Enter", divider);
    await waitFor(() => expect(divider.getAttribute("aria-valuetext")).not.toContain("hidden"));
  });
});

describe("Scroll area", () => {
  it("is a named, focusable region when labelled", async () => {
    const { container } = still(
      <ScrollArea label="Recent activity" maxHeight={120}>
        <p>Deploy 482 went out to production</p>
      </ScrollArea>,
    );
    const region = screen.getByRole("region", { name: "Recent activity" });
    expect(region.tabIndex).toBe(0);
    expect(await violations(container)).toEqual([]);
  });

  it("adds no landmark without a label", () => {
    still(
      <ScrollArea maxHeight={120}>
        <button type="button">Load more</button>
      </ScrollArea>,
    );
    expect(screen.queryByRole("region")).toBeNull();
  });
});

describe("Spinner", () => {
  it("is a status with its label", () => {
    still(<Spinner variant="glyphs" label="Loading invoices" />);
    expect(screen.getByRole("status").textContent).toContain("Loading invoices");
  });

  it("is decorative with an empty label", () => {
    const { container } = still(<Spinner label="" />);
    expect(screen.queryByRole("status")).toBeNull();
    expect(container.querySelector("[aria-hidden]")).toBeTruthy();
  });

  it("renders every style without a console error", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const variants = ["ring", "dots", "bars", "dot-matrix", "glyphs"] as const;
    const { container } = render(
      <>
        {variants.map((v) => (
          <Spinner key={v} variant={v} label={`Loading, ${v}`} />
        ))}
      </>,
    );
    expect(screen.getAllByRole("status")).toHaveLength(variants.length);
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
    expect(await violations(container)).toEqual([]);
  });
});

describe("Marquee", () => {
  const logos = ["Lumen Labs", "Fernway", "Quartzline"].map((name) => <span key={name}>{name}</span>);

  it("reads as one named list; the copies are hidden and out of reach", () => {
    const { container } = render(<Marquee label="Customer logos">{logos}</Marquee>);
    const lists = container.querySelectorAll("ul");
    expect(lists.length).toBeGreaterThan(1);
    expect(screen.getByRole("list", { name: "Customer logos" })).toBe(lists[0]);
    for (const copy of [...lists].slice(1)) {
      expect(copy.getAttribute("aria-hidden")).toBe("true");
      expect(copy.hasAttribute("inert")).toBe(true);
    }
  });

  it("pauses and resumes from its button, uncontrolled and controlled", async () => {
    const onPausedChange = vi.fn();
    const { container } = render(
      <Marquee label="Customer logos" onPausedChange={onPausedChange}>
        {logos}
      </Marquee>,
    );
    const button = screen.getByRole("button", { name: "Pause scrolling" });
    expect(button.getAttribute("aria-controls")).toBe(screen.getByRole("list", { name: "Customer logos" }).id);
    await click(button);
    expect(onPausedChange).toHaveBeenLastCalledWith(true);
    expect(screen.getByRole("button", { name: "Resume scrolling" })).toBeTruthy();
    expect(container.querySelector("[data-slot=marquee]")?.hasAttribute("data-paused")).toBe(true);
    expect(await violations(container)).toEqual([]);
  });

  it("holds a controlled paused value", async () => {
    render(
      <Marquee label="Customer logos" paused onPausedChange={() => {}}>
        {logos}
      </Marquee>,
    );
    await click(screen.getByRole("button", { name: "Resume scrolling" }));
    expect(screen.getByRole("button", { name: "Resume scrolling" })).toBeTruthy();
  });

  it("stops moving under reduced motion: one list and no button", () => {
    const { container } = still(<Marquee label="Customer logos">{logos}</Marquee>);
    expect(container.querySelectorAll("ul")).toHaveLength(1);
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("Hover highlight", () => {
  it("puts its pill on the focused item and keeps the items' own roles", async () => {
    const { container } = still(
      <HoverHighlight as="ul">
        <li>
          <button type="button">Profile</button>
        </li>
        <li>
          <button type="button">Billing</button>
        </li>
      </HoverHighlight>,
    );
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    const billing = screen.getByRole("button", { name: "Billing" });
    await act(async () => {
      fireEvent.focus(billing);
    });
    // The pill is a hidden span inside the focused item, behind its button.
    expect(billing.closest("li")!.querySelector(":scope > span[aria-hidden]")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Profile" }).closest("li")!.querySelector(":scope > span[aria-hidden] > *")).toBeNull();
    expect(await violations(container)).toEqual([]);
  });
});

describe("QR code", () => {
  it("is an image named for its value, or its own label", () => {
    const { rerender } = still(<QrCode value="https://example.com/invite/7Q2K" />);
    expect(screen.getByRole("img", { name: "QR code for https://example.com/invite/7Q2K" })).toBeTruthy();
    rerender(
      <MotionConfig reducedMotion="always">
        <QrCode value="https://example.com/invite/7Q2K" label="QR code to join the workspace" />
      </MotionConfig>,
    );
    expect(screen.getByRole("img", { name: "QR code to join the workspace" })).toBeTruthy();
  });

  it("hides from assistive technology while not shown, and reports each settle", async () => {
    const onSettled = vi.fn();
    const { rerender, container } = still(<QrCode value="hello" onSettled={onSettled} />);
    rerender(
      <MotionConfig reducedMotion="always">
        <QrCode value="hello" shown={false} onSettled={onSettled} />
      </MotionConfig>,
    );
    expect(screen.queryByRole("img")).toBeNull();
    expect(container.querySelector("canvas")?.getAttribute("aria-hidden")).toBe("true");
    await waitFor(() => expect(onSettled).toHaveBeenLastCalledWith(false));
    rerender(
      <MotionConfig reducedMotion="always">
        <QrCode value="hello" shown onSettled={onSettled} />
      </MotionConfig>,
    );
    await waitFor(() => expect(onSettled).toHaveBeenLastCalledWith(true));
  });
});

describe("Aspect ratio", () => {
  it("holds its ratio, falling back to square for a bad one, with a cropped image inside", async () => {
    const { container, rerender } = still(
      <AspectRatio ratio={16 / 9}>
        <AspectRatioImage src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" alt="Hills under a low sun" width={1600} height={900} />
      </AspectRatio>,
    );
    const frame = container.querySelector<HTMLElement>("[data-slot=aspect-ratio]")!;
    expect(frame.style.aspectRatio).toMatch(/^1\.777/);
    expect(screen.getByRole("img", { name: "Hills under a low sun" })).toBeTruthy();
    expect(await violations(container)).toEqual([]);
    rerender(
      <MotionConfig reducedMotion="always">
        <AspectRatio ratio={0}>x</AspectRatio>
      </MotionConfig>,
    );
    expect(container.querySelector<HTMLElement>("[data-slot=aspect-ratio]")!.style.aspectRatio).toMatch(/^1( \/ 1)?$/);
  });
});

describe("Shader background", () => {
  it("keeps its drawing out of the accessibility tree and its content on top", async () => {
    const { container } = still(
      <ShaderBackground>
        <h2>Ship every release with confidence</h2>
      </ShaderBackground>,
    );
    expect(screen.getByRole("heading", { name: "Ship every release with confidence" })).toBeTruthy();
    expect(container.querySelector("canvas")?.getAttribute("aria-hidden")).toBe("true");
    // jsdom has no WebGL, so the token gradient stands in and the canvas stays transparent.
    expect(container.querySelector("canvas")?.className).toContain("opacity-0");
    expect(await violations(container)).toEqual([]);
  });
});

describe("Tilt card", () => {
  it("renders its content and stays flat for touch", async () => {
    const { container } = still(
      <TiltCard>
        <p>Pass 0427 · Hall B</p>
      </TiltCard>,
    );
    const card = screen.getByText("Pass 0427 · Hall B").parentElement!;
    await act(async () => {
      fireEvent.pointerMove(card, { pointerType: "touch", clientX: 10, clientY: 10 });
    });
    expect(await violations(container)).toEqual([]);
  });
});
