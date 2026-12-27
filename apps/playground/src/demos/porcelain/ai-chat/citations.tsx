"use client";

import { Citations, CitationsMarker, type CitationsSource } from "@kiln/ui/porcelain";
import { useId } from "react";

/* Citations: an answer with numbered sources. Hover or focus a marker to preview its source; following one opens the
   list below and lights up that source. */
const HEAT_PUMP_SOURCES: CitationsSource[] = [
  {
    id: "cold",
    title: "How heat pumps cope with cold winters",
    url: "https://homeenergy.example/heat-pumps/cold-climates",
    excerpt: "Cold-climate models keep most of their output down to −15 °C, though they draw more power as the air gets colder.",
  },
  {
    id: "backup",
    title: "Backup heat: when it switches on and why",
    url: "https://northbuild.example/guides/backup-heat",
    excerpt: "Most systems bring in a resistance heater below about −25 °C, or when the house falls behind its set point.",
  },
  {
    id: "sealing",
    title: "Seal the drafts before you change the heating",
    url: "https://retrofit-notes.example/air-sealing",
    excerpt: "Sealing gaps around windows and the attic hatch cut backup heating hours by a third in our test homes.",
  },
];

export default function CitationsDemo() {
  // The markers link to rows in the list, so the two share an id prefix.
  const prefix = useId();
  const [cold, backup, sealing] = HEAT_PUMP_SOURCES;
  return (
    <div className="flex w-full max-w-[560px] flex-col gap-3">
      <p className="text-body leading-6 text-ink">
        Yes. A heat pump keeps a home warm at −15 °C, though it uses more power as the air gets colder.
        <CitationsMarker index={1} source={cold} idPrefix={prefix} /> Most models switch on a backup heater below about −25 °C,
        <CitationsMarker index={2} source={backup} idPrefix={prefix} /> and sealing drafts first means that happens less often.
        <CitationsMarker index={3} source={sealing} idPrefix={prefix} />
      </p>
      <Citations sources={HEAT_PUMP_SOURCES} idPrefix={prefix} />
    </div>
  );
}
