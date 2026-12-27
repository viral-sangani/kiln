"use client";

import { Button, ContentResolve } from "@kilnui/react/porcelain";
import { RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";

/* Content resolve: an assistant writes tonight's sky summary; its pieces show as bars in their places, then resolve in. */
const FORECASTS = [
  {
    title: "Clear from 21:00, best after the Moon sets",
    body: "Cloud breaks up by nine and stays below 10% until dawn. The Moon sets at 22:40, so faint galaxies are worth waiting for.",
    tags: ["Seeing 4 of 5", "Moonset 22:40", "Wind 8 km/h"],
  },
  {
    title: "Patchy cloud, good gaps around midnight",
    body: "A band of high cloud crosses before 23:00. Jupiter and the Moon will show through it; leave the Andromeda Galaxy for later.",
    tags: ["Seeing 3 of 5", "Gaps at 23:30", "Dew likely"],
  },
];

export default function ContentResolveDemo() {
  const [round, setRound] = useState(0);
  const [writing, setWriting] = useState(false);
  const forecast = FORECASTS[round % FORECASTS.length]!;

  // A stand-in for the model call: the new summary is written for a moment, then resolves in.
  useEffect(() => {
    if (!writing) return;
    const id = setTimeout(() => setWriting(false), 1400);
    return () => clearTimeout(id);
  }, [writing]);

  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <ContentResolve loading={writing} label="Writing tonight's summary">
        <article className="rounded-panel bg-panel p-5 shadow-resting">
          <p className="text-caption leading-4 text-ink-muted">Tonight at Kestrel Ridge · updated 18:05</p>
          <h3 className="mt-1 text-title-sm font-medium leading-6 tracking-[-0.01em] text-ink">{forecast.title}</h3>
          <p className="mt-2 text-body leading-5 text-ink-muted">{forecast.body}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {forecast.tags.map((tag) => (
              <span key={tag} className="rounded-chip bg-tint px-2.5 py-0.5 text-caption font-medium leading-4 text-ink-muted">
                {tag}
              </span>
            ))}
          </div>
        </article>
      </ContentResolve>
      <Button
        size="sm"
        variant="secondary"
        className="self-start"
        leadingIcon={<RefreshCw />}
        loading={writing}
        onClick={() => {
          setRound((r) => r + 1);
          setWriting(true);
        }}
      >
        Check the forecast again
      </Button>
    </div>
  );
}
