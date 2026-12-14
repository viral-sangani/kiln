# Card dealer

Liquid Glass theme · Effects · component · ported from beUI (MIT)

A card table with a face-down deck, a fanned hand and a pile, where cards arc between zones as you deal and play them.

```tsx
import { CardDealer } from "@kiln/ui/glass";
```

Search words: cards, deal, fan, hand of cards, flashcards, deck.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Button, CardDealer, type CardDealerCard } from "@kiln/ui/glass";
import { useState } from "react";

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

export default function CardDealerDemo() {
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
```

## API

### CardDealer

A card table: a face-down deck, a fanned hand and a pile. Every card stays mounted, and moving one between zones is
just a change of its `zone`: it arcs across the table to its new place, flipping in flight. Reordering the hand
makes cards hop over each other into their new slots.

`CardDealer<T extends CardDealerCard>(props: CardDealerProps<T>)`. Defaults: `cardWidth = 84`, `cardHeight = 120`, `spread = 46`, `angle = 5`, `label = "Card table"`, `zoneLabels = { deck: "in the deck", hand: "in the hand", pile: "on the pile" }`, `className = ""`.

```ts
export interface CardDealerProps<T extends CardDealerCard> extends NativeSection {
  /** Every card on the table. Order within a zone is its stacking and fan order. Change a card's `zone` to deal it. */
  cards: T[];
  /** The card's face, filling the card, e.g. a word and its meaning. */
  renderFace: (card: T) => ReactNode;
  /** The card's back, shown in the deck. Defaults to a hatched pattern. */
  renderBack?: (card: T) => ReactNode;
  /** Makes the cards in the hand buttons; called with the card's id, e.g. to move it to the pile. */
  onCardSelect?: (id: string) => void;
  /** Card width in px. */
  cardWidth?: number;
  /** Card height in px. */
  cardHeight?: number;
  /** The most room between neighbouring cards in the hand, in px; a crowded hand packs tighter to fit. */
  spread?: number;
  /** Tilt between neighbouring cards in the hand, in degrees. */
  angle?: number;
  /** Names the table for screen readers, e.g. "Study cards". */
  label?: string;
  /** The zones' names in the announcement after a move, e.g. `{ deck: "to learn", hand: "in hand", pile: "learned" }`. */
  zoneLabels?: { deck: string; hand: string; pile: string };
}
```

### Types

```ts
export type CardDealerZone = "deck" | "hand" | "pile";

export interface CardDealerCard {
  /** Unique key; the card keeps its element as it moves between zones. */
  id: string;
  /** Where the card is: face down in the deck, fanned in the hand, or face up on the pile. */
  zone: CardDealerZone;
  /** The card's accessible name in the hand, e.g. "Ephemeral: lasting a very short time". */
  label: string;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/effects/card-dealer.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/effects/card-dealer` in the playground.
