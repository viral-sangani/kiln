// The media family opened, driven by the keyboard and checked with axe: Carousel, Swipe deck, Card dealer, Image
// compare, Lightbox, Bookshelf, Project folder, Card folder, Masonry and Image generation. Reduced motion throughout,
// so every move lands at once.
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import { useState, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  Bookshelf,
  CardDealer,
  CardFolder,
  Carousel,
  ImageCompare,
  ImageGeneration,
  Lightbox,
  Masonry,
  ProjectFolder,
  SwipeDeck,
  type CardDealerCard,
  type SwipeDeckDecision,
} from "@kilnui/react/porcelain";
import { violations } from "./axe";

const PIXEL = "data:image/gif;base64,R0lGODlhAQABAAAAACw=";
const still = (node: ReactNode) => <MotionConfig reducedMotion="always">{node}</MotionConfig>;
const flush = () => act(async () => {});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Carousel", () => {
  const slides = ["Dawn", "Noon", "Dusk", "Night"].map((name) => <p key={name}>{name}</p>);

  it("moves with arrow keys, Home and End, the tabs and the arrows, controlled", async () => {
    const onIndexChange = vi.fn();
    function Controlled() {
      const [index, setIndex] = useState(0);
      return (
        <Carousel
          label="Times of day"
          index={index}
          onIndexChange={(i) => {
            onIndexChange(i);
            setIndex(i);
          }}
        >
          {slides}
        </Carousel>
      );
    }
    const { container } = render(still(<Controlled />));
    await flush();
    const region = screen.getByRole("region", { name: "Times of day" });
    expect(region.getAttribute("aria-roledescription")).toBe("carousel");
    const tabs = within(screen.getByRole("tablist", { name: "Choose a slide" })).getAllByRole("tab");
    expect(tabs).toHaveLength(4);
    expect(tabs[0]!.getAttribute("aria-selected")).toBe("true");
    expect(screen.getByRole("button", { name: "Previous slide" }).getAttribute("aria-disabled")).toBe("true");

    await act(async () => {
      fireEvent.keyDown(tabs[0]!, { key: "ArrowRight" });
    });
    expect(onIndexChange).toHaveBeenLastCalledWith(1);
    expect(tabs[1]!.getAttribute("aria-selected")).toBe("true");
    expect(document.activeElement).toBe(tabs[1]);

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Next slide" }));
    });
    expect(onIndexChange).toHaveBeenLastCalledWith(2);
    await act(async () => {
      fireEvent.keyDown(region, { key: "End" });
    });
    expect(onIndexChange).toHaveBeenLastCalledWith(3);
    expect(screen.getByRole("button", { name: "Next slide" }).getAttribute("aria-disabled")).toBe("true");
    await act(async () => {
      fireEvent.click(tabs[0]!);
    });
    expect(onIndexChange).toHaveBeenLastCalledWith(0);

    // Only the current slide can take focus or be read.
    const panels = container.querySelectorAll('[aria-roledescription="slide"]');
    expect(panels).toHaveLength(4);
    expect([...panels].map((panel) => panel.hasAttribute("inert"))).toEqual([false, true, true, true]);
    expect(await violations(container)).toEqual([]);
  });

  it("right to left, the left arrow key moves on and the right one goes back", async () => {
    render(
      still(
        <div dir="rtl">
          <Carousel label="Times of day">{slides}</Carousel>
        </div>,
      ),
    );
    await flush();
    const region = screen.getByRole("region", { name: "Times of day" });
    const current = () => screen.getAllByRole("tab").findIndex((tab) => tab.getAttribute("aria-selected") === "true");
    await act(async () => void fireEvent.keyDown(region, { key: "ArrowLeft" }));
    expect(current()).toBe(1);
    await act(async () => void fireEvent.keyDown(region, { key: "ArrowRight" }));
    expect(current()).toBe(0);
  });

  it("starts where defaultIndex says, and a cylinder wraps round", async () => {
    const { container } = render(
      still(
        <Carousel label="Times of day" layout="cylinder" defaultIndex={0}>
          {slides}
        </Carousel>,
      ),
    );
    await flush();
    const region = screen.getByRole("region", { name: "Times of day" });
    await act(async () => {
      fireEvent.keyDown(region, { key: "ArrowLeft" });
    });
    const tabs = screen.getAllByRole("tab");
    expect(tabs[3]!.getAttribute("aria-selected")).toBe("true");
    expect(await violations(container)).toEqual([]);
  });

  it("pauses and restarts its rotation, which reduced motion leaves out", async () => {
    const { rerender } = render(
      <Carousel label="Times of day" interval={3000} autoplay>
        {slides}
      </Carousel>,
    );
    await flush();
    const toggle = screen.getByRole("button", { name: /slide rotation/ });
    const before = toggle.getAttribute("aria-label");
    await act(async () => {
      fireEvent.click(toggle);
    });
    expect(toggle.getAttribute("aria-label")).not.toBe(before);
    rerender(
      still(
        <Carousel label="Times of day" interval={3000} autoplay>
          {slides}
        </Carousel>,
      ),
    );
    await flush();
    expect(screen.queryByRole("button", { name: /slide rotation/ })).toBeNull();
  });
});

