"use client";

import { Button } from "@kilnui/react/porcelain";
import { CalendarPlus, ChefHat, ExternalLink, Printer } from "lucide-react";
import { useState } from "react";

const RECIPE = { title: "Brown butter gnocchi", by: "Ines Duarte", time: "35 min", serves: 4 };

export default function ButtonDemo() {
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const save = () => {
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
      setSaved(true);
    }, 1400);
  };

  return (
    <div className="flex w-full max-w-[460px] flex-col gap-3">
      <article className="rounded-panel bg-panel p-4 shadow-resting">
        <p className="text-caption text-ink-muted">
          {RECIPE.time} · serves {RECIPE.serves}
        </p>
        <h3 className="text-body-lg font-medium text-ink">{RECIPE.title}</h3>
        <p className="text-label text-ink-muted">by {RECIPE.by}</p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Button leadingIcon={<ChefHat />}>Start cooking</Button>
          <Button variant="secondary" leadingIcon={<CalendarPlus />}>
            Add to week
          </Button>
          <Button variant="outline" leadingIcon={<Printer />} shortcut={["⌘", "P"]}>
            Print
          </Button>
          <Button variant="ghost" href="https://en.wikipedia.org/wiki/Gnocchi" target="_blank" trailingIcon={<ExternalLink />}>
            About gnocchi
          </Button>
        </div>
      </article>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-panel bg-panel px-4 py-3 shadow-resting">
        <Button variant="danger" size="sm">
          Delete recipe
        </Button>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm">
            Discard edits
          </Button>
          <Button size="sm" loading={saving} disabled={saved} onClick={save}>
            {saving ? "Saving" : saved ? "Saved" : "Save recipe"}
          </Button>
        </div>
      </div>
    </div>
  );
}
