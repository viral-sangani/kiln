import { Marquee } from "@kiln/ui/porcelain";
import { Anchor, Gem, Hexagon, Leaf, Mountain, Sun, Waves } from "lucide-react";

/* Marquee: a strip of customer logos that scrolls on its own and pauses on hover, focus or the button. */
const CUSTOMERS = [
  { name: "Lumen Labs", icon: <Sun /> },
  { name: "Fernway", icon: <Leaf /> },
  { name: "Quartzline", icon: <Gem /> },
  { name: "Harbor & Co", icon: <Anchor /> },
  { name: "Hexwork", icon: <Hexagon /> },
  { name: "Tidewater", icon: <Waves /> },
  { name: "Summit Ridge", icon: <Mountain /> },
];

export default function MarqueeDemo() {
  return (
    <div className="flex w-full flex-col gap-3">
      <p className="text-center text-label text-ink-muted">Trusted by teams at</p>
      <Marquee label="Customer logos" duration={28}>
        {CUSTOMERS.map((c) => (
          <span key={c.name} className="flex items-center gap-2 text-body-lg font-medium text-ink-muted [&_svg]:size-5">
            {c.icon}
            {c.name}
          </span>
        ))}
      </Marquee>
    </div>
  );
}