describe("Swipe deck", () => {
  const items = [
    { id: "a", label: "Alpha" },
    { id: "b", label: "Bravo" },
  ];
  const renderCard = (item: { label: string }) => <p>{item.label}</p>;

  it("decides with the buttons and the arrow keys, and undoes, controlled", async () => {
    const onValueChange = vi.fn();
    function Controlled() {
      const [value, setValue] = useState<SwipeDeckDecision[]>([]);
      return (
        <SwipeDeck
          label="Proposals"
          items={items}
          renderCard={renderCard}
          value={value}
          onValueChange={(next) => {
            onValueChange(next);
            setValue(next);
          }}
        />
      );
    }
    const { container } = render(still(<Controlled />));
    await flush();
    const deck = screen.getByRole("group", { name: "Proposals" });
    expect(deck.getAttribute("aria-roledescription")).toBe("card deck");
    expect(screen.getByRole("group", { name: "Alpha, 1 of 2" })).toBeTruthy();

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Keep" }));
    });
    expect(onValueChange).toHaveBeenLastCalledWith([{ id: "a", direction: "right" }]);
    expect(screen.getByRole("status").textContent).toMatch(/Alpha/);

    await act(async () => {
      fireEvent.keyDown(deck, { key: "ArrowLeft" });
    });
    expect(onValueChange).toHaveBeenLastCalledWith([
      { id: "a", direction: "right" },
      { id: "b", direction: "left" },
    ]);
    expect(screen.getByRole("button", { name: "Keep" }).getAttribute("aria-disabled")).toBe("true");
    expect(await violations(container)).toEqual([]);

    await act(async () => {
      fireEvent.keyDown(deck, { key: "Backspace" });
    });
    expect(onValueChange).toHaveBeenLastCalledWith([{ id: "a", direction: "right" }]);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    });
    expect(onValueChange).toHaveBeenLastCalledWith([]);
  });

  it("offers to start over once every card is decided, uncontrolled", async () => {
    const onReset = vi.fn();
    const { container } = render(still(<SwipeDeck label="Proposals" items={items} renderCard={renderCard} defaultValue={[{ id: "a", direction: "left" }]} onReset={onReset} />));
    await flush();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Pass" }));
    });
    // The last card fades out before the deck offers to start over.
    await act(() => new Promise((resolve) => setTimeout(resolve, 400)));
    const again = screen.getByRole("button", { name: "Start over" });
    expect(await violations(container)).toEqual([]);
    await act(async () => {
      fireEvent.click(again);
    });
    expect(onReset).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("group", { name: "Alpha, 1 of 2" })).toBeTruthy();
  });
});

describe("Card dealer", () => {
  interface Word extends CardDealerCard {
    word: string;
  }
  const cards: Word[] = [
    { id: "a", zone: "hand", label: "Lucid: clear", word: "Lucid" },
    { id: "b", zone: "hand", label: "Terse: brief", word: "Terse" },
    { id: "c", zone: "deck", label: "Wary: careful", word: "Wary" },
    { id: "d", zone: "pile", label: "Candid: open", word: "Candid" },
  ];

  it("makes the hand buttons and announces a move", async () => {
    const onCardSelect = vi.fn();
    const { container, rerender } = render(still(<CardDealer label="Study cards" cards={cards} onCardSelect={onCardSelect} renderFace={(card) => <span>{card.word}</span>} />));
    await flush();
    const table = screen.getByRole("region", { name: "Study cards" });
    const hand = within(table).getAllByRole("button");
    expect(hand.map((button) => button.getAttribute("aria-label"))).toEqual(["Lucid: clear", "Terse: brief"]);
    await act(async () => {
      fireEvent.click(hand[1]!);
    });
    expect(onCardSelect).toHaveBeenCalledWith("b");
    expect(await violations(container)).toEqual([]);

    rerender(still(<CardDealer label="Study cards" cards={cards.map((c) => (c.id === "b" ? { ...c, zone: "pile" } : c))} onCardSelect={onCardSelect} renderFace={(card) => <span>{card.word}</span>} />));
    await flush();
    expect(within(table).getAllByRole("button")).toHaveLength(1);
    expect(table.querySelector("[aria-live]")!.textContent).toMatch(/2 on the pile/);
  });

  it("has no buttons without onCardSelect", async () => {
    render(still(<CardDealer label="Study cards" cards={cards} renderFace={(card) => <span>{card.word}</span>} />));
    await flush();
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });
});

