import { ExpandingButtonGroup, type ExpandingButtonGroupItem } from "@kiln/ui/porcelain";
import { Archive, Clock, Reply, Trash2 } from "lucide-react";

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const MESSAGE_ACTIONS: ExpandingButtonGroupItem[] = [
  { id: "reply", label: "Reply", icon: <Reply /> },
  { id: "archive", label: "Archive", icon: <Archive />, doneLabel: "Archived", onSelect: () => wait(500) },
  { id: "snooze", label: "Snooze", icon: <Clock />, doneLabel: "Snoozed" },
  { id: "delete", label: "Delete", icon: <Trash2 />, tone: "danger", doneLabel: "Deleted" },
];

export default function ExpandingButtonGroupDemo() {
  return <ExpandingButtonGroup aria-label="Message actions" items={MESSAGE_ACTIONS} />;
}
