// The effects as components people build with: the caller's ref and native props reach the root and never replace what
// the effect does with its element, the words they write can be replaced, and they follow a right-to-left page.
import { createRef, type ReactNode } from "react";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CardDealer, ContentResolve, IconMorph, type CardDealerCard } from "@kilnui/react/porcelain";

const still = (ui: ReactNode) => render(<MotionConfig reducedMotion="always">{ui}</MotionConfig>);
const flush = () => act(async () => {});

describe("Card dealer", () => {
  const cards: CardDealerCard[] = [
    { id: "vega", zone: "hand", label: "Vega: the summer triangle's brightest" },
    { id: "deneb", zone: "hand", label: "Deneb: the swan's tail" },
    { id: "altair", zone: "deck", label: "Altair: the eagle's eye" },
    { id: "polaris", zone: "pile", label: "Polaris: due north" },
  ];
  const face = (card: CardDealerCard) => <span>{card.id}</span>;

  // jsdom has no layout: give the table a size, so the cards have somewhere to go.
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(400);
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(320);
  });
  afterEach(() => vi.restoreAllMocks());

  it("hands its table to the caller's ref and still lays out the cards", async () => {
    const ref = createRef<HTMLElement>();
    still(<CardDealer ref={ref} id="stars" label="Star cards" cards={cards} onCardSelect={() => {}} renderFace={face} />);
    await flush();
    const table = screen.getByRole("region", { name: "Star cards" });
    expect(ref.current).toBe(table);
    expect(table.id).toBe("stars");
    expect(within(table).getAllByRole("button")).toHaveLength(2);
  });

  it("names its zones in the caller's words", async () => {
    const { rerender } = still(<CardDealer label="Star cards" labels={{ pile: "found" }} cards={cards} renderFace={face} />);
    await flush();
    rerender(
      <MotionConfig reducedMotion="always">
        <CardDealer label="Star cards" labels={{ pile: "found" }} cards={cards.map((card) => ({ ...card, zone: "pile" as const }))} renderFace={face} />
      </MotionConfig>,
    );
    await flush();
    expect(screen.getByRole("region").querySelector("[aria-live]")!.textContent).toBe("0 in the deck, 0 in the hand, 4 found.");
  });

  it("puts the deck at the start of a right-to-left table", async () => {
    const deckX = async (dir: "ltr" | "rtl") => {
      const { unmount } = still(<CardDealer dir={dir} style={{ direction: dir }} label="Star cards" cards={cards} renderFace={face} />);
      await flush();
      // The deck comes first in the table's own order; Motion places it on its next frame.
      const deck = screen.getByRole("region").querySelector<HTMLElement>(":scope > div")!;
      await waitFor(() => expect(deck.style.transform).toMatch(/translateX/));
      const x = Number(/translateX\((-?[\d.]+)px\)/.exec(deck.style.transform)?.[1]);
      unmount();
      return x;
    };
    expect(await deckX("ltr")).toBe(16);
    // 400 wide, an 84 px card, 16 px from the edge.
    expect(await deckX("rtl")).toBe(300);
  });
});

describe("Content resolve", () => {
  // jsdom has no Web Animations; the skeleton holds each piece with one.
  beforeEach(() => {
    Element.prototype.animate = vi.fn(() => ({ cancel() {} }) as unknown as Animation);
  });
  afterEach(() => {
    delete (Element.prototype as Partial<Element>).animate;
  });

  it("passes native props and the ref to its root, and reads its label while loading", () => {
    const ref = createRef<HTMLDivElement>();
    const onKeyDown = vi.fn();
    still(
      <ContentResolve ref={ref} loading id="forecast" data-section="sky" style={{ maxWidth: 320 }} onKeyDown={onKeyDown} label="Writing tonight's summary">
        <p>Clear until 2 am, then high cloud from the west.</p>
      </ContentResolve>,
    );
    const root = document.getElementById("forecast")!;
    expect(ref.current).toBe(root);
    expect(root.dataset.section).toBe("sky");
    expect(root.style.maxWidth).toBe("320px");
    expect(root.getAttribute("aria-busy")).toBe("true");
    act(() => void root.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: "a" })));
    expect(onKeyDown).toHaveBeenCalled();
    expect(screen.getByRole("status").textContent).toBe("Writing tonight's summary…");
  });
});

describe("Icon morph", () => {
  it("hands its svg to the caller's ref", () => {
    const ref = createRef<SVGSVGElement>();
    const { container } = still(<IconMorph ref={ref} name="play" state />);
    expect(ref.current).toBe(container.querySelector("svg"));
  });
});