describe("Image compare", () => {
  const before = <img src={PIXEL} alt="Before the edit" />;
  const after = <img src={PIXEL} alt="After the edit" />;

  it("is a slider: the arrows, Shift, Home and End, controlled", async () => {
    const onValueChange = vi.fn();
    function Controlled() {
      const [value, setValue] = useState(50);
      return (
        <ImageCompare
          label="Edit"
          before={before}
          after={after}
          value={value}
          onValueChange={(next) => {
            onValueChange(next);
            setValue(next);
          }}
        />
      );
    }
    const { container } = render(still(<Controlled />));
    await flush();
    const slider = screen.getByRole("slider", { name: "Edit" });
    expect(slider.getAttribute("aria-valuenow")).toBe("50");
    expect(slider.getAttribute("aria-valuetext")).toBe("50% before");
    await act(async () => {
      fireEvent.keyDown(slider, { key: "ArrowRight" });
    });
    expect(onValueChange).toHaveBeenLastCalledWith(51);
    await act(async () => {
      fireEvent.keyDown(slider, { key: "ArrowLeft", shiftKey: true });
    });
    expect(onValueChange).toHaveBeenLastCalledWith(41);
    await act(async () => {
      fireEvent.keyDown(slider, { key: "End" });
    });
    expect(slider.getAttribute("aria-valuenow")).toBe("100");
    await act(async () => {
      fireEvent.keyDown(slider, { key: "Home" });
    });
    expect(slider.getAttribute("aria-valuenow")).toBe("0");
    expect(await violations(container)).toEqual([]);
  });

  it("stacked, Up raises the value", async () => {
    render(still(<ImageCompare label="Edit" orientation="vertical" before={before} after={after} defaultValue={50} />));
    await flush();
    const slider = screen.getByRole("slider", { name: "Edit" });
    expect(slider.getAttribute("aria-orientation")).toBe("vertical");
    await act(async () => {
      fireEvent.keyDown(slider, { key: "ArrowUp" });
    });
    expect(slider.getAttribute("aria-valuenow")).toBe("51");
  });
});

describe("Lightbox", () => {
  const images = ["Harbour", "Ridge", "Marsh"].map((name, i) => ({ id: `p${i + 1}`, src: PIXEL, alt: name, width: 1200, height: 800 }));

  it("opens a viewer that pages with the arrows, zooms, and gives focus back on Escape", async () => {
    const onValueChange = vi.fn();
    const { container } = render(still(<Lightbox label="Trip photos" images={images} onValueChange={onValueChange} />));
    await flush();
    const first = screen.getByRole("button", { name: "Open Harbour" });
    expect(first.getAttribute("aria-haspopup")).toBe("dialog");
    await act(async () => {
      fireEvent.click(first);
    });
    await flush();
    expect(onValueChange).toHaveBeenLastCalledWith("p1");
    const dialog = screen.getByRole("dialog", { name: "Trip photos" });
    expect(within(dialog).getByText("Image 1 of 3:", { exact: false })).toBeTruthy();
    expect(within(dialog).getByRole("button", { name: "Previous image" }).getAttribute("aria-disabled")).toBe("true");
    expect(await violations(container.ownerDocument.body)).toEqual([]);

    await act(async () => {
      fireEvent.keyDown(dialog, { key: "ArrowRight" });
    });
    expect(onValueChange).toHaveBeenLastCalledWith("p2");
    expect(within(dialog).getByText("Image 2 of 3:", { exact: false })).toBeTruthy();

    const zoom = within(dialog).getByRole("button", { name: "Zoom in" });
    await act(async () => {
      fireEvent.click(zoom);
    });
    expect(within(dialog).getByRole("button", { name: "Zoom out" }).getAttribute("aria-pressed")).toBe("true");
    // The first Escape zooms out; the second closes.
    await act(async () => {
      fireEvent.keyDown(dialog, { key: "Escape" });
    });
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(within(dialog).getByRole("button", { name: "Zoom in" })).toBeTruthy();
    await act(async () => {
      fireEvent.keyDown(window, { key: "Escape" });
    });
    await flush();
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Open Ridge" }));
  });

  it("opens where defaultValue says", async () => {
    render(still(<Lightbox label="Trip photos" images={images} defaultValue="p3" />));
    await flush();
    const dialog = screen.getByRole("dialog", { name: "Trip photos" });
    expect(within(dialog).getByRole("button", { name: "Next image" }).getAttribute("aria-disabled")).toBe("true");
  });
});

