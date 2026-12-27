// The text effects and scroll pieces: each reads as plain text to screen readers, with and without motion; the states
// the mount test never reaches (a changed value, a mask, a revealed screen, an opened text); keyboard and focus paths;
// controlled and uncontrolled use; and axe on those states.
import { useRef, useState, type ReactNode } from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ChromaticText,
  ExpandableText,
  Parallax,
  RollingNumber,
  ScrollProgress,
  ScrollReveal,
  ScrollRevealTitle,
  ScrollToButton,
  SlotText,
  TextMorph,
  TextReveal,
  TextScramble,
  TextShimmer,
  WaveReveal,
} from "@kilnui/react/porcelain";
import { violations } from "./axe";

const still = (ui: ReactNode) => render(<MotionConfig reducedMotion="always">{ui}</MotionConfig>);
const moving = (ui: ReactNode) => render(<MotionConfig reducedMotion="never">{ui}</MotionConfig>);
const click = (el: Element) => act(async () => void fireEvent.click(el));
/** The text a screen reader gets from an element: everything except what is hidden from it. */
function spoken(root: Element): string {
  const parts: string[] = [];
  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) parts.push(node.textContent ?? "");
    if (!(node instanceof Element) || node.getAttribute("aria-hidden") === "true") return;
    node.childNodes.forEach(walk);
  };
  root.childNodes.forEach(walk);
  return parts.join("").replace(/\s+/g, " ").trim();
}

afterEach(() => vi.useRealTimers());

describe("Text reveal", () => {
  it("names a heading by its whole text once, line breaks read as spaces", async () => {
    const { container } = moving(<TextReveal as="h1" text={"Ship the notes\nbefore lunch"} />);
    const heading = screen.getByRole("heading", { level: 1, name: "Ship the notes before lunch" });
    expect(spoken(heading)).toBe("");
    // Every word is its own piece, drawn for the eye.
    expect(heading.querySelectorAll(".kiln-text-reveal-unit")).toHaveLength(5);
    expect(await violations(container)).toEqual([]);
  });

  it("gives body text a hidden copy, splits letters on request, and only fades with reduced motion", () => {
    const { container } = still(<TextReveal as="p" split="char" text="Hello you" />);
    const paragraph = container.querySelector("p")!;
    expect(spoken(paragraph)).toBe("Hello you");
    const units = paragraph.querySelectorAll<HTMLElement>(".kiln-text-reveal-unit");
    expect(units).toHaveLength(8);
    expect(units[0]!.style.animation).toContain("kiln-text-reveal-fade");
    expect(units[0]!.style.animation).not.toContain("rise");
  });

  it("waits for the view with startOnView, but stays readable", () => {
    const { container } = moving(<TextReveal as="h2" startOnView text="Further down" />);
    expect(screen.getByRole("heading", { name: "Further down" })).toBeTruthy();
    expect(container.querySelector<HTMLElement>(".kiln-text-reveal-unit")!.style.opacity).toBe("0");
  });
});

describe("Scroll reveal", () => {
  it("shows its content once focus lands inside, before it has scrolled into view", async () => {
    moving(
      <ScrollReveal data-testid="reveal">
        <button type="button">Start trial</button>
      </ScrollReveal>,
    );
    const box = screen.getByTestId("reveal");
    await waitFor(() => expect(box.style.opacity).toBe("0"));
    act(() => screen.getByRole("button", { name: "Start trial" }).focus());
    await waitFor(() => expect(box.style.opacity).toBe("1"));
  });

  it("is simply there with reduced motion", async () => {
    still(<ScrollReveal data-testid="reveal">Pricing</ScrollReveal>);
    await waitFor(() => expect(screen.getByTestId("reveal").style.opacity).toBe("1"));
  });

  it.each(["blur", "word", "line", "tracking", "wipe"] as const)("names the %s title by its text", async (variant) => {
    const { container } = moving(<ScrollRevealTitle variant={variant} as="h3" lines={["Everything you ship,", "in one place"]} text="Everything you ship, in one place" />);
    expect(screen.getByRole("heading", { level: 3, name: "Everything you ship, in one place" })).toBeTruthy();
    expect(await violations(container)).toEqual([]);
  });
});

