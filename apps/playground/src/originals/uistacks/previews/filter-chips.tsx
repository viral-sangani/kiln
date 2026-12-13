/* The same scene as Kiln's filter-chips demo, built from the UI Stacks original.
 * Left out, as the original has no equivalent: folding chips behind "+2 more". */
import { FilterChips, type FilterChipOption } from "../components/choice/filter-chips";
import { useState } from "react";

/* Filter chips: stage chips (several at once) and owner chips (one at a time)
   narrowing a deal pipeline. */
type Owner = "me" | "team" | "none";

const STAGES: { value: string; label: string; deals: Record<Owner, number> }[] = [
  { value: "lead", label: "Lead", deals: { me: 12, team: 23, none: 13 } },
  { value: "qualified", label: "Qualified", deals: { me: 9, team: 17, none: 5 } },
  { value: "proposal", label: "Proposal", deals: { me: 5, team: 8, none: 1 } },
  { value: "negotiation", label: "Negotiation", deals: { me: 3, team: 4, none: 0 } },
  { value: "won", label: "Won", deals: { me: 4, team: 5, none: 0 } },
];

const OWNERS: FilterChipOption[] = [
  { value: "me", label: "Me" },
  { value: "team", label: "Teammates" },
  { value: "none", label: "Unassigned" },
];

export default function FilterChipsDemo() {
  const [stages, setStages] = useState<string[]>(["qualified", "proposal"]);
  const [owner, setOwner] = useState<string[]>([]);
  const dealsFor = (deals: Record<Owner, number>) => (owner.length > 0 ? deals[owner[0] as Owner] : deals.me + deals.team + deals.none);
  const options: FilterChipOption[] = STAGES.map((s) => ({ value: s.value, label: s.label, count: dealsFor(s.deals) }));
  const shown = options.filter((o) => stages.length === 0 || stages.includes(o.value)).reduce((sum, o) => sum + (o.count ?? 0), 0);
  return (
    <div className="flex w-full flex-col gap-3">
      <FilterChips aria-label="Filter deals by stage" options={options} value={stages} onValueChange={setStages} />
      <FilterChips
        aria-label="Filter deals by owner"
        multiple={false}
        all="Any owner"
        clearLabel={false}
        size="sm"
        options={OWNERS}
        value={owner}
        onValueChange={setOwner}
      />
      <p aria-live="polite" className="text-[13px] text-fg-muted">
        Showing <span className="font-medium tabular-nums text-fg">{shown}</span> {shown === 1 ? "deal" : "deals"}
      </p>
    </div>
  );
}