describe("Bookshelf", () => {
  const books = [
    { id: "a", title: "Salt and Cedar", author: "Tomas Rydell" },
    { id: "b", title: "Small Machines" },
    { id: "c", title: "Winter Orchard", tone: "night" as const },
  ];

  it("pulls a book out, browses with the arrows and puts it back with Escape, controlled", async () => {
    const onValueChange = vi.fn();
    function Controlled() {
      const [value, setValue] = useState<string | null>(null);
      return (
        <Bookshelf
          label="Reading list"
          books={books}
          value={value}
          onValueChange={(next) => {
            onValueChange(next);
            setValue(next);
          }}
        />
      );
    }
    const { container } = render(still(<Controlled />));
    await flush();
    const shelf = screen.getByRole("list", { name: "Reading list" });
    const buttons = within(shelf).getAllByRole("button");
    expect(buttons.map((b) => b.getAttribute("aria-label"))).toEqual(["Salt and Cedar by Tomas Rydell", "Small Machines", "Winter Orchard"]);
    await act(async () => {
      fireEvent.click(buttons[0]!);
    });
    expect(onValueChange).toHaveBeenLastCalledWith("a");
    expect(buttons[0]!.getAttribute("aria-pressed")).toBe("true");
    expect(await violations(container)).toEqual([]);

    buttons[0]!.focus();
    await act(async () => {
      fireEvent.keyDown(buttons[0]!, { key: "ArrowRight" });
    });
    expect(document.activeElement).toBe(buttons[1]);
    expect(onValueChange).toHaveBeenLastCalledWith("b");
    await act(async () => {
      fireEvent.keyDown(buttons[1]!, { key: "Escape" });
    });
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    expect(buttons.every((b) => b.getAttribute("aria-pressed") === "false")).toBe(true);
  });

  it("moves focus without opening when nothing is out, uncontrolled", async () => {
    const onValueChange = vi.fn();
    render(still(<Bookshelf books={books} onValueChange={onValueChange} />));
    await flush();
    const buttons = screen.getAllByRole("button");
    buttons[0]!.focus();
    await act(async () => {
      fireEvent.keyDown(buttons[0]!, { key: "End" });
    });
    expect(document.activeElement).toBe(buttons[2]);
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe("Project folder", () => {
  const previews = ["One", "Two", "Three"].map((name) => ({ id: name, content: <img src={PIXEL} alt={`Poster ${name}`} /> }));

  it("tips its lid on focus, opens its overlay, and closes on Escape with focus back", async () => {
    const onOpenChange = vi.fn();
    const onExpandedChange = vi.fn();
    const { container } = render(still(<ProjectFolder title="Brand refresh" description="Edited today" previews={previews} count={12} onOpenChange={onOpenChange} onExpandedChange={onExpandedChange} />));
    await flush();
    const folder = screen.getByRole("button", { name: /Brand refresh/ });
    expect(folder.getAttribute("aria-haspopup")).toBe("dialog");
    expect(folder.textContent).toMatch(/12 files/);
    await act(async () => {
      folder.focus();
    });
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    expect(folder.hasAttribute("data-open")).toBe(true);

    await act(async () => {
      fireEvent.click(folder);
    });
    await flush();
    expect(onExpandedChange).toHaveBeenLastCalledWith(true);
    const dialog = screen.getByRole("dialog", { name: "Brand refresh" });
    expect(dialog.getAttribute("aria-describedby")).toBeTruthy();
    expect(document.getElementById(dialog.getAttribute("aria-describedby")!)!.textContent).toBe("12 files");
    expect(within(dialog).getAllByRole("img")).toHaveLength(3);
    expect(document.activeElement).toBe(within(dialog).getByRole("button", { name: "Close Brand refresh" }));
    expect(await violations(container.ownerDocument.body)).toEqual([]);

    await act(async () => {
      fireEvent.keyDown(window, { key: "Escape" });
    });
    await flush();
    expect(onExpandedChange).toHaveBeenLastCalledWith(false);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(folder);
  });

  it("stays shut when controlled, and with no previews", async () => {
    const onExpandedChange = vi.fn();
    const { rerender } = render(still(<ProjectFolder title="Archive" previews={previews} expanded={false} onExpandedChange={onExpandedChange} />));
    await flush();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Archive/ }));
    });
    expect(onExpandedChange).toHaveBeenLastCalledWith(true);
    expect(screen.queryByRole("dialog")).toBeNull();
    rerender(still(<ProjectFolder title="Archive" previews={[]} onExpandedChange={onExpandedChange} />));
    onExpandedChange.mockClear();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Archive/ }));
    });
    expect(onExpandedChange).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("Card folder", () => {
  const props = { title: "Travel card", cardNumber: "4242 4242 4242 4242", expiry: "08/29", cvv: "123", card: <div /> };

  it("lifts the card and reveals its details, uncontrolled", async () => {
    const { container } = render(still(<CardFolder {...props} />));
    await flush();
    const card = screen.getByRole("button", { name: "Travel card, ending in 4242, expires 08/29" });
    const eye = screen.getByRole("button", { name: "Show card details" });
    expect(screen.getByText("Card number ending in 4242")).toBeTruthy();
    expect(screen.getByText("CVV hidden")).toBeTruthy();
    await act(async () => {
      fireEvent.click(eye);
    });
    expect(eye.getAttribute("aria-pressed")).toBe("true");
    expect(eye.getAttribute("aria-label")).toBe("Hide card details");
    expect(screen.getByText("Card number 4242 4242 4242 4242")).toBeTruthy();
    expect(screen.getByText("CVV 123")).toBeTruthy();
    expect(await violations(container)).toEqual([]);

    await act(async () => {
      fireEvent.click(card);
    });
    expect(card.getAttribute("aria-expanded")).toBe("true");
    // Lifted out, the sleeve with the eye button is out of reach.
    expect(eye.closest("[inert]")).toBeTruthy();
    expect(await violations(container)).toEqual([]);
  });

  it("follows its controlled pairs", async () => {
    const onDetailsVisibleChange = vi.fn();
    const onOpenChange = vi.fn();
    render(still(<CardFolder {...props} open={false} onOpenChange={onOpenChange} detailsVisible={false} onDetailsVisibleChange={onDetailsVisibleChange} />));
    await flush();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Show card details" }));
      fireEvent.click(screen.getByRole("button", { name: /Travel card/ }));
    });
    expect(onDetailsVisibleChange).toHaveBeenCalledWith(true);
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(screen.getByRole("button", { name: "Show card details" }).getAttribute("aria-pressed")).toBe("false");
    expect(screen.getByRole("button", { name: /Travel card/ }).getAttribute("aria-expanded")).toBe("false");
  });
});

