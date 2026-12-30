"use client";

import { useState } from "react";
import { Badge, Button, Drawer, IconButton } from "@kilnui/react/porcelain";
import { ClipboardList, LockKeyhole, Plug } from "lucide-react";
import { keyOf, letter, namesOf, themeName, type Project } from "./data";
import type { Commit } from "./client";
import { RequestPanel } from "./Agent";

export function Brief({
  p,
  commit,
  connect,
  connected,
}: {
  p: Project;
  commit: Commit;
  connect: () => void;
  connected: boolean;
}) {
  const [visible, show] = useState(false);
  const pending = p.task?.status === "waiting" || p.task?.status === "acknowledged" ? p.task : undefined;
  const selected = pending?.design ?? p.design;
  const threads =
    keyOf(selected) === keyOf(p.design) ? p.draftThreads : (p.notes[keyOf(selected)] ?? pending?.threads ?? {});
  const notes = Object.entries(threads).filter(([, t]) => t.comments.length && !t.resolved);
  const names = namesOf(p);
  return (
    <>
      <IconButton
        aria-label="Design brief"
        title="Design brief"
        size="sm"
        variant="ghost"
        onClick={() => show(true)}
      >
        <ClipboardList strokeWidth={1.65} />
      </IconButton>
      <Drawer open={visible} onOpenChange={show} title="Design brief" size="md">
        <div className="flex flex-col gap-5">
          <div className="grid gap-2">
            <div className="flex items-center justify-between gap-2">
              <h2 className="truncate text-lead font-semibold">{p.screen}</h2>
              <Badge>{themeName(selected.theme)}</Badge>
            </div>
            {(pending?.references ?? p.pick).map((i) => (
              <div key={i} className="flex items-center gap-2 text-body">
                <span className="rounded-chip bg-inset px-2 py-1 text-label font-medium">{letter(i)}</span>
                {names[i]}
              </div>
            ))}
            {!!(p.locks.length + p.frozen.length) && (
              <div className="flex items-center gap-2 text-label text-ink-muted">
                <LockKeyhole size={14} />
                {[...p.locks, ...p.frozen].join(", ")}
              </div>
            )}
          </div>
          {!!notes.length && (
            <div className="grid gap-3 border-t border-line-soft pt-4">
              <h3 className="text-body font-medium">Open feedback</h3>
              {notes.map(([id, thread]) => (
                <div key={id} className="grid gap-1">
                  <span className="text-caption text-ink-muted">
                    {id} · {thread.at === "mobile" ? "Phone" : "Desktop"}
                  </span>
                  {thread.comments
                    .filter((c) => !c.deleted)
                    .map((c) => (
                      <p key={c.id} className="wrap-anywhere text-label">
                        {c.body}
                      </p>
                    ))}
                </div>
              ))}
            </div>
          )}
          <RequestPanel p={p} commit={commit} showStatus />
          {!connected && (
            <Button
              variant="secondary"
              size="sm"
              leadingIcon={<Plug />}
              onClick={() => {
                show(false);
                connect();
              }}
            >
              Connect {p.agent === "Other MCP client" ? "agent" : p.agent}
            </Button>
          )}
        </div>
      </Drawer>
    </>
  );
}
