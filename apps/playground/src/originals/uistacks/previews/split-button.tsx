/* The same scene as Kiln's split-button demo, built from the UI Stacks original. */
import { SplitButton, type SplitButtonAction } from "../components/actions/split-button";
import { CalendarClock, Check, Download, FileDown, FileText, Mail, Send, Trash } from "lucide-react";
import { useState } from "react";

const icon20 = { size: 20, strokeWidth: 1.5 } as const;

const icon16 = { size: 16, strokeWidth: 1.75 } as const;

const INVOICE_ACTIONS: SplitButtonAction[] = [
  { id: "schedule", label: "Schedule send", description: "Tomorrow at 9:00 AM", icon: <CalendarClock {...icon20} /> },
  { id: "pdf", label: "Download PDF", icon: <FileDown {...icon20} />, shortcut: "⌘D" },
  { id: "paid", label: "Mark as paid", icon: <Check {...icon20} /> },
  { id: "void", label: "Void invoice", icon: <Trash {...icon20} />, destructive: true },
];

const EXPORT_ACTIONS: SplitButtonAction[] = [
  { id: "pdf", label: "Export as PDF", icon: <FileText {...icon20} /> },
  { id: "json", label: "Export as JSON", icon: <FileDown {...icon20} /> },
  { id: "email", label: "Email the export", description: "To priya.raman@example.com", icon: <Mail {...icon20} /> },
];

const OUTCOMES: Record<string, string> = {
  schedule: "INV-2041 will go out tomorrow at 9:00 AM",
  "invoice:pdf": "INV-2041.pdf downloaded",
  paid: "INV-2041 marked as paid: $1,240.00",
  void: "INV-2041 voided",
  "export:pdf": "38 invoices exported as PDF",
  json: "38 invoices exported as JSON",
  email: "Export emailed to priya.raman@example.com",
};

export default function SplitButtonDemo() {
  const [status, setStatus] = useState("INV-2041 · $1,240.00 · Draft");
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex flex-wrap items-center justify-center gap-3">
        <SplitButton
          icon={<Send {...icon20} />}
          actions={INVOICE_ACTIONS}
          onClick={() => setStatus("INV-2041 sent to Juniper Labs")}
          onAction={(id) => setStatus(OUTCOMES[id === "pdf" ? "invoice:pdf" : id])}
          menuLabel="More ways to send"
          align="start"
        >
          Send invoice
        </SplitButton>
        <SplitButton
          variant="secondary"
          size="sm"
          icon={<Download {...icon16} />}
          actions={EXPORT_ACTIONS}
          onClick={() => setStatus("38 invoices exported as CSV")}
          onAction={(id) => setStatus(OUTCOMES[id === "pdf" ? "export:pdf" : id])}
          menuLabel="Other export formats"
        >
          Export CSV
        </SplitButton>
      </div>
      <p role="status" className="text-[13px] text-fg-muted">
        {status}
      </p>
    </div>
  );
}