describe("Text morph", () => {
  function Status() {
    const [text, setText] = useState("Publish");
    return (
      <>
        <button type="button" onClick={() => setText((t) => (t === "Publish" ? "Published" : "Unpublish"))}>
          Next
        </button>
        <p data-testid="status">
          <TextMorph text={text} />
        </p>
      </>
    );
  }

  it("reads the current text once and draws one piece per letter", async () => {
    still(<Status />);
    const status = screen.getByTestId("status");
    expect(spoken(status)).toBe("Publish");
    await click(screen.getByRole("button", { name: "Next" }));
    expect(spoken(status)).toBe("Published");
    await waitFor(() => expect(status.querySelectorAll("[aria-hidden='true'] .inline-block.whitespace-pre")).toHaveLength(9));
    await click(screen.getByRole("button", { name: "Next" }));
    expect(spoken(status)).toBe("Unpublish");
    expect(await violations(status)).toEqual([]);
  });
});

describe("Text shimmer", () => {
  it("is busy while active and settles when done, reading the plain text", async () => {
    const { rerender, container } = moving(<TextShimmer as="p" text="Generating summary" />);
    const line = container.querySelector("p")!;
    expect(line.getAttribute("aria-busy")).toBe("true");
    expect(line.textContent).toBe("Generating summary");
    rerender(
      <MotionConfig reducedMotion="never">
        <TextShimmer as="p" text="Summary ready" active={false} />
      </MotionConfig>,
    );
    expect(line.hasAttribute("aria-busy")).toBe(false);
    await waitFor(() => expect(line.textContent).toBe("Summary ready"));
    expect(await violations(container)).toEqual([]);
  });
});

describe("Text scramble", () => {
  it("reads only the final text, and keeps its width while it scrambles", () => {
    const { container, rerender } = moving(<TextScramble text="KILN-7Q4M" />);
    const root = container.firstElementChild as HTMLElement;
    expect(spoken(root)).toBe("KILN-7Q4M");
    rerender(
      <MotionConfig reducedMotion="never">
        <TextScramble text="KILN-H8ZD" />
      </MotionConfig>,
    );
    expect(spoken(root)).toBe("KILN-H8ZD");
    // The unseen sizer always holds the final text.
    expect(root.querySelector(".invisible")!.textContent).toBe("KILN-H8ZD");
  });

  it("replays from the button around it when pointed at or focused", async () => {
    const raf = vi.spyOn(window, "requestAnimationFrame");
    moving(
      <button type="button">
        <TextScramble text="Journal" playOnHover />
      </button>,
    );
    const button = screen.getByRole("button", { name: "Journal" });
    const before = raf.mock.calls.length;
    act(() => button.focus());
    expect(raf.mock.calls.length).toBeGreaterThan(before);
    raf.mockRestore();
  });
});

describe("Chromatic text", () => {
  it("reads the phrase with the word on screen, plays through once and rests on the last word", async () => {
    vi.useFakeTimers();
    const { container } = still(<ChromaticText prefix="Built for" words={["designers", "engineers", "everyone"]} hold={1} data-testid="line" />);
    const line = screen.getByTestId("line");
    expect(spoken(line)).toBe("Built for designers");
    await act(async () => void vi.advanceTimersByTime(1000));
    expect(spoken(line)).toBe("Built for engineers");
    await act(async () => void vi.advanceTimersByTime(1000));
    expect(spoken(line)).toBe("Built for everyone");
    await act(async () => void vi.advanceTimersByTime(5000));
    expect(spoken(line)).toBe("Built for everyone");
    vi.useRealTimers();
    expect(await violations(container)).toEqual([]);
  });

  it("holds while paused, and loops when asked", async () => {
    vi.useFakeTimers();
    const { rerender } = still(<ChromaticText words={["one", "two"]} hold={1} loop paused data-testid="line" />);
    const line = screen.getByTestId("line");
    await act(async () => void vi.advanceTimersByTime(3000));
    expect(spoken(line)).toBe("one");
    rerender(
      <MotionConfig reducedMotion="always">
        <ChromaticText words={["one", "two"]} hold={1} loop data-testid="line" />
      </MotionConfig>,
    );
    await act(async () => void vi.advanceTimersByTime(1000));
    expect(spoken(line)).toBe("two");
    await act(async () => void vi.advanceTimersByTime(1000));
    expect(spoken(line)).toBe("one");
  });
});

describe("Slot text", () => {
  it("reads the formatted value, announces changes when asked, and rolls letters as a cascade", async () => {
    const format = (n: number) => `$${n}`;
    const { container, rerender } = moving(
      <>
        <SlotText value={24} format={format} announce data-testid="price" />
        <SlotText value="Ready" effect="cascade" data-testid="status" />
      </>,
    );
    const price = screen.getByTestId("price");
    expect(spoken(price)).toBe("$24");
    expect(price.querySelector("[aria-live='polite']")!.textContent).toBe("$24");
    rerender(
      <MotionConfig reducedMotion="never">
        <SlotText value={19} format={format} announce data-testid="price" />
        <SlotText value="Live" effect="cascade" data-testid="status" />
      </MotionConfig>,
    );
    expect(spoken(price)).toBe("$19");
    expect(spoken(screen.getByTestId("status"))).toBe("Live");
    expect(await violations(container)).toEqual([]);
  });

  it("groups numbers by default", () => {
    still(<SlotText value={12480} data-testid="n" />);
    expect(spoken(screen.getByTestId("n"))).toBe("12,480");
  });
});

