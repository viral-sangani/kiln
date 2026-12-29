"use client";

import { SplitButton, type SplitButtonAction } from "@kilnui/react/porcelain";
import { CalendarPlus, FileDown, Mail, Printer, ShoppingBasket, Trash } from "lucide-react";
import { useState } from "react";

const icon20 = { size: 20, strokeWidth: 1.5 } as const;
const icon16 = { size: 16, strokeWidth: 1.75 } as const;

const PRINT_ACTIONS: SplitButtonAction[] = [
  { id: "pdf", label: "Save as PDF", icon: <FileDown {...icon20} />, shortcut: "⌘⇧P" },
  { id: "card", label: "Print as a recipe card", description: "4 × 6 in, one side", icon: <Printer {...icon20} /> },
  { id: "email", label: "Email a copy", description: "To yourself", icon: <Mail {...icon20} /> },
];

const PLAN_ACTIONS: SplitButtonAction[] = [
  { id: "list", label: "Add ingredients to list", icon: <ShoppingBasket {...icon20} /> },
  { id: "week", label: "Choose another day", icon: <CalendarPlus {...icon20} /> },
  { id: "remove", label: "Remove from plan", icon: <Trash {...icon20} />, destructive: true },
];

const OUTCOMES: Record<string, string> = {
  pdf: "Saved brown-butter-gnocchi.pdf",
  card: "Sent to the printer as a 4 × 6 card",
  email: "Recipe emailed to you",
  list: "7 ingredients added to your shopping list",
  week: "Pick a day for Brown butter gnocchi",
  remove: "Removed from Thursday",
};

export default function SplitButtonDemo() {
  const [status, setStatus] = useState("Brown butter gnocchi · planned for Thursday");
  return (
    <div className="group/split flex flex-col items-center gap-4">
      <div className="flex flex-wrap items-center justify-center gap-3">
        <SplitButton icon={<Printer {...icon20} />} actions={PRINT_ACTIONS} onClick={() => setStatus("Printing 2 pages")} onAction={(id) => setStatus(OUTCOMES[id])} menuLabel="Other ways to print" align="start">
          Print recipe
        </SplitButton>
        <SplitButton variant="secondary" size="sm" icon={<CalendarPlus {...icon16} />} actions={PLAN_ACTIONS} onClick={() => setStatus("Moved to tonight")} onAction={(id) => setStatus(OUTCOMES[id])} menuLabel="More plan options">
          Cook tonight
        </SplitButton>
      </div>
      <p role="status" className="text-label text-ink-muted group-has-[[aria-expanded=true]]/split:opacity-0">
        {status}
      </p>
    </div>
  );
}
