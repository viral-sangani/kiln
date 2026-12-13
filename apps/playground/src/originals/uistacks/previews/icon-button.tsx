/* The same scene as Kiln's icon-button demo, built from the UI Stacks original. */
import { IconButton } from "../components/actions/icon-button";
import {
  Archive,
  Bold,
  Download,
  Ellipsis,
  Inbox,
  Italic,
  Plus,
  Reply,
  Share2,
  Star,
  Underline,
} from "lucide-react";
import { useState, type ReactNode } from "react";

type Mark = "bold" | "italic" | "underline";

const MARKS: { id: Mark; label: string; icon: ReactNode }[] = [
  { id: "bold", label: "Bold", icon: <Bold /> },
  { id: "italic", label: "Italic", icon: <Italic /> },
  { id: "underline", label: "Underline", icon: <Underline /> },
];

export default function IconButtonDemo() {
  const [note, setNote] = useState("Invoice INV-2041 from Juniper Labs");
  const [starred, setStarred] = useState(false);
  const [unread, setUnread] = useState(3);
  const [marks, setMarks] = useState<Record<Mark, boolean>>({ bold: true, italic: false, underline: false });

  return (
    <div className="flex flex-col items-center gap-5">
      {/* A mail toolbar: quiet ghost buttons, a pressed toggle and an unread dot. */}
      <div className="flex flex-col items-center gap-2">
        <div className="flex items-center gap-0.5 rounded-[14px] bg-surface p-1 shadow-[var(--shadow-card)]">
          <IconButton aria-label="Reply" onClick={() => setNote("Replying to Juniper Labs")}>
            <Reply />
          </IconButton>
          <IconButton aria-label="Archive" onClick={() => setNote("Archived. You’ll find it in All mail.")}>
            <Archive />
          </IconButton>
          <IconButton
            aria-label="Star"
            aria-pressed={starred}
            onClick={() => {
              setStarred(!starred);
              setNote(starred ? "Star removed" : "Starred");
            }}
          >
            <Star className={starred ? "fill-current" : undefined} />
          </IconButton>
          <span aria-hidden className="mx-1 h-5 w-px bg-border" />
          <IconButton
            aria-label={unread > 0 ? `Inbox, ${unread} unread` : "Inbox"}
            indicator={unread > 0}
            onClick={() => {
              setUnread(0);
              setNote("Inbox opened. You’re all caught up.");
            }}
          >
            <Inbox />
          </IconButton>
        </div>
        <p role="status" className="text-[12px] text-fg-muted">
          {note}
        </p>
      </div>

      {/* The four styles side by side. */}
      <div className="flex items-center gap-3">
        <IconButton variant="solid" aria-label="New invoice" onClick={() => setNote("New invoice started")}>
          <Plus />
        </IconButton>
        <IconButton variant="outline" aria-label="Share" onClick={() => setNote("Share link ready")}>
          <Share2 />
        </IconButton>
        <IconButton variant="soft" aria-label="Download PDF" onClick={() => setNote("INV-2041.pdf downloaded")}>
          <Download />
        </IconButton>
        <IconButton variant="ghost" aria-label="More actions" onClick={() => setNote("More actions")}>
          <Ellipsis />
        </IconButton>
      </div>

      {/* Square, small toggles for a formatting bar. */}
      <div role="group" aria-label="Text formatting" className="flex items-center gap-1">
        {MARKS.map((m) => (
          <IconButton
            key={m.id}
            shape="square"
            size="sm"
            variant={marks[m.id] ? "soft" : "ghost"}
            aria-label={m.label}
            aria-pressed={marks[m.id]}
            onClick={() => setMarks((all) => ({ ...all, [m.id]: !all[m.id] }))}
          >
            {m.icon}
          </IconButton>
        ))}
      </div>
    </div>
  );
}
