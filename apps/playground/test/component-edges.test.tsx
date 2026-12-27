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
} from "@kilnui/react/porcelain";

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
        <CodeBlock code="pnpm add @kilnui/react" language="bash" labels={{ language: "Langage" }} />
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

/* Every word a data display component writes itself can be replaced through `labels`. ------------------------------ */

describe("data display words", () => {
  const still = (node: ReactElement) => render(<MotionConfig reducedMotion="always">{node}</MotionConfig>);
  const said = (text: string | RegExp) => expect(screen.getAllByText(text).length).toBeGreaterThan(0);

  it("AudioPlayer names itself and its length from labels", () => {
    still(<AudioPlayer duration={65} title={<b>Visite</b>} onTranscript={() => {}} labels={{ player: "Lecteur audio", length: "Durée {time}" }} />);
    expect(screen.getByRole("group", { name: "Lecteur audio" })).toBeTruthy();
    said("Durée 1:05");
  });

  it("Bracket says every match, page and chip in its labels and locale", () => {
    const side = (name: string | null, score?: number, penalties?: number) => ({ team: name ? { name } : null, score, penalties });
    const round = (name: string, n: number, played = false) => ({
      name,
      matches: Array.from({ length: n }, (_, k) => ({ id: `${name}-${k}`, home: side(`Équipe ${k}`, played ? 1 : undefined, played ? 4 : undefined), away: side(k === 0 ? null : `Rival ${k}`, played ? 1 : undefined, played ? 3 : undefined), winner: played ? ("home" as const) : undefined })),
    });
    const labels = {
      tbd: "À déf.",
      toBeDecided: "À définir",
      fullTimePenalties: "TAB",
      scoreWithPenalties: "{team} {score} ({penalties} t.a.b.)",
      match: ({ round, home, away, winner }: { round: string; home: string; away: string; winner?: string }) => `${round} : ${home} contre ${away}${winner ? `, ${winner} qualifié` : ""}`,
      previousRound: "Tour précédent",
      nextRound: "Tour suivant",
      showing: "Affiche {rounds}",
      bracket: "Tableau",
      noMatches: "Aucun match",
      wonBy: "{name}, gagné par {team}",
      matches: "{name} : matchs",
    };
    const { unmount } = still(<Bracket rounds={[round("Huitièmes", 8, true), round("Quarts", 4), round("Demies", 2), round("Finale", 1)]} labels={labels} locale="fr-FR" />);
    expect(screen.getByRole("group", { name: "Tableau" })).toBeTruthy();
    said("Huitièmes : Équipe 0 1 (4 t.a.b.) contre À définir 1 (3 t.a.b.), Équipe 0 qualifié");
    said("TAB");
    said("À déf.");
    fireEvent.click(screen.getByRole("button", { name: "Tour suivant" }));
    said("Affiche Quarts, Demies et Finale");
    expect(screen.getByRole("button", { name: "Tour précédent" })).toBeTruthy();
    unmount();

    still(<Bracket layout="radial" rounds={[{ name: "Finale", matches: [{ id: "f", home: side("Roma", 2), away: side("Lazio", 1), winner: "home" }] }]} labels={labels} />);
    expect(screen.getByRole("img", { name: "Tableau, gagné par Roma" })).toBeTruthy();
    expect(screen.getByRole("group", { name: "Tableau : matchs" })).toBeTruthy();
    render(<Bracket rounds={[]} labels={labels} />);
    said("Aucun match");
  });

  it("CardFolder names the card, its expiry and its code from labels", () => {
    still(
      <CardFolder
        title="Carte"
        cardNumber="4242 4242 4242 4242"
        expiry="09/29"
        cvv="123"
        card={<span>Carte</span>}
        labels={{ card: "{title}, se termine par {last}, expire {expiry}", expiry: "Expire", cvv: "Cryptogramme", cvvHidden: "Cryptogramme masqué", cvvValue: "Cryptogramme {cvv}" }}
      />,
    );
    expect(screen.getByRole("button", { name: "Carte, se termine par 4242, expire 09/29" })).toBeTruthy();
    said("Expire");
    said("Cryptogramme");
    said("Cryptogramme masqué");
  });

  it("Carousel and its slides are called what labels say", () => {
    const { container } = still(<Carousel label="Serres" labels={{ carousel: "carrousel", slideRole: "diapositive" }}>{[<div key="a">A</div>, <div key="b">B</div>]}</Carousel>);
    expect(container.querySelector("[aria-roledescription='carrousel']")).toBeTruthy();
    expect(container.querySelectorAll("[aria-roledescription='diapositive']").length).toBe(2);
  });

  it("CodeBlock names its code, FilterToolbar its sort button, Leaderboard its periods, QrCode its image", () => {
    still(
      <>
        <CodeBlock code="pnpm add @kilnui/react" language="bash" title="Installer" labels={{ code: "Code {name}" }} />
        <FilterToolbar sortOptions={[{ key: "name", label: "Nom" }]} labels={{ sort: "Trier" }} />
        <Leaderboard labels={{ period: "Période" }} periods={[{ id: "w", label: "Semaine", rows: [] }, { id: "m", label: "Mois", rows: [] }]} />
        <QrCode value="https://example.com" labels={{ qrCode: "Code QR vers {value}" }} />
      </>,
    );
    expect(screen.getByLabelText("Code Installer")).toBeTruthy();
    expect(screen.getByRole("button", { name: /^Trier/ })).toBeTruthy();
    expect(screen.getByRole("radiogroup", { name: "Période" })).toBeTruthy();
    expect(screen.getByRole("img", { name: "Code QR vers https://example.com" })).toBeTruthy();
  });

  it("Kbd and KbdCombo name symbol keys from labels", () => {
    still(
      <>
        <Kbd labels={{ command: "Commande" }}>⌘</Kbd>
        <KbdCombo keys={["⇧", "K"]} labels={{ shift: "Maj" }} />
      </>,
    );
    expect(screen.getByTitle("Commande")).toBeTruthy();
    said("Commande");
    expect(screen.getByTitle("Maj")).toBeTruthy();
  });

  it("Masonry's empty, error and loading words come from labels", () => {
    const labels = { emptyTitle: "Rien ici", emptyDescription: "Les cartes arrivent.", loadFailed: "Échec du chargement", retry: "Réessayer", loadingMore: "Chargement" };
    const draw = (props: { items: string[]; loading?: boolean; error?: string }) => (
      <MotionConfig reducedMotion="always">
        <Masonry {...props} getItemKey={(item) => item} renderItem={(item) => <div>{item}</div>} onRetry={() => {}} labels={labels} />
      </MotionConfig>
    );
    const { rerender } = render(draw({ items: [] }));
    said("Rien ici");
    said("Les cartes arrivent.");
    rerender(draw({ items: ["a"], loading: true }));
    said("Chargement");
    rerender(draw({ items: ["a"], error: "Délai dépassé" }));
    expect(screen.getAllByText("Échec du chargement").length).toBe(2);
    expect(screen.getByRole("button", { name: "Réessayer" })).toBeTruthy();
  });

  it("ProjectFolder counts and closes in its labels", () => {
    still(
      <ProjectFolder
        title="Catalogue"
        itemLabel="fichier"
        previews={[{ id: "a", content: <span>A</span> }]}
        count={3}
        defaultExpanded
        labels={{ count: "{noun} : {count}", close: "Fermer {title}" }}
      />,
    );
    said("fichiers : 3");
    expect(screen.getByRole("button", { name: "Fermer Catalogue" })).toBeTruthy();
  });

  it("SeatMap writes its seats, legend, passengers and announcements from labels", () => {
    const labels = {
      standard: "Standard",
      window: "Hublot",
      included: "Inclus",
      seat: ({ seat, position, price, status }: { seat: string; position: string; price: string; status: string }) => `Siège ${seat}, ${position}, ${price}, ${status}`,
      statusAvailable: "libre",
      statusTaken: "occupé",
      statusSelected: "pris pour {name}",
      seatTypes: "Types de siège",
      selected: "Choisi",
      taken: "Occupé",
      passengers: "Passagers",
      passengerSeat: ({ position, type }: { position: string; type: string }) => `${type}, ${position}`,
      noSeat: "Pas encore de siège",
      removeSeat: "Retirer le siège de {name}",
      total: "Total TTC",
      pickFor: "Choisissez un siège pour {name}",
      seatSelected: "Siège {seat} pour {name}",
      seatTaken: "Le siège {seat} est occupé",
    };
    still(<SeatMap layout={{ columns: ["A", "", "B"], sections: [{ from: 1, to: 1 }] }} taken={["1B"]} passengers={[{ id: "p1", name: "Odile Marchetti" }]} labels={labels} />);
    expect(screen.getByRole("list", { name: "Types de siège" })).toBeTruthy();
    said("Choisi");
    said("Choisissez un siège pour Odile");
    said("Pas encore de siège");
    said("Total TTC");
    fireEvent.click(screen.getByRole("button", { name: "Siège 1B, Hublot, Inclus, occupé" }));
    said("Le siège 1B est occupé");
    fireEvent.click(screen.getByRole("button", { name: "Siège 1A, Hublot, Inclus, libre" }));
    said("Siège 1A pour Odile Marchetti");
    said("Standard, Hublot");
    expect(screen.getByRole("button", { name: "Retirer le siège de Odile Marchetti" })).toBeTruthy();
    expect(screen.getByRole("list", { name: "Passagers" })).toBeTruthy();
  });

  it("SwipeDeck says its decisions, undo and empty state in its labels", async () => {
    const labels = {
      left: "Passer",
      right: "Garder",
      undo: "Annuler",
      deck: "pile de cartes",
      card: "{card}, {index} sur {count}",
      hint: ({ left, right }: { left: string; right: string }) => `Glissez pour ${left} ou ${right}.`,
      decided: "{card} : {action}.",
      remaining: (n: number) => `Encore ${n}.`,
      noneLeft: "Tout est vu.",
      allReviewed: "Toutes les cartes vues",
      startOver: "Recommencer",
      dealtBack: "Cartes redistribuées.",
    };
    const { container } = still(<SwipeDeck items={[{ id: "a", label: "Bourrache" }, { id: "b", label: "Sauge" }]} renderCard={(item) => <div>{item.label}</div>} labels={labels} />);
    const deck = container.querySelector<HTMLElement>("[aria-roledescription='pile de cartes']")!;
    expect(deck).toBeTruthy();
    said("Glissez pour Passer ou Garder.");
    expect(screen.getByLabelText("Bourrache, 1 sur 2")).toBeTruthy();
    fireEvent.keyDown(deck, { key: "ArrowRight" });
    said("Bourrache : Garder. Encore 1.");
    fireEvent.keyDown(deck, { key: "ArrowLeft" });
    said("Sauge : Passer. Tout est vu.");
    expect(await screen.findByText("Toutes les cartes vues")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Annuler" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Recommencer" }));
    said("Cartes redistribuées.");
  });

  it("Timeline folds and announces in its labels", () => {
    const labels = { more: (n: number) => `${n} de plus`, less: "Moins", newEvent: "Nouveau : {title}", newEvents: (n: number) => `${n} nouveaux` };
    const events = [{ id: "a", title: "Semé" }, { id: "b", title: "Repiqué" }];
    const { rerender } = still(<Timeline events={events} visible={1} labels={labels} />);
    fireEvent.click(screen.getByRole("button", { name: "1 de plus" }));
    expect(screen.getByRole("button", { name: "Moins" })).toBeTruthy();
    rerender(
      <MotionConfig reducedMotion="always">
        <Timeline events={[{ id: "c", title: "Récolté" }, ...events]} visible={1} labels={labels} />
      </MotionConfig>,
    );
    said("Nouveau : Récolté");
  });

  it("UsageMeter's spoken total and legend come from labels", () => {
    still(<UsageMeter label="Serre" segments={[{ id: "trays", label: "Plateaux", value: 30 }]} limit={100} labels={{ usedOf: "{amount} sur {limit} utilisés", byCategory: "{name} par catégorie" }} />);
    said("30.0 sur 100 utilisés");
    expect(screen.getByRole("group", { name: "Serre par catégorie" })).toBeTruthy();
  });
});
