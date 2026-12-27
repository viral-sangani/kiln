import { Marquee } from "@kilnui/react/porcelain";
import { CloudMoon, Eye, Moon, Orbit, Satellite, Sunset, Wind } from "lucide-react";

/* Marquee: tonight's conditions on a strip that scrolls by itself and pauses on hover, on focus or with its button. */
const CONDITIONS = [
  { label: "Sunset 18:12", icon: <Sunset /> },
  { label: "Moon 31%, sets 22:40", icon: <Moon /> },
  { label: "Seeing 4 of 5", icon: <Eye /> },
  { label: "Cloud 8%", icon: <CloudMoon /> },
  { label: "Wind 9 km/h", icon: <Wind /> },
  { label: "ISS pass 21:47", icon: <Satellite /> },
  { label: "Jupiter high at 23:05", icon: <Orbit /> },
];

export default function MarqueeDemo() {
  return (
    <div className="flex w-full flex-col gap-3">
      <p className="text-center text-label text-ink-muted">Tonight at Kestrel Ridge</p>
      <Marquee label="Tonight's conditions" duration={32}>
        {CONDITIONS.map((c) => (
          <span key={c.label} className="flex items-center gap-2 text-body font-medium text-ink-muted [&_svg]:size-4">
            {c.icon}
            {c.label}
          </span>
        ))}
      </Marquee>
    </div>
  );
}