describe("Rolling number", () => {
  function Balance({ roll = false }: { roll?: boolean }) {
    const [hidden, setHidden] = useState(false);
    const [value, setValue] = useState(1284.6);
    return (
      <div data-testid="box">
        <button type="button" onClick={() => setHidden((h) => !h)}>
          Toggle
        </button>
        <button type="button" onClick={() => setValue((v) => v + 100)}>
          Add
        </button>
        <RollingNumber value={value} masked={hidden} maskLabel="Balance hidden" animation={roll ? "roll" : "count"} announce={false} />
      </div>
    );
  }

  it.each([false, true])("hides its digits and the change behind dots, and reads the mask label (roll: %s)", async (roll) => {
    moving(<Balance roll={roll} />);
    const box = screen.getByTestId("box");
    const figure = box.lastElementChild!;
    await click(screen.getByRole("button", { name: "Add" }));
    expect(figure.textContent).toContain("+$100.00");
    await click(screen.getByRole("button", { name: "Toggle" }));
    // The chip fades out; the digits turn to dots.
    await waitFor(() => expect(spoken(figure)).toBe("Balance hidden"));
    expect(figure.textContent).toContain("•");
    expect(await violations(box)).toEqual([]);
    await click(screen.getByRole("button", { name: "Toggle" }));
    expect(spoken(figure)).toMatch(/^\$1,384\.60/);
  });

  it("goes back to counting once the digits of an unmask have landed", async () => {
    vi.useFakeTimers();
    const format = (v: number) => String(Math.round(v));
    const { container, rerender } = still(<RollingNumber value={42} masked format={format} />);
    const figure = () => container.querySelector("[data-n]");
    expect(figure()).toBeNull();
    rerender(
      <MotionConfig reducedMotion="always">
        <RollingNumber value={42} masked={false} format={format} />
      </MotionConfig>,
    );
    await act(async () => void vi.advanceTimersByTime(50));
    expect(figure()?.getAttribute("data-n")).toBe("42");
  });

  it("shows its value at once with startOnView under reduced motion", () => {
    const { container } = still(<RollingNumber value={3918} startOnView format={(v) => Math.round(v).toLocaleString("en-US")} />);
    expect(container.querySelector("[data-n]")!.getAttribute("data-n")).toBe("3,918");
  });

  it("waits at zero for the view with startOnView, while screen readers get the value", () => {
    const { container } = moving(<RollingNumber value={3918} startOnView format={(v) => Math.round(v).toLocaleString("en-US")} />);
    expect(container.querySelector("[data-n]")!.getAttribute("data-n")).toBe("0");
    expect(container.querySelector(".sr-only")!.textContent).toBe("3,918");
  });
});

describe("Expandable text", () => {
  const long = "A planning board for small product teams. ".repeat(12);

  it("opens and closes from its toggle, which names the action and points at the text", async () => {
    const onExpandedChange = vi.fn();
    const { container } = still(
      <ExpandableText onExpandedChange={onExpandedChange} moreLabel="Show full description" lessLabel="Hide description">
        <p>{long}</p>
      </ExpandableText>,
    );
    const toggle = screen.getByRole("button", { name: "Show full description" });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    const content = document.getElementById(toggle.getAttribute("aria-controls")!)!;
    expect(content.textContent).toContain("planning board");
    await click(toggle);
    expect(onExpandedChange).toHaveBeenLastCalledWith(true);
    expect(screen.getByRole("button", { name: "Hide description" }).getAttribute("aria-expanded")).toBe("true");
    expect(await violations(container)).toEqual([]);
    await click(toggle);
    expect(onExpandedChange).toHaveBeenLastCalledWith(false);
  });

  it("follows the caller when controlled", async () => {
    function Controlled() {
      const [open, setOpen] = useState(true);
      return (
        <>
          <button type="button" onClick={() => setOpen(false)}>
            Collapse
          </button>
          <ExpandableText expanded={open} onExpandedChange={setOpen}>
            {long}
          </ExpandableText>
        </>
      );
    }
    still(<Controlled />);
    expect(screen.getByRole("button", { name: "Show less" }).getAttribute("aria-expanded")).toBe("true");
    await click(screen.getByRole("button", { name: "Collapse" }));
    expect(screen.getByRole("button", { name: "Read more" }).getAttribute("aria-expanded")).toBe("false");
  });
});

