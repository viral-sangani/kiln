// Edge cases found while the components were being built on: each one failed before its fix.
import { act, fireEvent, render, screen } from "@testing-library/react";
import { Plus } from "lucide-react";
import { MotionConfig } from "motion/react";
import { createRef, type CSSProperties, type KeyboardEvent, type ReactElement, type RefObject } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  AspectRatio,
  AspectRatioImage,
  AudioPlayer,
  Avatar,
  AvatarGroup,
  Bookshelf,
  Bracket,
  BrandMark,
  Button,
  Card,
  CardFolder,
  Carousel,
  CodeBlock,
  CommentThread,
  DataGrid,
  DataTable,
  ExpandableCard,
  ExpandableText,
  FilterToolbar,
  ImageCompare,
  JsonViewer,
  Kbd,
  KbdCombo,
  Leaderboard,
  Masonry,
  ProjectFolder,
  QrCode,
  RollingNumber,
  ScrollArea,
  SeatMap,
  SortableList,
  StatCard,
  SwipeActions,
  SwipeActionsRow,
  SwipeDeck,
  Textarea,
  Timeline,
  TimelineScrubber,
  Tooltip,
  TreeTable,
  UsageMeter,
  type AudioPlayerActions,
  type SortableListActions,
} from "@kiln/ui/porcelain";