describe("Masonry", () => {
  interface Note {
    id: string;
    title: string;
  }
  const items: Note[] = Array.from({ length: 5 }, (_, i) => ({ id: `n${i}`, title: `Note ${i + 1}` }));
  const base = {
    label: "Board",
    items,
    getItemKey: (item: Note) => item.id,
    getItemLabel: (item: Note) => item.title,
    renderItem: (item: Note) => <h3>{item.title}</h3>,
  };

  it("is a feed: articles with their place, Page Down and Page Up", async () => {
    const { container } = render(still(<Masonry {...base} hasMore />));
    await flush();
    const feed = screen.getByRole("feed", { name: "Board" });
    const articles = within(feed).getAllByRole("article");
    expect(articles).toHaveLength(5);
    expect(articles[2]!.getAttribute("aria-posinset")).toBe("3");
    expect(articles[2]!.getAttribute("aria-setsize")).toBe("-1");
    expect(articles[2]!.getAttribute("aria-label")).toBe("Note 3");
    articles[0]!.focus();
    fireEvent.keyDown(articles[0]!, { key: "PageDown" });
    expect(document.activeElement).toBe(articles[1]);
    fireEvent.keyDown(articles[1]!, { key: "PageUp" });
    expect(document.activeElement).toBe(articles[0]);
    expect(await violations(container)).toEqual([]);
  });

  it("shows placeholders while loading, a note with Try again on failure, and the end", async () => {
    const onRetry = vi.fn();
    const { container, rerender } = render(still(<Masonry {...base} hasMore loading />));
    await flush();
    expect(screen.getByRole("feed").getAttribute("aria-busy")).toBe("true");
    expect(container.querySelectorAll("[data-masonry-tail]").length).toBeGreaterThan(0);
    expect(screen.getByText("Loading more")).toBeTruthy();
    expect(await violations(container)).toEqual([]);

    rerender(still(<Masonry {...base} hasMore error="The server timed out." onRetry={onRetry} />));
    await flush();
    expect(container.querySelectorAll("[data-masonry-tail]")).toHaveLength(0);
    expect(screen.getByText("The server timed out.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(await violations(container)).toEqual([]);

    rerender(still(<Masonry {...base} end="That's everything." />));
    await flush();
    expect(screen.getByText("That's everything.")).toBeTruthy();
    expect(screen.getAllByRole("article")[0]!.getAttribute("aria-setsize")).toBe("5");
  });

  it("asks for more once while a page is pending, and shows the empty state", async () => {
    // jsdom lays nothing out; put the end of the feed on screen.
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({ top: 100, bottom: 600, left: 0, right: 400, width: 400, height: 500, x: 0, y: 100, toJSON: () => ({}) });
    let finish = () => {};
    const onLoadMore = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    const { rerender, container } = render(still(<Masonry {...base} hasMore onLoadMore={onLoadMore} />));
    await flush();
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    rerender(still(<Masonry {...base} hasMore onLoadMore={onLoadMore} className="h-96" />));
    await flush();
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    await act(async () => finish());

    rerender(still(<Masonry {...base} items={[] as Note[]} onLoadMore={onLoadMore} />));
    await flush();
    expect(screen.queryByRole("feed")).toBeNull();
    expect(screen.getByText("Nothing here yet")).toBeTruthy();
    expect(await violations(container)).toEqual([]);
  });
});

describe("Image generation", () => {
  it("names the picture by its status and prompt, and offers Try again on failure", async () => {
    const onRetry = vi.fn();
    const { container, rerender } = render(still(<ImageGeneration status="generating" prompt="A lighthouse at dawn" onRetry={onRetry} />));
    await flush();
    expect(screen.getByRole("img", { name: "Generating image: A lighthouse at dawn" })).toBeTruthy();
    expect(container.querySelector("[aria-busy]")).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
    expect(await violations(container)).toEqual([]);

    rerender(
      still(
        <ImageGeneration status="complete" prompt="A lighthouse at dawn" onRetry={onRetry}>
          <img src={PIXEL} alt="" />
        </ImageGeneration>,
      ),
    );
    await flush();
    expect(screen.getByRole("img", { name: "Image ready: A lighthouse at dawn" })).toBeTruthy();
    expect(container.querySelector("[aria-busy]")).toBeNull();

    rerender(still(<ImageGeneration status="error" prompt="A lighthouse at dawn" onRetry={onRetry} statusText="Out of credits" />));
    await flush();
    expect(screen.getByRole("img", { name: "Out of credits: A lighthouse at dawn" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(await violations(container)).toEqual([]);
  });
});

describe("Media's own words come from labels", () => {
  it("Image generation: the status line, the prompt's quotes, the picture's name and Try again", () => {
    const labels = { generating: "Bild entsteht", error: "Fehlgeschlagen", retry: "Erneut versuchen", prompt: "„{prompt}“", name: "{status} – {prompt}" };
    const { rerender } = render(still(<ImageGeneration status="generating" prompt="Ein Leuchtturm" labels={labels} />));
    expect(screen.getByRole("img", { name: "Bild entsteht – Ein Leuchtturm" })).toBeTruthy();
    expect(screen.getByText("„Ein Leuchtturm“")).toBeTruthy();
    rerender(still(<ImageGeneration status="error" prompt="Ein Leuchtturm" onRetry={() => {}} labels={labels} />));
    expect(screen.getAllByText("Fehlgeschlagen").length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: "Erneut versuchen" })).toBeTruthy();
  });

  it("Lightbox: what shows when an image fails to load", async () => {
    const images = [{ id: "p1", src: PIXEL, alt: "Hafen", width: 1200, height: 800 }];
    render(still(<Lightbox label="Fotos" images={images} defaultValue="p1" labels={{ failed: "Dieses Bild ließ sich nicht laden." }} />));
    await flush();
    const dialog = screen.getByRole("dialog", { name: "Fotos" });
    await act(async () => {
      for (const img of dialog.querySelectorAll("img")) fireEvent.error(img);
    });
    expect(within(dialog).getByRole("status").textContent?.trim()).toBe("Dieses Bild ließ sich nicht laden.");
  });
});
