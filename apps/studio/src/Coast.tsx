"use client";

import { useState as useLocal } from "react";
import { HeroSection, FaqSection } from "@kilnui/react/porcelain/blocks";
import { Dialog as Modal, Button as Book, Badge as Tag } from "@kilnui/react/porcelain";
import { Waves, ArrowUpRight as North, Sunrise, Moon } from "lucide-react";
import { Element, type Design } from "./Pieces";
import light from "../../playground/src/styles/backdrop/brofjorden-fog.webp";
import night from "../../playground/src/styles/backdrop/brofjorden.webp";

const trips = [
  {
    question: "Where do we meet?",
    answer: "Join us at the north pier in Lysekil at 9 am on Friday. The ferry back arrives on Sunday by 4 pm.",
  },
  {
    question: "What should I bring?",
    answer: "Bring a warm layer, your walking shoes and a small notebook. Borrow a camera or bring your own.",
  },
  {
    question: "Do I need experience?",
    answer: "No experience is required. We work in a group of eight, with time to learn from one another.",
  },
];
const title = "A weekend on the water";
const sub = "A photography retreat on Sweden’s west coast, from the first ferry to the last light.";
const when = "Lysekil, Sweden  ·  18–20 June";
function Story({ style, onBook }: { style: number; onBook: () => void }) {
  const [dusk, setDusk] = useLocal(style === 5 || style === 1 || style === 7);
  const photo = (
    <img
      src={dusk ? night : light}
      alt="The water and islands of Brofjorden"
      className="block size-full rounded-panel object-cover"
    />
  );
  const flip = (
    <Book variant="secondary" size="sm" leadingIcon={dusk ? <Sunrise /> : <Moon />} onClick={() => setDusk(!dusk)}>
      {dusk ? "Dawn" : "Dusk"}
    </Book>
  );
  const heading = (
    <h2 className="text-pretty font-serif text-display-lg font-medium leading-[1.02] tracking-tight @xl:text-[54px]">
      {title}
    </h2>
  );
  if (style === 0 || style === 5)
    return (
      <section
        className="relative isolate flex min-h-[390px] flex-col justify-between overflow-hidden p-8"
        style={{
          backgroundImage: "url(" + (dusk ? night : light) + ")",
          backgroundSize: "cover",
          backgroundPosition: "50% 52%",
          color: dusk ? "var(--kiln-on-spotlight)" : "var(--kiln-spotlight)",
        }}
      >
        <div className="flex items-center justify-between text-body font-medium">
          {when}
          {flip}
        </div>
        <div className={style === 0 ? "max-w-[390px]" : "mx-auto max-w-[540px] text-center"}>
          {heading}
          <p className="mt-3 max-w-md text-lead leading-6">{sub}</p>
        </div>
        <div className="flex items-center justify-between text-body font-medium">
          <span>Photography workshop</span>
          <North size={21} />
        </div>
      </section>
    );
  if (style === 1 || style === 4)
    return (
      <section className="grid items-center gap-5 p-6 @md:grid-cols-2">
        <div className={style === 1 ? "h-80" : "order-last h-80"}>{photo}</div>
        <div className="flex flex-col items-start gap-5">
          <p className="text-label text-ink-muted">{when}</p>
          {heading}
          <p className="text-body-lg leading-6 text-ink-muted">{sub}</p>
          {flip}
        </div>
      </section>
    );
  if (style === 2 || style === 6)
    return (
      <HeroSection
        animateIn={false}
        variant={style === 2 ? "minimal" : "centered"}
        announcement={<Tag dot>{when}</Tag>}
        title={title}
        description={sub}
        primaryAction={{ label: "See dates", onClick: onBook }}
        media={style === 6 ? <div className="h-64">{photo}</div> : undefined}
        backdrop="dots"
      />
    );
  if (style === 3)
    return (
      <section className="p-6">
        <div className="mb-5 flex items-center justify-between gap-3">
          {heading}
          {flip}
        </div>
        <div className="h-56">{photo}</div>
        <p className="mt-4 text-lead">{when}</p>
      </section>
    );
  return (
    <section className="bg-spotlight p-6 text-on-spotlight">
      <div className="mb-8 flex items-center justify-between">
        <span>{when}</span>
        {flip}
      </div>
      <div className="mb-6 grid grid-cols-2 gap-3">
        <img src={light} className="h-36 w-full rounded-nested object-cover" alt="Morning fog" />
        <div className="h-36">{photo}</div>
      </div>
      {heading}
    </section>
  );
}

export function Coast({ design, region }: { design: Design; region?: string }) {
  const [open, setOpen] = useLocal(false);
  const [query, search] = useLocal("");
  const matching = trips.filter((row) =>
    (row.question + " " + row.answer).toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <div className="@container kiln-glass-canvas bg-page text-ink" data-screen="">
      {(!region || region === "Header") && (
        <header
          data-region="Header"
          className="flex items-center justify-between gap-2 border-b border-line-soft kiln-glass-bar bg-panel px-6 py-4"
        >
          <div className="flex min-w-0 items-center gap-2">
            <Waves size={24} />
            <strong className="truncate text-title-sm font-semibold">{design.project}</strong>
            <span className="hidden @md:inline-flex">
              <Element kind="Badge" elements={design.elements} />
            </span>
          </div>
          <Element kind="Button" elements={design.elements} onPress={() => setOpen(true)} />
        </header>
      )}
      {(!region || region === "Lead section") && (
        <section data-region="Lead section">
          <Story style={design.primary} onBook={() => setOpen(true)} />
        </section>
      )}
      {(!region || region === "Second section") && (
        <section data-region="Second section" className="border-t border-line">
          {design.secondary === 8 ? (
            <div className="p-6">
              <div className="ml-auto w-52 max-w-full">
                <Element elements={design.elements} kind="Input" filter={query} setFilter={search} />
              </div>
              {matching.length ? (
                <FaqSection title="Before you go" items={matching} />
              ) : (
                <p role="status" className="mt-4">
                  No matching questions
                </p>
              )}
            </div>
          ) : (
            <Story key={design.secondary} style={design.secondary} onBook={() => setOpen(true)} />
          )}
        </section>
      )}
      <Modal
        open={open}
        onOpenChange={setOpen}
        title="Workshop dates"
        description={when}
        footer={<Book onClick={() => setOpen(false)}>Done</Book>}
      >
        <p className="text-body leading-6">{trips[0].answer}</p>
      </Modal>
    </div>
  );
}
