import { ExpandableCard } from "@kilnui/react/porcelain";
import { HardDrive } from "lucide-react";

/* Expandable card: a storage summary that opens into its breakdown. */
const STORAGE = [
  { name: "Design files", size: "18.4 GB" },
  { name: "Recordings", size: "11.2 GB" },
  { name: "Exports", size: "4.6 GB" },
];

export default function ExpandableCardDemo() {
  return (
    <ExpandableCard title="Storage" description="34.2 of 50 GB used" icon={<HardDrive />} width={320} expandedWidth={380}>
      <ul className="flex flex-col gap-2">
        {STORAGE.map((item) => (
          <li key={item.name} className="flex items-center justify-between text-body leading-5">
            <span className="text-ink">{item.name}</span>
            <span className="tabular-nums text-ink-muted">{item.size}</span>
          </li>
        ))}
      </ul>
    </ExpandableCard>
  );
}
