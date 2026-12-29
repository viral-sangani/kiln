"use client";

import { Badge, Button, Drawer } from "@kilnui/react/porcelain";
import { useState } from "react";

/* Drawer: a queue of photographs to check. One controlled drawer shows the record you pick, sliding in from the
   right, so the queue stays in view behind it. */
const QUEUE = [
  {
    plate: "1912-041",
    title: "Harbour at dawn, the herring fleet in",
    by: "Edith Marsh, 1912",
    status: "Caption needed",
    details: [
      ["Process", "Gelatin dry plate negative"],
      ["Size", "16.5 × 21.5 cm"],
      ["Condition", "Silver mirroring at the edges"],
      ["Location", "Store B, drawer 14"],
    ],
    history: ["Scanned at 4,800 ppi · 3 March", "Cleaned by conservation · 21 February", "Numbered · 1974"],
  },
  {
    plate: "1923-118",
    title: "Mill Street in snow",
    by: "Anders Lindqvist, 1923",
    status: "Rights unclear",
    details: [
      ["Process", "Gelatin silver print"],
      ["Size", "12 × 16.5 cm"],
      ["Condition", "Good; light foxing on the mount"],
      ["Location", "Album 7, leaf 22"],
    ],
    history: ["Publisher asked to reproduce it · 2 March", "Caption checked · 2019"],
  },
  {
    plate: "1951-006",
    title: "The new sea wall, from the lighthouse",
    by: "Joseph Okoro, 1951",
    status: "Ready",
    details: [
      ["Process", "Film negative, 6 × 6 cm"],
      ["Size", "6 × 6 cm"],
      ["Condition", "Good"],
      ["Location", "Store A, box 31"],
    ],
    history: ["Caption written · 28 February", "Scanned · 27 February"],
  },
];

const TONE = { "Caption needed": "warning", "Rights unclear": "danger", Ready: "success" } as const;

export default function DrawerDemo() {
  const [open, setOpen] = useState(false);
  const [record, setRecord] = useState(QUEUE[0]!);
  return (
    <div className="w-full max-w-sm divide-y divide-line-soft rounded-panel bg-panel shadow-resting">
      {QUEUE.map((item) => (
        <div key={item.plate} className="flex items-center gap-3 px-4 py-3">
          <div className="min-w-0 flex-1">
            <p className="text-body font-medium leading-5 text-ink">{item.title}</p>
            <p className="text-label leading-5 text-ink-muted">
              Plate {item.plate} · {item.status}
            </p>
          </div>
          <Button
            size="xs"
            variant="secondary"
            aria-label={`Open plate ${item.plate}`}
            onClick={() => {
              setRecord(item);
              setOpen(true);
            }}
          >
            Open
          </Button>
        </div>
      ))}
      {/* The record stays set while the drawer slides out, so its content never blanks mid-exit. */}
      <Drawer
        open={open}
        onOpenChange={setOpen}
        title={record.title}
        description={`Plate ${record.plate} · ${record.by}`}
        footer={({ close }) => (
          <>
            <Button variant="secondary" onClick={close}>
              Close
            </Button>
            <Button onClick={close}>Edit record</Button>
          </>
        )}
      >
        <div className="flex flex-col gap-6">
          <Badge tone={TONE[record.status as keyof typeof TONE]} className="self-start">
            {record.status}
          </Badge>
          <section>
            <h3 className="text-label font-medium text-ink-muted">Details</h3>
            <dl className="mt-2 divide-y divide-line-soft">
              {record.details.map(([term, value]) => (
                <div key={term} className="flex items-baseline justify-between gap-4 py-2.5 text-body">
                  <dt className="text-ink-muted">{term}</dt>
                  <dd className="text-end text-ink">{value}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section>
            <h3 className="text-label font-medium text-ink-muted">History</h3>
            <ol className="mt-2 flex flex-col gap-1.5 text-body text-ink">
              {record.history.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ol>
          </section>
        </div>
      </Drawer>
    </div>
  );
}
