import {
  Badge,
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardMedia,
  CardStatus,
  CardTitle,
  IconButton,
} from "@kilnui/react/porcelain";
import { CreditCard, Layers, MoreHorizontal } from "lucide-react";

/* Card: a project board where two cards open a quick look with their milestones. */
const MILESTONES = {
  checkout: [
    { name: "Address autocomplete", due: "Dec 18", done: true },
    { name: "Saved payment methods", due: "Jan 9", done: false },
    { name: "One-page review step", due: "Jan 23", done: false },
  ],
  billing: [
    { name: "Move invoices to the new ledger", due: "Dec 20", done: true },
    { name: "Dual-run for one cycle", due: "Jan 31", done: false },
  ],
};

function MilestoneList({ items }: { items: { name: string; due: string; done: boolean }[] }) {
  return (
    <ul className="flex flex-col gap-2">
      {items.map((m) => (
        <li key={m.name} className="flex items-center justify-between gap-3 text-body leading-5">
          <span className={m.done ? "text-ink-muted line-through" : "text-ink"}>{m.name}</span>
          <span className="shrink-0 text-label tabular-nums text-ink-muted">{m.due}</span>
        </li>
      ))}
    </ul>
  );
}

export default function CardDemo() {
  return (
    <div className="grid w-full gap-4 sm:grid-cols-3">
      <Card details={<MilestoneList items={MILESTONES.checkout} />}>
        <CardMedia className="h-28">
          <div className="flex items-center justify-center bg-inset">
            <CreditCard aria-hidden className="size-8 text-ink-muted" />
          </div>
        </CardMedia>
        <CardHeader>
          <CardTitle>Checkout redesign</CardTitle>
          <CardDescription>Spring release · 3 milestones</CardDescription>
        </CardHeader>
        <CardFooter>
          <Badge tone="success" dot>On track</Badge>
          <CardStatus>Updated 2 min ago</CardStatus>
        </CardFooter>
      </Card>
      <Card details={<MilestoneList items={MILESTONES.billing} />}>
        <CardMedia className="h-28">
          <div className="flex items-center justify-center bg-inset">
            <Layers aria-hidden className="size-8 text-ink-muted" />
          </div>
        </CardMedia>
        <CardHeader>
          <CardTitle>Billing migration</CardTitle>
          <CardDescription>Finance · 2 milestones</CardDescription>
        </CardHeader>
        <CardFooter>
          <Badge tone="warning" dot>At risk</Badge>
          <CardStatus>Updated today</CardStatus>
        </CardFooter>
      </Card>
      <Card variant="outlined">
        <CardHeader>
          <CardTitle>Usage reports</CardTitle>
          <CardDescription>Analytics · paused until Q2</CardDescription>
          <CardAction>
            <IconButton aria-label="More actions for Usage reports" variant="ghost" size="xs">
              <MoreHorizontal />
            </IconButton>
          </CardAction>
        </CardHeader>
        <CardContent>
          <p className="text-body leading-5 text-ink-muted">Waiting on the new events pipeline before work picks up again.</p>
        </CardContent>
      </Card>
    </div>
  );
}
