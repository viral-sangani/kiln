import {
  Bookshelf,
  Button,
  CardDealer,
  CardFolder,
  Carousel,
  IconButton,
  ImageCompare,
  ImageGeneration,
  Lightbox,
  Masonry,
  ProjectFolder,
  SegmentedControl,
  SwipeDeck,
  type BookshelfBook,
  type CardDealerCard,
  type CarouselLayout,
  type ImageGenerationStatus,
  type LightboxImage,
  type ProjectFolderPreview,
  type SwipeDeckDecision,
} from "@kiln/ui/porcelain";
import { EllipsisVertical, Heart, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Demo } from "../types";

/* Pictures for the media demos, drawn in SVG as data URIs instead of photos: a sky, a sun and three ridges. */

function landscape(sky: number, land: number, width = 1200, height = 800, grey = false) {
  const tone = (l: number, c: number, h: number) => `oklch(${l} ${grey ? 0 : c} ${h})`;
  const ridge = (y: number, rise: number, shift: number) =>
    `M0 ${y} C ${width * (0.2 + shift)} ${y - rise} ${width * (0.4 + shift)} ${y + rise * 0.6} ${width * 0.6} ${y - rise * 0.3} S ${width * 0.9} ${y - rise} ${width} ${y} V ${height} H 0 Z`;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">` +
    `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${tone(0.78, 0.09, sky)}"/><stop offset="1" stop-color="${tone(0.94, 0.05, sky + 40)}"/></linearGradient></defs>` +
    `<rect width="${width}" height="${height}" fill="url(#sky)"/>` +
    `<circle cx="${width * 0.7}" cy="${height * 0.32}" r="${Math.min(width, height) * 0.08}" fill="${tone(0.97, 0.06, 85)}"/>` +
    `<path d="${ridge(height * 0.58, height * 0.12, 0)}" fill="${tone(0.66, 0.08, land)}"/>` +
    `<path d="${ridge(height * 0.7, height * 0.1, 0.08)}" fill="${tone(0.5, 0.08, land + 15)}"/>` +
    `<path d="${ridge(height * 0.82, height * 0.08, -0.06)}" fill="${tone(0.36, 0.06, land + 30)}"/>` +
    `</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/* Carousel: field notes from a walking trip, as a row of slides or a turning cylinder. */

const PLACES = [
  { title: "Saltmarsh at first light", note: "Day 1 · 14 km", sky: 230, land: 150 },
  { title: "Granite ridge", note: "Day 2 · 19 km", sky: 250, land: 40 },
  { title: "The old drove road", note: "Day 3 · 12 km", sky: 200, land: 110 },
  { title: "Loch below the pass", note: "Day 4 · 22 km", sky: 280, land: 170 },
  { title: "Birchwood descent", note: "Day 5 · 16 km", sky: 60, land: 90 },
  { title: "Harbour, journey's end", note: "Day 6 · 9 km", sky: 20, land: 220 },
];

const CAROUSEL_LAYOUTS = [
  { value: "row", label: "Row" },
  { value: "cylinder", label: "Cylinder" },
];

function CarouselDemo() {
  const [layout, setLayout] = useState<CarouselLayout>("row");
  return (
    <div className="flex w-full flex-col gap-4">
      <SegmentedControl aria-label="Layout" size="sm" options={CAROUSEL_LAYOUTS} value={layout} onValueChange={(v) => setLayout(v as CarouselLayout)} className="self-start" />
      <Carousel label="Field notes" layout={layout} interval={4000}>
        {PLACES.map((place) =>
          layout === "row" ? (
            <figure key={place.title} className="overflow-hidden rounded-panel border border-line-soft bg-panel dark:bg-float">
              <img src={landscape(place.sky, place.land)} alt="" draggable={false} className="block aspect-[3/2] w-full object-cover" />
              <figcaption className="flex items-baseline justify-between gap-3 p-3">
                <span className="truncate text-body font-medium text-ink">{place.title}</span>
                <span className="shrink-0 text-caption text-ink-muted">{place.note}</span>
              </figcaption>
            </figure>
          ) : (
            <figure key={place.title} className="relative size-full overflow-hidden rounded-panel border border-line-soft">
              <img src={landscape(place.sky, place.land, 800, 800)} alt="" draggable={false} className="block size-full object-cover" />
              <figcaption className="absolute inset-x-2 bottom-2 truncate rounded-chip bg-panel px-2 py-1 text-caption font-medium text-ink dark:bg-float">{place.title}</figcaption>
            </figure>
          ),
        )}
      </Carousel>
    </div>
  );
}

/* Swipe deck: triage talk proposals for a meetup, keeping or passing each. */

const TALKS = [
  { id: "t1", label: "Shipping a design system to six teams", speaker: "Noor Haddad", track: "Design", sky: 250, land: 160 },
  { id: "t2", label: "What our on-call rota taught us", speaker: "Felix Brandt", track: "Operations", sky: 20, land: 60 },
  { id: "t3", label: "Typed SQL without an ORM", speaker: "Amara Osei", track: "Backend", sky: 200, land: 120 },
  { id: "t4", label: "Animating with springs, not curves", speaker: "Kenji Mori", track: "Frontend", sky: 300, land: 200 },
  { id: "t5", label: "Accessibility audits on a budget", speaker: "Lucía Ferrer", track: "Design", sky: 80, land: 140 },
];

function SwipeDeckDemo() {
  const [decisions, setDecisions] = useState<SwipeDeckDecision[]>([]);
  const kept = decisions.filter((d) => d.direction === "right").length;
  return (
    <div className="flex w-full flex-col items-center gap-3">
      <SwipeDeck
        label="Talk proposals"
        items={TALKS}
        value={decisions}
        onValueChange={setDecisions}
        labels={{ left: "Pass", right: "Keep" }}
        leftIcon={<X />}
        rightIcon={<Heart />}
        renderCard={(talk) => (
          <div className="flex size-full flex-col">
            <img src={landscape(talk.sky, talk.land, 800, 500)} alt="" draggable={false} className="block aspect-[8/5] w-full object-cover" />
            <div className="flex flex-1 flex-col gap-1 p-4">
              <span className="text-caption font-medium uppercase tracking-[0.08em] text-ink-muted">{talk.track}</span>
              <span className="text-title-sm font-medium leading-snug text-ink">{talk.label}</span>
              <span className="mt-auto text-label text-ink-muted">{talk.speaker}</span>
            </div>
          </div>
        )}
      />
      <p className="text-label text-ink-muted">
        {kept} kept · {decisions.length - kept} passed · {TALKS.length - decisions.length} to go
      </p>
    </div>
  );
}

/* Card dealer: vocabulary cards. Deal a hand, then pick a card you know to put it on the learned pile. */

interface WordCard extends CardDealerCard {
  word: string;
  meaning: string;
}

const WORDS: { word: string; meaning: string }[] = [
  { word: "Lucid", meaning: "clear and easy to follow" },
  { word: "Terse", meaning: "brief, using few words" },
  { word: "Candid", meaning: "open and honest" },
  { word: "Wary", meaning: "careful about danger" },
  { word: "Ardent", meaning: "full of strong feeling" },
  { word: "Placid", meaning: "calm, not easily upset" },
  { word: "Frugal", meaning: "careful with money" },
  { word: "Astute", meaning: "quick to notice and judge" },
];

// The table starts mid-session: a hand of four dealt and one word already learned.
const DECK: WordCard[] = WORDS.map((w, i) => ({ id: w.word.toLowerCase(), zone: i < 4 ? "hand" : i === 4 ? "pile" : "deck", label: `${w.word}: ${w.meaning}`, ...w }));

function CardDealerDemo() {
  const [cards, setCards] = useState(DECK);
  const inDeck = cards.filter((c) => c.zone === "deck").length;
  const deal = () => {
    let left = 4;
    setCards((all) => all.map((c) => (c.zone === "deck" && left-- > 0 ? { ...c, zone: "hand" } : c)));
  };
  return (
    <div className="flex w-full flex-col gap-3">
      <CardDealer
        label="Vocabulary cards"
        cards={cards}
        cardWidth={96}
        cardHeight={132}
        zoneLabels={{ deck: "to study", hand: "in hand", pile: "learned" }}
        onCardSelect={(id) => setCards((all) => [...all.filter((c) => c.id !== id), { ...all.find((c) => c.id === id)!, zone: "pile" }])}
        renderFace={(card) => (
          <div className="flex size-full flex-col justify-between p-2.5">
            <span className="text-label font-semibold text-ink">{card.word}</span>
            <span className="text-caption leading-tight text-ink-muted">{card.meaning}</span>
          </div>
        )}
      />
      <div className="flex gap-2">
        <Button size="sm" onClick={deal} disabled={inDeck === 0}>
          Deal 4
        </Button>
        <Button size="sm" variant="secondary" onClick={() => setCards((all) => all.map((c) => ({ ...c, zone: "deck" })))}>
          Collect all
        </Button>
      </div>
    </div>
  );
}

/* Image compare: a photo before and after a colour grade. */

function ImageCompareDemo() {
  return (
    <ImageCompare
      label="Colour grade"
      captions={["Original", "Graded"]}
      before={<img src={landscape(230, 150, 1200, 800, true)} alt="The valley photo, ungraded" />}
      after={<img src={landscape(230, 150)} alt="The valley photo, colour graded" />}
      hint
      className="max-w-md"
    />
  );
}

/* Lightbox: photos from a trip that open into a full-screen viewer. */

const TRIP_PHOTOS: LightboxImage[] = [
  { id: "p1", src: landscape(230, 150, 1200, 800), alt: "Saltmarsh under a pale sky", width: 1200, height: 800, caption: "Saltmarsh · Day 1" },
  { id: "p2", src: landscape(250, 40, 800, 1100), alt: "Granite ridge in the afternoon", width: 800, height: 1100, caption: "Granite ridge · Day 2" },
  { id: "p3", src: landscape(200, 110, 1200, 900), alt: "A drove road between green hills", width: 1200, height: 900, caption: "The old drove road · Day 3" },
  { id: "p4", src: landscape(280, 170, 1000, 1000), alt: "A loch below a mountain pass", width: 1000, height: 1000, caption: "Loch below the pass · Day 4" },
  { id: "p5", src: landscape(60, 90, 1200, 800), alt: "Birch woods in evening light", width: 1200, height: 800, caption: "Birchwood descent · Day 5" },
  { id: "p6", src: landscape(20, 220, 900, 1200), alt: "A harbour at sunset", width: 900, height: 1200, caption: "Harbour · Day 6" },
];

function LightboxDemo() {
  return <Lightbox label="Trip photos" images={TRIP_PHOTOS} columns={3} />;
}

/* Bookshelf: a reading list. Pick a spine to pull the book out and see its cover. */

const BOOKS: BookshelfBook[] = [
  { id: "harbour", title: "The Quiet Harbour", author: "Mara Ellison", tone: "night" },
  { id: "cedar", title: "Salt and Cedar", author: "Tomas Rydell", tone: "signal", thickness: 36 },
  { id: "fog", title: "A Field Guide to Fog", author: "Ines Okafor", tone: "paper", thickness: 44 },
  { id: "machines", title: "Small Machines", author: "June Halvorsen", tone: "ai", thickness: 32 },
  { id: "lighthouse", title: "Notes from the Lighthouse", author: "Arlo Benn", tone: "ink", thickness: 46 },
  { id: "round", title: "The Long Way Round", author: "Priya Castell", tone: "stone" },
  { id: "orchard", title: "Winter Orchard", author: "Hana Moreau", tone: "night", thickness: 34 },
];

function BookshelfDemo() {
  const [open, setOpen] = useState<string | null>(null);
  const book = BOOKS.find((b) => b.id === open);
  return (
    <div className="flex w-full flex-col gap-2">
      <Bookshelf label="Reading list" books={BOOKS} value={open} onValueChange={setOpen} height={260} />
      <p className="text-center text-label text-ink-muted">{book ? `Reading: ${book.title}` : "Pick a book from the shelf."}</p>
    </div>
  );
}

/* Project folder: a design folder whose files fan out on hover and open into an overlay. */

const BRAND_FILES: ProjectFolderPreview[] = [
  { id: "f1", content: <img src={landscape(250, 160, 600, 800)} alt="Poster, blue" className="size-full object-cover" /> },
  { id: "f2", content: <img src={landscape(30, 70, 600, 800)} alt="Poster, amber" className="size-full object-cover" /> },
  { id: "f3", content: <img src={landscape(200, 120, 600, 800)} alt="Poster, green" className="size-full object-cover" /> },
  { id: "f4", content: <img src={landscape(300, 210, 600, 800)} alt="Poster, violet" className="size-full object-cover" /> },
  { id: "f5", content: <img src={landscape(80, 140, 600, 800)} alt="Poster, olive" className="size-full object-cover" /> },
];

function ProjectFolderDemo() {
  return <ProjectFolder title="Brand refresh" description="Edited 2 days ago" previews={BRAND_FILES} count={24} />;
}

/* Card folder: a payment card in its sleeve. Press it to lift the card out; the eye shows the number. */

function cardFace(hue: number) {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1586 1000">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="oklch(0.34 0.07 ${hue})"/><stop offset="1" stop-color="oklch(0.2 0.04 ${hue + 50})"/></linearGradient></defs>` +
    `<rect width="1586" height="1000" fill="url(#g)"/><circle cx="1380" cy="-60" r="520" fill="oklch(1 0 0 / 0.07)"/>` +
    `<rect x="120" y="330" width="190" height="150" rx="28" fill="oklch(0.84 0.08 85)"/>` +
    `<path d="M120 385H310M120 425H310M215 330V480" stroke="oklch(0.62 0.08 75)" stroke-width="8"/>` +
    `</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

function CardFolderDemo() {
  return (
    <CardFolder
      title="Travel card"
      cardNumber="4242 4242 4242 4242"
      expiry="08/29"
      cvv="123"
      card={<img src={cardFace(260)} alt="" className="size-full object-cover" />}
      // The card face is always dark, so the action uses the Dark tokens.
      action={
        <IconButton aria-label="Travel card actions" variant="ghost" shape="circle" className="dark">
          <EllipsisVertical />
        </IconButton>
      }
    />
  );
}

/* Masonry: a board of pins that loads a page at a time. The second page fails once, to show Try again. */

interface Pin {
  id: string;
  title: string;
  author: string;
  sky: number;
  land: number;
  ratio: number;
}

const PIN_TITLES = ["Morning ridge", "Quiet bay", "Marsh grass", "Old orchard", "Fog line", "Pine slope", "Tidal flats", "High moor", "Stone bridge", "River bend", "Cliff path", "Meadow edge"];
const PIN_AUTHORS = ["Ada Kerr", "Rui Santos", "Mei Lin", "Owen Price", "Zara Iqbal", "Tom Hale"];
const PAGE = 12;
const LAST_PAGE = 3;

function pinsFor(page: number): Pin[] {
  return Array.from({ length: PAGE }, (_, i) => {
    const n = page * PAGE + i;
    return {
      id: `pin-${n}`,
      title: `${PIN_TITLES[n % PIN_TITLES.length]} ${Math.floor(n / PIN_TITLES.length) + 1}`,
      author: PIN_AUTHORS[n % PIN_AUTHORS.length]!,
      sky: (n * 47) % 360,
      land: (n * 83 + 90) % 360,
      ratio: [0.75, 1, 1.25, 1.5, 0.66][n % 5]!,
    };
  });
}

function MasonryDemo() {
  const [pins, setPins] = useState(() => pinsFor(0));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const failed = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const page = pins.length / PAGE;
  const load = () => {
    setLoading(true);
    setError(null);
    timer.current = setTimeout(() => {
      setLoading(false);
      if (page === 1 && !failed.current) {
        failed.current = true;
        setError("The server took too long to answer.");
        return;
      }
      setPins((all) => [...all, ...pinsFor(page)]);
    }, 900);
  };
  return (
    <Masonry
      label="Inspiration board"
      items={pins}
      getItemKey={(pin) => pin.id}
      getItemLabel={(pin) => pin.title}
      hasMore={page < LAST_PAGE}
      loading={loading}
      error={error}
      onLoadMore={load}
      onRetry={load}
      end="You're all caught up."
      minColumnWidth={160}
      className="h-[30rem]"
      renderItem={(pin) => (
        <div className="overflow-hidden rounded-panel border border-line-soft bg-panel dark:bg-float">
          <img src={landscape(pin.sky, pin.land, 600, Math.round(600 * pin.ratio))} alt="" width={600} height={Math.round(600 * pin.ratio)} className="block h-auto w-full" />
          <div className="p-3">
            <h3 className="truncate text-body font-medium text-ink">{pin.title}</h3>
            <p className="truncate text-caption text-ink-muted">{pin.author}</p>
          </div>
        </div>
      )}
    />
  );
}

/* Image generation: a model making an image, from the queue to the finished picture. */

const STEPS: [ImageGenerationStatus, number][] = [
  ["queued", 900],
  ["generating", 2600],
  ["refining", 1600],
  ["complete", 0],
];

function ImageGenerationDemo() {
  const [status, setStatus] = useState<ImageGenerationStatus>("queued");
  const [run, setRun] = useState(0);
  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    let at = 0;
    for (const [step, length] of STEPS) {
      timers.push(setTimeout(() => setStatus(step), at));
      at += length;
    }
    return () => timers.forEach(clearTimeout);
  }, [run]);
  return (
    <div className="flex w-full flex-col items-center gap-3">
      <ImageGeneration status={status} prompt="A harbour at dusk, soft watercolour" resolution="1024 × 1024">
        <img src={landscape(20, 220, 1024, 1024)} alt="A harbour at dusk in soft watercolour tones" />
      </ImageGeneration>
      <Button size="sm" variant="secondary" disabled={status !== "complete"} onClick={() => setRun((n) => n + 1)}>
        Generate again
      </Button>
    </div>
  );
}

export const mediaDemos: Demo[] = [
  {
    slug: "carousel",
    name: "Carousel",
    category: "data-display",
    origin: "ported",
    summary: "A slideshow you can swipe, flick or step through, as a row of slides or a turning 3D cylinder, with dots and optional autoplay.",
    keywords: ["slider", "slideshow", "gallery", "cover flow", "cylinder", "embla", "swiper", "image carousel"],
    span: "wide",
    render: () => <CarouselDemo />,
  },
  {
    slug: "swipe-deck",
    name: "Swipe deck",
    category: "data-display",
    origin: "ported",
    summary: "A stack of cards you swipe left or right, or decide with buttons and arrow keys, with undo.",
    keywords: ["tinder cards", "card stack", "swipe cards", "triage", "like or pass", "flashcards"],
    render: () => <SwipeDeckDemo />,
  },
  {
    slug: "card-dealer",
    name: "Card dealer",
    category: "effects",
    origin: "ported",
    summary: "A card table with a face-down deck, a fanned hand and a pile, where cards arc between zones as you deal and play them.",
    keywords: ["cards", "deal", "fan", "hand of cards", "flashcards", "deck"],
    span: "wide",
    render: () => <CardDealerDemo />,
  },
  {
    slug: "image-compare",
    name: "Image compare",
    category: "data-display",
    origin: "ported",
    summary: "Two images stacked with a divider you drag, or move with the arrow keys, to compare before and after.",
    keywords: ["before after", "comparison slider", "image slider", "reveal", "diff", "juxtapose"],
    render: () => <ImageCompareDemo />,
  },
  {
    slug: "lightbox",
    name: "Lightbox",
    category: "overlays",
    origin: "ported",
    summary: "A grid of thumbnails that grow into a full-screen viewer with captions, paging, swipes and zoom.",
    keywords: ["image viewer", "gallery", "photo viewer", "fullscreen image", "zoom", "fancybox"],
    span: "wide",
    render: () => <LightboxDemo />,
  },
  {
    slug: "bookshelf",
    name: "Bookshelf",
    category: "data-display",
    origin: "ported",
    summary: "A row of book spines where picking one slides it off the shelf and turns it to show its cover.",
    keywords: ["books", "reading list", "library", "spines", "3d", "covers"],
    span: "wide",
    render: () => <BookshelfDemo />,
  },
  {
    slug: "project-folder",
    name: "Project folder",
    category: "data-display",
    origin: "ported",
    summary: "A folder whose files fan out on hover and fly into an overlay showing them all when pressed.",
    keywords: ["folder", "files", "file preview", "directory", "project card", "stack"],
    render: () => <ProjectFolderDemo />,
  },
  {
    slug: "card-folder",
    name: "Card folder",
    category: "data-display",
    origin: "ported",
    summary: "A payment card in a sleeve that lifts out when pressed, with an eye button to show the full number and code.",
    keywords: ["credit card", "wallet", "payment card", "card details", "reveal", "debit card"],
    render: () => <CardFolderDemo />,
  },
  {
    slug: "masonry",
    name: "Masonry",
    category: "data-display",
    origin: "ported",
    summary: "A feed of cards in columns that loads more as you near the end, with loading, error and empty states.",
    keywords: ["pinterest grid", "infinite scroll", "waterfall", "feed", "masonry grid", "load more"],
    span: "full",
    render: () => <MasonryDemo />,
  },
  {
    slug: "image-generation",
    name: "Image generation",
    category: "ai-chat",
    origin: "ported",
    summary: "A placeholder for an image a model is making, with a moving dot field, a status line and the prompt.",
    keywords: ["ai image", "generating", "text to image", "loading image", "diffusion", "placeholder"],
    render: () => <ImageGenerationDemo />,
  },
];
