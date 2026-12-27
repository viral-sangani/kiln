"use client";

import { Citations, CitationsMarker, type CitationsSource } from "@kilnui/react/porcelain";
import { useId } from "react";

/* A research assistant's answer about bees with numbered sources. Hover or focus a marker to preview its source;
   following one opens the list below and lights up that source. */
const BEE_SOURCES: CitationsSource[] = [
  {
    id: "waggle",
    title: "Reading the waggle dance: direction and distance",
    url: "https://pollinator-notes.example/behaviour/waggle-dance",
    excerpt: "The angle of the waggle run from vertical matches the angle of the food source from the sun; each second of waggling stands for roughly a kilometre.",
  },
  {
    id: "round",
    title: "Round dances for flowers close to the hive",
    url: "https://apiary-handbook.example/communication/round-dance",
    excerpt: "For sources within about 50 metres, foragers circle without a clear waggle run, which recruits nestmates to search nearby.",
  },
  {
    id: "scent",
    title: "Scent and taste in forager recruitment",
    url: "https://bee-lab.example/papers/recruitment-odour",
    excerpt: "Recruits also learn the scent of the flowers from the dancer's body and from nectar she shares, which narrows their search.",
  },
];

export default function CitationsDemo() {
  // The markers link to rows in the list, so the two share an id prefix.
  const prefix = useId();
  const [waggle, round, scent] = BEE_SOURCES;
  return (
    <div className="flex w-full max-w-[560px] flex-col gap-3">
      <p className="text-body leading-6 text-ink">
        A forager tells her sisters where food is with a dance on the comb: the angle of her waggle run points the way
        relative to the sun, and its length gives the distance.
        <CitationsMarker index={1} source={waggle} idPrefix={prefix} /> For flowers very close to the hive she circles instead,
        <CitationsMarker index={2} source={round} idPrefix={prefix} /> and the scent she carries tells them what to look for.
        <CitationsMarker index={3} source={scent} idPrefix={prefix} />
      </p>
      <Citations sources={BEE_SOURCES} idPrefix={prefix} />
    </div>
  );
}
