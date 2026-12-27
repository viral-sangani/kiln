"use client";

import { Button } from "@kiln/ui/porcelain";
import { useState } from "react";
import { AlertDialog } from "@kiln/ui/porcelain";
import { Badge } from "@kiln/ui/porcelain";
import { LogOut, Monitor, Smartphone } from "lucide-react";

/* Alert dialog: sign out of every other device. Confirming waits on the request, with a spinner on the button. */
const SESSIONS = [
  { id: "mac", device: "MacBook Pro", where: "Lisbon · This device", current: true },
  { id: "phone", device: "iPhone 16", where: "Lisbon · 2 hours ago", current: false },
  { id: "pc", device: "Windows PC", where: "Porto · 3 days ago", current: false },
];

export default function AlertDialogDemo() {
  const [sessions, setSessions] = useState(SESSIONS);
  const others = sessions.filter((s) => !s.current).length;
  return (
    <div className="w-full max-w-sm rounded-panel bg-panel p-4 shadow-resting">
      <ul className="flex flex-col gap-3">
        {sessions.map((s) => (
          <li key={s.id} className="flex items-center gap-3">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-tint text-ink-muted [&_svg]:size-4">{s.id === "phone" ? <Smartphone /> : <Monitor />}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-body font-medium text-ink">{s.device}</p>
              <p className="truncate text-label text-ink-muted">{s.where}</p>
            </div>
            {s.current && <Badge tone="success" size="sm">Active</Badge>}
          </li>
        ))}
      </ul>
      <div className="mt-4 flex items-center justify-between gap-3 border-t border-line-soft pt-4">
        <p aria-live="polite" className="text-label text-ink-muted">
          {others ? `${others} other ${others === 1 ? "device" : "devices"}` : "Signed out everywhere else."}
        </p>
        <AlertDialog
          trigger={
            <Button size="sm" variant="secondary" leadingIcon={<LogOut />}>
              Sign out others
            </Button>
          }
          tone="danger"
          title="Sign out of other devices?"
          description="You stay signed in here. Everywhere else needs your password again."
          confirmLabel="Sign out"
          cancelLabel="Stay signed in"
          onConfirm={() =>
            new Promise<void>((resolve) =>
              setTimeout(() => {
                setSessions((all) => all.filter((s) => s.current));
                resolve();
              }, 1200),
            )
          }
        />
      </div>
    </div>
  );
}
