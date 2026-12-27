"use client";

import { Button, CardDealer, type CardDealerCard } from "@kilnui/react/porcelain";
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
