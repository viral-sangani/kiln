/* The same scene as Kiln's feature-tabs demo, built from the UI Stacks original. */
import { FeatureTabs } from "../components/marketing/feature-tabs";
import { ChartColumn, Keyboard, Palette } from "lucide-react";

// ─── Feature tabs ───────────────────────────────────────────────────────────────────────────────
const SWATCHES = [
  { name: "Panel", fill: "bg-surface" },
  { name: "Inset", fill: "bg-subtle" },
  { name: "Tint", fill: "bg-muted" },
  { name: "Signal", fill: "bg-select" },
  { name: "Viz 2", fill: "bg-[var(--series-3)]" },
  { name: "Viz 3", fill: "bg-[var(--series-4)]" },
];

function TokensPreview() {
  return (
    <ul aria-label="Colour tokens" className="grid w-full max-w-[320px] grid-cols-3 gap-3">
      {SWATCHES.map((s) => (
        <li key={s.name} className="flex flex-col gap-1.5">
          <span aria-hidden className={`h-12 rounded-[14px] shadow-[var(--shadow-card)] ${s.fill}`} />
          <span className="text-[12px] leading-4 text-fg-muted">{s.name}</span>
        </li>
      ))}
    </ul>
  );
}

const SIGNUPS = [
  { month: "Jun", value: 380 },
  { month: "Jul", value: 520 },
  { month: "Aug", value: 460 },
  { month: "Sep", value: 640 },
  { month: "Oct", value: 710 },
  { month: "Nov", value: 880 },
];

function ChartPreview() {
  return (
    <figure className="w-full max-w-[320px] rounded-[14px] bg-surface p-4 shadow-[var(--shadow-card)]">
      <figcaption className="text-[13px] leading-5 text-fg-muted">Signups per month</figcaption>
      <div role="img" aria-label="Signups grew from 380 in June to 880 in November, dipping once in August." className="mt-3 flex h-24 items-end gap-2">
        {SIGNUPS.map((s) => (
          <span key={s.month} className="flex-1 rounded-[4px] bg-[var(--series-1)]" style={{ height: `${(s.value / 900) * 100}%` }} />
        ))}
      </div>
      <div aria-hidden className="mt-2 flex gap-2">
        {SIGNUPS.map((s) => (
          <span key={s.month} className="flex-1 text-center text-[12px] leading-4 text-fg-subtle">
            {s.month}
          </span>
        ))}
      </div>
    </figure>
  );
}

function KeyboardPreview() {
  return (
    <div className="flex flex-col items-center gap-4">
      <div aria-hidden className="flex gap-2">
        {["Tab", "←", "→", "Esc"].map((key) => (
          <kbd key={key} className="grid h-10 min-w-10 place-items-center rounded-[6px] bg-surface px-3 font-sans text-[13px] text-fg shadow-[var(--shadow-btn-secondary)]">
            {key}
          </kbd>
        ))}
      </div>
      <p className="max-w-[260px] text-center text-[14px] leading-5 text-fg-muted">Tab in, arrow between items, Esc to close. Every control works from the keyboard.</p>
    </div>
  );
}

export default function FeatureTabsExample() {
  return (
    <FeatureTabs
      aria-label="Kiln features"
      panelHeight={260}
      items={[
        {
          id: "tokens",
          title: "Design tokens",
          icon: <Palette aria-hidden />,
          description: "One set of colour, radius and type tokens styles every component.",
          preview: <TokensPreview />,
        },
        {
          id: "charts",
          title: "Charts",
          icon: <ChartColumn aria-hidden />,
          description: "Bars, donuts and rings that use your data colours and animate in once.",
          preview: <ChartPreview />,
        },
        {
          id: "keyboard",
          title: "Keyboard first",
          icon: <Keyboard aria-hidden />,
          description: "Arrow keys, Home, End and Esc work the way people expect.",
          preview: <KeyboardPreview />,
        },
      ]}
    />
  );
}
