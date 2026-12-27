"use client";

import { useState } from "react";
import {
  DispatchBoard,
  type DispatchBoardAbsence,
  type DispatchBoardPerson,
  type DispatchBoardStatus,
  type DispatchBoardVisit,
} from "@kilnui/react/porcelain/blocks";

const DISPATCH_AREAS = ["Riverside", "Old Town", "Hillcrest", "Lakeview"];

const DISPATCH_SERVICES = ["Personal care", "Companionship", "Medication check", "Respite care", "Meal prep"];

const DISPATCH_PEOPLE: DispatchBoardPerson[] = [
  { id: "odalys", name: "Odalys Brennan", role: "CNA", area: "Riverside" },
  { id: "tobias", name: "Tobias Wendt", role: "HHA", area: "Old Town" },
  { id: "amara", name: "Amara Nwosu", role: "LPN", area: "Hillcrest" },
  { id: "lucien", name: "Lucien Faure", role: "CNA", area: "Lakeview" },
  { id: "pilar", name: "Pilar Ibarra", role: "HHA", area: "Riverside" },
  { id: "quinn", name: "Quinn Halloran", role: "CNA", area: "Hillcrest" },
  { id: "sana", name: "Sana Qureshi", role: "LPN", area: "Old Town" },
  { id: "bjorn", name: "Bjørn Eriksen", role: "HHA", area: "Lakeview" },
  { id: "rosalind", name: "Rosalind Achebe", role: "CNA", area: "Riverside" },
  { id: "matteo", name: "Matteo Russo", role: "HHA", area: "Old Town" },
  { id: "yara", name: "Yara Sorensen", role: "CNA", area: "Hillcrest" },
  { id: "dov", name: "Dov Abramov", role: "HHA", area: "Lakeview" },
];

const DISPATCH_CLIENTS: Record<string, string[]> = {
  Riverside: ["Walter Pruitt", "Edith Okafor", "Mabel Corrigan", "Arthur Lindgren", "Irene Castellanos", "Frank Oduya", "Beatrice Novak"],
  "Old Town": ["Gordon Pryce", "Lillian Sato", "Vernon Ash", "Agnes Moreau", "Cyril Banks", "Doris Whitfield", "Eugene Park"],
  Hillcrest: ["Florence Mbeki", "Herbert Quist", "Ida Fontaine", "Leonard Hsu", "Marguerite Dube", "Norman Eckert", "Opal Reyes"],
  Lakeview: ["Percy Lam", "Ruth Gallagher", "Harold Vance", "June Takahashi", "Silas Moore", "Winifred Ames", "Clement Ruiz"],
};

// Each person works one of three day shapes: [start, end] in minutes, with gaps for travel between homes.
const DISPATCH_SHAPES = [
  [[450, 540], [555, 645], [675, 765], [840, 960]],
  [[480, 600], [630, 690], [720, 840], [900, 1020]],
  [[540, 690], [720, 810], [840, 900], [960, 1080]],
];

// The sample is a Wednesday, late in the morning. Leave `now` out in an app: the board then follows the clock.
const DISPATCH_NOW = new Date(2027, 2, 10, 11, 20);
const DISPATCH_TODAY = new Date(2027, 2, 10);

const DISPATCH_OFF = "dov";

const DISPATCH_VISITS: DispatchBoardVisit[] = (() => {
  const now = +DISPATCH_NOW;
  const monday = new Date(2027, 2, 8);
  const visits: DispatchBoardVisit[] = [];
  for (let day = 0; day < 7; day++) {
    const date = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + day);
    const isToday = +date === +DISPATCH_TODAY;
    DISPATCH_PEOPLE.forEach((person, p) => {
      if (isToday && person.id === DISPATCH_OFF) return;
      const shape = DISPATCH_SHAPES[(p + day) % 3].slice(0, day >= 5 ? 3 : 4);
      shape.forEach(([from, to], i) => {
        const start = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, from);
        const end = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, to);
        const clients = DISPATCH_CLIENTS[person.area!];
        const missed = +end < now && (p * 7 + day * 3 + i) % 23 === 0;
        const atRisk = isToday && +start > now && +start - now < 45 * 60_000 && p % 4 === 1;
        const status: DispatchBoardStatus = +end < now ? (missed ? "missed" : "completed") : +start <= now ? "in-progress" : atRisk ? "at-risk" : "confirmed";
        const checkIn = new Date(+start + ((p + i) % 5) * 60_000);
        visits.push({
          id: `v-${day}-${person.id}-${i}`,
          person: person.id,
          client: clients[(p + day * 2 + i) % clients.length],
          service: DISPATCH_SERVICES[(p + i + day) % DISPATCH_SERVICES.length],
          area: person.area,
          start,
          end,
          status,
          travel: i ? Math.min(from - shape[i - 1][1], 10 + ((p * 3 + i * 5) % 14)) : undefined,
          checkIn: status === "completed" || status === "in-progress" ? `Checked in ${checkIn.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })} on site` : undefined,
          verified: status === "completed" || status === "in-progress",
          note: missed ? "No answer at the door; daughter called back to rebook" : atRisk ? "Running late from the last visit" : undefined,
        });
      });
    });
  }
  return visits;
})();

const DISPATCH_ABSENCES: DispatchBoardAbsence[] = [{ person: DISPATCH_OFF, date: DISPATCH_TODAY, reason: "On leave today · 4 visits moved to Bjørn and Lucien" }];

export default function DispatchBoardDemo() {
  const [visits, setVisits] = useState(DISPATCH_VISITS);
  return (
    <DispatchBoard
      headingLevel={3}
      now={DISPATCH_NOW}
      people={DISPATCH_PEOPLE}
      visits={visits}
      absences={DISPATCH_ABSENCES}
      areas={DISPATCH_AREAS}
      services={DISPATCH_SERVICES}
      onVisitCreate={(draft) => setVisits((list) => [...list, { id: `visit-${Date.now()}`, status: "confirmed", ...draft }])}
      onMessage={() => {
        // Send the note through your messaging service here; the card shows it as sent.
      }}
    />
  );
}