describe("Wave reveal", () => {
  function Checkout({ onDone }: { onDone: (revealed: boolean) => void }) {
    const [paid, setPaid] = useState(false);
    return (
      <WaveReveal
        revealed={paid}
        onRevealComplete={onDone}
        revealedContent={
          <div>
            <p>Payment received</p>
            <button type="button" onClick={() => setPaid(false)}>
              Done
            </button>
          </div>
        }
      >
        <button type="button" onClick={() => setPaid(true)}>
          Pay $48.00
        </button>
      </WaveReveal>
    );
  }

  it("keeps only the screen on show in the accessibility tree, and hands focus across", async () => {
    const onDone = vi.fn();
    const { container } = still(<Checkout onDone={onDone} />);
    expect(screen.queryByRole("button", { name: "Done" })).toBeNull();
    const pay = screen.getByRole("button", { name: "Pay $48.00" });
    act(() => pay.focus());
    await click(pay);
    const done = screen.getByRole("button", { name: "Done" });
    expect(document.activeElement).toBe(done);
    await waitFor(() => expect(onDone).toHaveBeenCalledWith(true));
    expect(screen.queryByRole("button", { name: "Pay $48.00" })).toBeNull();
    expect(container.querySelector("[inert]")!.textContent).toContain("Pay $48.00");
    expect(await violations(container)).toEqual([]);
    await click(done);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Pay $48.00" }));
    await waitFor(() => expect(onDone).toHaveBeenLastCalledWith(false));
  });
});

describe("Scroll pieces", () => {
  it("draws Parallax content in place under reduced motion", () => {
    still(
      <Parallax data-testid="layer">
        <p>Layer</p>
      </Parallax>,
    );
    expect(screen.getByTestId("layer").style.transform).toBe("");
    expect(screen.getByText("Layer")).toBeTruthy();
  });

  it("hides Scroll progress from screen readers in both shapes", async () => {
    const { container } = still(
      <>
        <ScrollProgress data-testid="bar" fixed={false} />
        <ScrollProgress data-testid="ring" variant="circle" />
      </>,
    );
    expect(screen.getByTestId("bar").getAttribute("aria-hidden")).toBe("true");
    expect(screen.getByTestId("ring").getAttribute("aria-hidden")).toBe("true");
    expect(screen.getByTestId("ring").querySelectorAll("circle")).toHaveLength(2);
    expect(await violations(container)).toEqual([]);
  });

  function Guide({ focusTarget = true, cancel = false }: { focusTarget?: boolean; cancel?: boolean }) {
    const box = useRef<HTMLDivElement>(null);
    return (
      <div ref={box} data-testid="box">
        <ScrollToButton to="#pricing" container={box} offset={16} focusTarget={focusTarget} onClick={(e) => cancel && e.preventDefault()}>
          Jump to pricing
        </ScrollToButton>
        <ScrollToButton to={0} container={box}>
          Back to top
        </ScrollToButton>
        <section id="pricing" aria-label="Pricing">
          Plans
        </section>
      </div>
    );
  }

  it("scrolls its box to the section, jumping under reduced motion, and moves focus there", async () => {
    still(<Guide />);
    const box = screen.getByTestId("box");
    const scrollTo = vi.fn();
    box.scrollTo = scrollTo as typeof box.scrollTo;
    await click(screen.getByRole("button", { name: "Jump to pricing" }));
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "auto" });
    const section = screen.getByRole("region", { name: "Pricing" });
    expect(document.activeElement).toBe(section);
    expect(section.getAttribute("tabindex")).toBe("-1");
    await click(screen.getByRole("button", { name: "Back to top" }));
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 0, behavior: "auto" });
  });

  it("glides with motion, and leaves focus alone when told to or when the click was cancelled", async () => {
    moving(<Guide focusTarget={false} />);
    const box = screen.getByTestId("box");
    const scrollTo = vi.fn();
    box.scrollTo = scrollTo as typeof box.scrollTo;
    const button = screen.getByRole("button", { name: "Jump to pricing" });
    act(() => button.focus());
    await click(button);
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });
    expect(document.activeElement).toBe(button);
  });

  it("does nothing when the click is cancelled", async () => {
    still(<Guide cancel />);
    const box = screen.getByTestId("box");
    const scrollTo = vi.fn();
    box.scrollTo = scrollTo as typeof box.scrollTo;
    await click(screen.getByRole("button", { name: "Jump to pricing" }));
    expect(scrollTo).not.toHaveBeenCalled();
  });
});
