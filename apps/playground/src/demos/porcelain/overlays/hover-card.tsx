import { HoverCard, HoverCardProfile } from "@kiln/ui/porcelain";
import { MapPin, Star } from "lucide-react";

/* Hover card: previews of a person and of a repository, from links that still go to the full pages. */
export default function HoverCardDemo() {
  return (
    <p className="max-w-md text-body leading-6 text-ink">
      Approved by{" "}
      <HoverCard
        content={
          <HoverCardProfile
            name="Ines Okafor"
            role="Product designer, Payments"
            bio="Leads the checkout redesign. Ask her about the refund flows."
            stats={[
              { label: "Reviews", value: 128 },
              { label: "Projects", value: 9 },
            ]}
            meta={
              <>
                <MapPin aria-hidden /> Lisbon · 14:20 local time
              </>
            }
          />
        }
      >
        <a href="#people/ines-okafor" className="font-medium text-signal-ink underline-offset-2 outline-none hover:underline focus-visible:rounded-mini focus-visible:ring-2 focus-visible:ring-signal">
          @ines.okafor
        </a>
      </HoverCard>{" "}
      after the tests in{" "}
      <HoverCard
        side="top"
        content={
          <div className="grid gap-2">
            <p className="text-body font-medium text-ink">northwind/ledger</p>
            <p className="text-label leading-5 text-ink-muted">Double-entry accounting for small teams, with bank sync and monthly closes.</p>
            <p className="flex items-center gap-3 text-caption text-ink-muted">
              <span>TypeScript</span>
              <span className="flex items-center gap-1">
                <Star aria-hidden size={12} /> 2.4k
              </span>
              <span>Updated 3 days ago</span>
            </p>
          </div>
        }
      >
        <a href="#repos/northwind-ledger" className="font-medium text-signal-ink underline-offset-2 outline-none hover:underline focus-visible:rounded-mini focus-visible:ring-2 focus-visible:ring-signal">
          northwind/ledger
        </a>
      </HoverCard>{" "}
      passed.
    </p>
  );
}
