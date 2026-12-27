# Card dealer

Liquid Glass theme · Effects · component · ported from beUI (MIT)

Deals cards between a deck, a fanned hand and a pile with arcing moves; use it for flashcards, card games or picking from a set.

```tsx
import { CardDealer } from "@kilnui/react/glass";
```

Search words: cards, deal, fan, hand of cards, flashcards, deck.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Button, CardDealer, type CardDealerCard } from "@kilnui/react/glass";
import { useState } from "react";

/* Card dealer: constellation flashcards for a visitors' quiz. Deal a hand, then play the ones you can find in the sky. */
interface StarCard extends CardDealerCard {
  name: string;
  hint: string;
}

const CONSTELLATIONS = [
  { name: "Orion", hint: "three stars in a row for a belt" },
  { name: "Cassiopeia", hint: "a W across from the Plough" },
  { name: "Cygnus", hint: "a cross along the Milky Way" },
  { name: "Lyra", hint: "small, with bright Vega" },
  { name: "Leo", hint: "a backwards question mark" },
  { name: "Taurus", hint: "a V of stars and red Aldebaran" },
  { name: "Pegasus", hint: "a great square of four stars" },
  { name: "Scorpius", hint: "a hook low in the south" },
];

// The quiz starts part way: four cards in hand and one already found.
const DECK: StarCard[] = CONSTELLATIONS.map((c, i) => ({ id: c.name.toLowerCase(), zone: i < 4 ? "hand" : i === 4 ? "pile" : "deck", label: `${c.name}: ${c.hint}`, ...c }));

export default function CardDealerDemo() {
  const [cards, setCards] = useState(DECK);
  const inDeck = cards.filter((c) => c.zone === "deck").length;
  const deal = () => {
    let left = 3;
    setCards((all) => all.map((c) => (c.zone === "deck" && left-- > 0 ? { ...c, zone: "hand" } : c)));
  };
  return (
    <div className="flex w-full flex-col gap-3">
      <CardDealer
        label="Constellation cards"
        cards={cards}
        cardWidth={96}
        cardHeight={132}
        labels={{ deck: "to deal", hand: "in hand", pile: "found" }}
        onCardSelect={(id) => setCards((all) => [...all.filter((c) => c.id !== id), { ...all.find((c) => c.id === id)!, zone: "pile" }])}
        renderFace={(card) => (
          <div className="flex size-full flex-col justify-between p-2.5">
            <span className="text-label font-semibold text-ink">{card.name}</span>
            <span className="text-caption leading-tight text-ink-muted">{card.hint}</span>
          </div>
        )}
      />
      <div className="flex gap-2">
        <Button size="sm" onClick={deal} disabled={inDeck === 0}>
          Deal 3
        </Button>
        <Button size="sm" variant="secondary" onClick={() => setCards(DECK)}>
          Start over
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

`CardDealer<T extends CardDealerCard>(props: CardDealerProps<T>)`. Defaults: `cardWidth = 84`, `cardHeight = 120`, `spread = 46`, `angle = 5`, `label = "Card table"`, `className = ""`.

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
  labels?: Partial<CardDealerLabels>;
}
```

### Also exported

```ts
/** The words CardDealer writes itself: each zone's name in the announcement after a move. */
const cardDealerLabels = { deck: "in the deck", hand: "in the hand", pile: "on the pile" }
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

export type CardDealerLabels = typeof cardDealerLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/effects/card-dealer. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/effects/card-dealer.tsx`.
