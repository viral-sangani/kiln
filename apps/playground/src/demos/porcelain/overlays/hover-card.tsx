import { HoverCard, HoverCardProfile } from "@kilnui/react/porcelain";
import { Clock, Images } from "lucide-react";

/* Hover card: previews of a cataloguer and of a collection in a photograph's caption, from links that still go to
   their full pages. */
const LINK =
  "font-medium text-signal-ink underline-offset-2 outline-none hover:underline focus-visible:rounded-mini focus-visible:ring-2 focus-visible:ring-signal";

export default function HoverCardDemo() {
  return (
    <p className="max-w-md text-body leading-6 text-ink">
      Catalogued by{" "}
      <HoverCard
        content={
          <HoverCardProfile
            name="Rachel Okoro"
            role="Assistant curator, Photographs"
            bio="Numbers and captions the glass negatives. Ask her about the Marsh plates."
            stats={[
              { label: "Records", value: "4,210" },
              { label: "This month", value: 86 },
            ]}
            meta={
              <>
                <Clock aria-hidden /> In the reading room until 16:00
              </>
            }
          />
        }
      >
        <a href="#people/rachel-okoro" className={LINK}>
          Rachel Okoro
        </a>
      </HoverCard>{" "}
      from the{" "}
      <HoverCard
        side="top"
        content={
          <div className="grid gap-2">
            <p className="text-body font-medium text-ink">The Marsh gift</p>
            <p className="text-label leading-5 text-ink-muted">Glass negatives by Edith Marsh and her assistant, given by the family in 1974.</p>
            <p className="flex items-center gap-3 text-caption text-ink-muted">
              <span className="flex items-center gap-1">
                <Images aria-hidden size={12} /> 1,140 plates
              </span>
              <span>1904–1951</span>
              <span>92% scanned</span>
            </p>
          </div>
        }
      >
        <a href="#collections/marsh-gift" className={`${LINK} whitespace-nowrap`}>
          Marsh gift
        </a>
      </HoverCard>
      .
    </p>
  );
}
