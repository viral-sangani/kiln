"use client";

import { Button, CardDealer, type CardDealerCard } from "@kiln/ui/porcelain";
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
