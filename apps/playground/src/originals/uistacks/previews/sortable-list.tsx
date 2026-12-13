/* The same scene as Kiln's sortable-list demo, built from the UI Stacks original. */
import { Button } from "../components/actions/button";
import { SortableList, type SortableListItem } from "../components/data-display/sortable-list";
import { BadgeCheck, FileText, Handshake, Inbox, Trophy } from "lucide-react";
import { useState } from "react";

// ─── Sortable list ──────────────────────────────────────────────────────────────────────────────
const DEALS: Record<string, number> = { lead: 24, qualified: 16, proposal: 9, negotiation: 5, won: 3 };

const stageIcon = { size: 18, strokeWidth: 1.5 } as const;

const STAGES: SortableListItem[] = [
  { id: "lead", label: "Lead", description: "New sign-ups and inbound forms", leading: <Inbox {...stageIcon} />, trailing: "24 deals" },
  { id: "qualified", label: "Qualified", description: "Budget and timeline confirmed", leading: <BadgeCheck {...stageIcon} />, trailing: "16 deals" },
  { id: "proposal", label: "Proposal sent", description: "The quote is with the buyer", leading: <FileText {...stageIcon} />, trailing: "9 deals" },
  { id: "negotiation", label: "Negotiation", description: "Terms and redlines", leading: <Handshake {...stageIcon} />, trailing: "5 deals" },
  { id: "won", label: "Closed won", description: "Signed and handed to onboarding", leading: <Trophy {...stageIcon} />, trailing: "3 deals" },
];

export default function SortableListDemo() {
  const [stages, setStages] = useState(STAGES);
  const [removed, setRemoved] = useState<{ item: SortableListItem; index: number } | null>(null);
  const deals = stages.reduce((sum, s) => sum + DEALS[s.id], 0);

  const undo = () => {
    if (!removed) return;
    setStages((now) => [...now.slice(0, removed.index), removed.item, ...now.slice(removed.index)]);
    setRemoved(null);
  };

  return (
    <div className="flex w-full flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3 px-1">
        <p className="text-[14px] font-medium leading-5 text-fg">Pipeline stages</p>
        <p className="text-[13px] leading-5 tabular-nums text-fg-muted">
          {deals} deals in {stages.length} {stages.length === 1 ? "stage" : "stages"}
        </p>
      </div>
      <SortableList
        aria-label="Pipeline stages"
        items={stages}
        onItemsChange={setStages}
        removable
        // `stages` is still the list from before the removal here, so the index is where the row stood.
        onRemove={(item) => setRemoved({ item, index: stages.findIndex((s) => s.id === item.id) })}
        numbered
      />
      <div className="flex min-h-7 items-center justify-between gap-3 px-1">
        <p role="status" className="text-[13px] leading-5 text-fg-muted">
          {removed ? `Removed ${removed.item.textValue ?? String(removed.item.label)}.` : "Drag a handle, or focus it and press Space to move a stage."}
        </p>
        {removed ? (
          <Button size="xs" variant="secondary" onClick={undo}>
            Undo
          </Button>
        ) : (
          stages.length < STAGES.length && (
            <Button size="xs" variant="ghost" onClick={() => setStages(STAGES)}>
              Reset
            </Button>
          )
        )}
      </div>
    </div>
  );
}