describe("component edge cases", () => {
  it("an icon Button with a screen-reader-only label has no label box to take a gap", () => {
    render(
      <Button leadingIcon={<Plus />}>
        <span className="sr-only">Add a row</span>
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Add a row" });
    expect(button.querySelector(":scope > span.sr-only")).toBeTruthy();
  });

  it("an auto-growing Textarea that is not laid out keeps its rows", () => {
    // jsdom, like a closed dialog, gives a scrollHeight of 0.
    render(<Textarea aria-label="Note" minRows={3} defaultValue="Call back on Friday" />);
    expect(screen.getByRole<HTMLTextAreaElement>("textbox").style.height).toBe("auto");
  });

  it("a Tooltip's wrapper takes the position its className gives it", () => {
    render(
      <Tooltip content="Copy link" className="absolute right-2 top-2">
        <button type="button">Copy</button>
      </Tooltip>,
    );
    const wrapper = screen.getByRole("button", { name: "Copy" }).parentElement!;
    expect(wrapper.className).toContain("absolute");
    expect(wrapper.className.split(" ")).not.toContain("relative");
  });
});

/* Every data display component's root takes a ref and the native props, and keeps its own ref working. ---------- */

const TINY_PNG = "data:image/gif;base64,R0lGODlhAQABAAAAACw=";
const person = { id: "odile", name: "Odile Marchetti" };
const ROOTS: [string, (root: RootProps) => ReactElement][] = [
  ["AspectRatio", (p) => <AspectRatio ratio={4 / 3} {...p}>Seed tray</AspectRatio>],
  ["AspectRatioImage", (p) => <AspectRatioImage alt="Seed tray" src={TINY_PNG} width={40} height={30} {...p} />],
  ["AudioPlayer", (p) => <AudioPlayer src="/greenhouse-tour.mp3" title="Greenhouse tour" {...p} />],
  ["Avatar", (p) => <Avatar name="Odile Marchetti" {...p} />],
  ["AvatarGroup", (p) => <AvatarGroup people={[person, { name: "Kwame Asante" }]} {...p} />],
  ["Bookshelf", (p) => <Bookshelf books={[{ id: "b1", title: "The Seed Garden" }, { id: "b2", title: "Wild Fermentation" }]} {...p} />],
  ["Bracket", (p) => <Bracket rounds={[{ name: "Final", matches: [{ id: "m1", home: { team: { name: "Roma" } }, away: { team: { name: "San Marzano" } } }] }]} {...p} />],
  ["BrandMark", (p) => <BrandMark name="Fernway" {...p} />],
  ["Card", (p) => <Card {...p}>Tomato starts</Card>],
  ["CardFolder", (p) => <CardFolder title="Nursery card" cardNumber="4242 4242 4242 4242" expiry="09/29" cvv="123" card={<span>Card</span>} {...p} />],
  ["Carousel", (p) => <Carousel label="Glasshouses" {...p}>{[<div key="a">A</div>, <div key="b">B</div>]}</Carousel>],
  ["CodeBlock", (p) => <CodeBlock code={'const sown = "2026-03-14";'} language="ts" {...p} />],
  ["CommentThread", (p) => <CommentThread currentUser={person} {...p} />],
  ["DataGrid", (p) => <DataGrid label="Seed stock" rows={[{ id: "s1", name: "Brandywine" }]} columns={[{ key: "name", header: "Variety" }]} {...p} />],
  ["DataTable", (p) => <DataTable label="Seed stock" rows={[{ id: "s1", name: "Brandywine" }]} columns={[{ key: "name", header: "Variety" }]} {...p} />],
  ["ExpandableCard", (p) => <ExpandableCard title="Frost warning" {...p}>Cover the seedlings tonight.</ExpandableCard>],
  ["ExpandableText", (p) => <ExpandableText {...p}>Sow thinly and keep the compost moist.</ExpandableText>],
  ["FilterToolbar", (p) => <FilterToolbar {...p} />],
  ["ImageCompare", (p) => <ImageCompare before={<span>March</span>} after={<span>June</span>} {...p} />],
  ["JsonViewer", (p) => <JsonViewer data={{ variety: "Brandywine", packets: 12 }} {...p} />],
  ["Kbd", (p) => <Kbd {...p}>K</Kbd>],
  ["KbdCombo", (p) => <KbdCombo keys={["⌘", "K"]} {...p} />],
  ["Leaderboard", (p) => <Leaderboard periods={[{ id: "week", label: "This week", rows: [{ id: "r1", name: "Odile Marchetti", score: 42 }] }]} {...p} />],
  ["Masonry", (p) => <Masonry items={["a", "b"]} getItemKey={(item) => item} renderItem={(item) => <div>{item}</div>} {...p} />],
  ["ProjectFolder", (p) => <ProjectFolder title="Spring catalogue" {...p} />],
  ["QrCode", (p) => <QrCode value="https://example.com/seed-library" {...p} />],
  ["RollingNumber", (p) => <RollingNumber value={1284} {...p} />],
  ["ScrollArea", (p) => <ScrollArea {...p}>Germination notes</ScrollArea>],
  ["SeatMap", (p) => <SeatMap layout={{ columns: ["A", "B"], sections: [] }} passengers={[person]} {...p} />],
  ["SortableList", (p) => <SortableList defaultItems={[{ id: "a", label: "Sow peas" }, { id: "b", label: "Pot on tomatoes" }]} {...p} />],
  ["StatCard", (p) => <StatCard label="Packets lent" value={1284} {...p} />],
  ["SwipeActions", (p) => <SwipeActions aria-label="Orders" {...p}><SwipeActionsRow label="Order 18">Order 18</SwipeActionsRow></SwipeActions>],
  ["SwipeActionsRow", (p) => <SwipeActions aria-label="Orders"><SwipeActionsRow label="Order 18" {...p}>Order 18</SwipeActionsRow></SwipeActions>],
  ["SwipeDeck", (p) => <SwipeDeck items={[{ id: "a", label: "Borage" }]} renderCard={(item) => <div>{item.label}</div>} {...p} />],
  ["Timeline", (p) => <Timeline events={[{ id: "e1", title: "Sown" }]} {...p} />],
  ["TimelineScrubber", (p) => <TimelineScrubber events={[{ id: "e1", date: "2026-03-14", title: "Sown" }]} {...p} />],
  ["TreeTable", (p) => <TreeTable label="Beds" rows={[{ id: "bed-1", data: { name: "Bed 1" } }]} columns={[{ key: "name", header: "Bed" }]} {...p} />],
  ["UsageMeter", (p) => <UsageMeter label="Greenhouse space" segments={[{ id: "trays", label: "Trays", value: 30 }]} limit={100} {...p} />],
];

interface RootProps {
  // Typed as never so one probe fits every root element's ref type.
  ref: RefObject<never>;
  id: string;
  className: string;
  style: CSSProperties;
  "data-probe": string;
  "aria-describedby": string;
  onKeyDown: (event: KeyboardEvent) => void;
}

describe("data display roots", () => {
  it.each(ROOTS)("%s takes a ref, id, className, style, data-* and aria-* on its root, and calls onKeyDown", (_, draw) => {
    const ref = createRef<HTMLElement>();
    const onKeyDown = vi.fn();
    const { container } = render(<MotionConfig reducedMotion="always">{draw({ ref: ref as RefObject<never>, id: "probe", className: "probe", style: { order: 3 }, "data-probe": "yes", "aria-describedby": "probe-help", onKeyDown })}</MotionConfig>);
    const root = container.querySelector<HTMLElement>("[data-probe='yes']");
    expect(root).toBeTruthy();
    expect(ref.current).toBe(root);
    expect(root!.id).toBe("probe");
    expect(root!.classList.contains("probe")).toBe(true);
    expect(root!.style.order).toBe("3");
    // A component may add its own description; the caller's stays in the list.
    expect(root!.getAttribute("aria-describedby")?.split(" ")).toContain("probe-help");
    fireEvent.keyDown(root!, { key: "x" });
    expect(onKeyDown).toHaveBeenCalled();
  });
  const still = (node: ReactElement) => render(<MotionConfig reducedMotion="always">{node}</MotionConfig>);

  it("hands its controls to actionsRef while ref stays on the root", () => {
    const player = createRef<AudioPlayerActions>();
    const playerRoot = createRef<HTMLDivElement>();
    const list = createRef<SortableListActions>();
    const onItemsChange = vi.fn();
    still(
      <>
        <AudioPlayer duration={60} title="Seed swap talk" actionsRef={player} ref={playerRoot} />
        <SortableList aria-label="Sowing order" items={[{ id: "beans", label: "Beans" }, { id: "kale", label: "Kale" }]} onItemsChange={onItemsChange} actionsRef={list} />
      </>,
    );
    expect(playerRoot.current?.tagName).toBe("DIV");
    act(() => player.current!.play());
    expect(screen.getByRole("button", { name: "Pause" })).toBeTruthy();
    act(() => player.current!.pause());
    expect(screen.getByRole("button", { name: "Play" })).toBeTruthy();
    act(() => list.current!.lift("beans"));
    act(() => list.current!.move(1));
    act(() => list.current!.drop());
    expect(onItemsChange).toHaveBeenLastCalledWith([expect.objectContaining({ id: "kale" }), expect.objectContaining({ id: "beans" })]);
  });

  it("takes every word it writes from labels, and formats numbers in its locale", () => {
    still(
      <>
        <Carousel label="Serres" labels={{ previous: "Précédente", next: "Suivante", chooseSlide: "Choisir", slide: "{index} sur {count}" }}>
          {[<div key="a">A</div>, <div key="b">B</div>]}
        </Carousel>
        <AudioPlayer src="/tour.mp3" title="Visite" labels={{ play: "Lire", seek: "Avancer" }} />
        <CodeBlock code="pnpm add @kiln/ui" language="bash" labels={{ language: "Langage" }} />
        <CardFolder title="Carte" cardNumber="4242 4242 4242 4242" expiry="09/29" cvv="123" card={<span>Carte</span>} labels={{ show: "Afficher les détails" }} />
        <SwipeActions aria-label="Commandes">
          <SwipeActionsRow label="Commande 18" trailing={[{ id: "archive", label: "Archiver", icon: <Plus />, onSelect: () => {} }]} labels={{ more: "Plus d’actions pour {label}" }}>
            Commande 18
          </SwipeActionsRow>
        </SwipeActions>
        <FilterToolbar label="Filtres" fields={[{ id: "kind", label: "Type", options: [{ value: "seed", label: "Graines" }] }]} labels={{ filter: "Filtrer", count: "{count} {noun}" }} resultCount={1200} itemLabel={{ one: "plant", other: "plants" }} locale="de-DE" />
        <UsageMeter label="Serre" unit="m²" segments={[{ id: "trays", label: "Plateaux", value: 1234.5 }]} limit={2000} locale="de-DE" labels={{ badgeFree: "{amount} libres" }} />
      </>,
    );
    expect(screen.getByRole("button", { name: "Précédente" })).toBeTruthy();
    expect(screen.getByRole("tab", { name: "2 sur 2" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Lire" })).toBeTruthy();
    expect(screen.getByRole("slider", { name: "Avancer" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Afficher les détails" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Plus d’actions pour Commande 18" })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Filtrer/ })).toBeTruthy();
    expect(screen.getByText("1.200 plants")).toBeTruthy();
    expect(screen.getByText("765,5 m² libres")).toBeTruthy();
  });
});
