import { useState } from "react";
import {
  Badge,
  Button,
  CommentThread,
  Dialog,
  EmptyState,
  Select,
  SegmentedControl,
  toast,
} from "@kilnui/react/porcelain";
import { Check, FileCheck2, GitBranch, History, MessageCircle, MessagesSquare } from "lucide-react";
import {
  direction,
  placements,
  type Changes,
  previewDesign,
  titleOf,
  templateDesign,
  themeName,
  type Project,
  type Device,
  type Thread,
} from "./data";
import { Devices, Live, ThemeChooser } from "./stage";

import { RequestPanel } from "./Agent";
import type { Commit } from "./client";

export { Handoff } from "./Handoff";

export function WorkingCopy({
  p,
  person,
  commit,
  update,
  device,
  setDevice,
  dark,
  handoff,
}: {
  p: Project;
  person: { id: string; name: string };
  commit: Commit;
  update: (v: Changes) => void;
  device: Device;
  setDevice: (v: Device) => void;
  dark: boolean;
  handoff: () => void;
}) {
  const [tab, setTab] = useState("comments");
  const [comparison, compare] = useState<number>();
  const previous = p.versions.find((v) => v.id === comparison);
  const [selected, select] = useState("");
  const [confirm, ask] = useState(false);
  const custom = direction(p, p.design.primary);
  const template = templateDesign(p, p.design);
  const areas = custom
    ? placements(p).map((x) => x.id)
    : [
        "Header",
        "Lead section",
        "Second section",
        ...(p.kind === "folio" && template.primary !== 1 && template.secondary !== 1 ? ["Holdings"] : []),
      ];
  const region = areas.includes(selected) ? selected : areas[custom ? 0 : 1];
  const thread = p.draftThreads[region] ?? { comments: [], resolved: false, at: device };
  function edit(changes: Partial<Thread>) {
    update({ draftThreads: { ...p.draftThreads, [region]: { ...thread, ...changes } } });
  }
  const open = Object.values(p.draftThreads).filter((t) => !t.resolved && t.comments.length > 0).length;
  const [saving, busy] = useState(false);
  const snap = async (approve: boolean) => {
    if (saving) return;
    busy(true);
    const ok = await commit({ action: "snapshot", dark, approve });
    busy(false);
    if (!ok) return;
    if (approve) {
      ask(false);
      handoff();
    } else {
      setTab("history");
      toast.success("Revision saved");
    }
  };
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="toolrow flex min-h-13 flex-wrap items-center justify-between gap-2 border-b border-line-soft bg-page px-4 py-2.5">
        <div className="flex items-center gap-2">
          <ThemeChooser value={p.design.theme} change={(theme) => update({ design: { ...p.design, theme } })} />
          <Devices value={device} change={setDevice} />
        </div>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="secondary"
            disabled={saving}
            onClick={() => snap(false)}
            leadingIcon={<GitBranch />}
          >
            Save revision
          </Button>
          <Button size="sm" leadingIcon={<Check />} onClick={() => ask(true)}>
            Approve
          </Button>
        </div>
      </div>
      <div className="review flex min-h-0 flex-1">
        <div className="canvas flex min-w-0 flex-1 flex-col p-4 sm:p-5">
          <h2 className="mx-auto mb-3 flex w-full max-w-[1040px] flex-wrap items-center justify-between gap-2 text-label font-medium">
            {titleOf(p)}
            {open > 0 && (
              <span className="flex items-center gap-1 text-caption font-normal text-ink-muted">
                <MessageCircle size={14} />
                {open} open
              </span>
            )}
          </h2>
          {custom?.note && (
            <p className="mx-auto mb-3 w-full max-w-[1040px] wrap-anywhere text-label text-ink-muted">
              {custom.note}
            </p>
          )}
          <div
            className={
              "grid min-h-0 flex-1 gap-3 " + (previous ? "grid-rows-2 xl:grid-cols-2 xl:grid-rows-1" : "")
            }
          >
            {previous && (
              <div className="flex min-h-0 flex-col gap-2">
                <Button size="xs" variant="secondary" onClick={() => compare(undefined)}>
                  Revision {previous.id} · Close comparison
                </Button>
                <Live
                  project={p}
                  design={previewDesign(previous.design)}
                  device={device}
                  className="min-h-0 flex-1"
                />
              </div>
            )}
            <Live
              project={p}
              design={p.design}
              device={device}
              target={region}
              onPin={(name) => {
                select(name);
                setTab("comments");
                if (window.innerWidth < 680)
                  document.getElementById("notes")?.scrollIntoView({ block: "nearest" });
              }}
              className="min-h-0 flex-1"
            />
          </div>
        </div>
        <aside
          id="notes"
          className="scroll flex w-[318px] shrink-0 flex-col gap-4 overflow-auto border-l border-line bg-page px-4 py-4"
        >
          <SegmentedControl
            aria-label="Review panel"
            fullWidth
            size="sm"
            options={[
              { value: "comments", label: "Comments", icon: <MessagesSquare /> },
              { value: "history", label: "History", icon: <History /> },
            ]}
            value={tab}
            onValueChange={setTab}
          />
          {tab === "comments" ? (
            <>
              <Select
                size="sm"
                label="Comment location"
                hideLabel
                options={areas.map((name, i) => ({ value: name, label: i + 1 + "  ·  " + name }))}
                value={region}
                onValueChange={select}
              />
              {custom && (
                <Button
                  size="xs"
                  variant="outline"
                  aria-pressed={p.frozen.includes(region)}
                  onClick={() =>
                    update({
                      frozen: p.frozen.includes(region)
                        ? p.frozen.filter((x) => x !== region)
                        : [...p.frozen, region],
                    })
                  }
                >
                  {p.frozen.includes(region) ? "Unlock section" : "Lock section"}
                </Button>
              )}
              <CommentThread
                key={region}
                headingLevel={3}
                title={thread.at === "mobile" ? "Phone" : "Desktop"}
                className="w-full min-w-0"
                comments={thread.comments}
                currentUser={person}
                resolved={thread.resolved}
                onResolvedChange={(resolved) => edit({ resolved })}
                onCommentsChange={(comments) => edit({ comments })}
                placeholder="Add a note"
                labels={{ empty: "No comments yet." }}
              />
              <div className="mt-auto grid gap-2 border-t border-line pt-4">
                <RequestPanel p={p} commit={commit} region={region} />
              </div>
            </>
          ) : (
            <div className="flex flex-col">
              {p.versions.length === 0 && <EmptyState size="sm" title="No revisions yet" />}
              {[...p.versions].reverse().map((v) => (
                <div key={v.id} className="border-b border-line-soft py-4">
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-body font-semibold">Revision {v.id}</strong>
                    {v.id === p.approved && <Badge tone="success">Approved</Badge>}
                  </div>
                  <p className="my-2 text-label text-ink-muted">
                    {titleOf(p, v.design)} · {themeName(v.design.theme)}
                  </p>
                  <Button size="xs" variant="ghost" onClick={() => compare(v.id)}>
                    Compare with draft
                  </Button>
                  <Button
                    size="xs"
                    variant="secondary"
                    onClick={async () => {
                      const saved = await commit({
                        action: "patch",
                        changes: {
                          design: previewDesign(v.design),
                          draftThreads: v.threads,
                          pick: [v.design.primary],
                        },
                      });
                      if (!saved) return;
                      compare(undefined);
                      select("");
                      setTab("comments");
                      toast.success("Revision " + v.id + " loaded as draft");
                    }}
                  >
                    Load as draft
                  </Button>
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>
      <Dialog
        open={confirm}
        title="Approve this design?"
        description="Approval saves this revision for handoff. Later edits stay in the draft."
        onOpenChange={ask}
        footer={
          <>
            <Button variant="ghost" onClick={() => ask(false)}>
              Cancel
            </Button>
            <Button leadingIcon={<FileCheck2 />} disabled={saving} onClick={() => snap(true)}>
              Approve and view code
            </Button>
          </>
        }
      >
        <p className="rounded-control bg-inset p-3 text-body">
          {p.name} / {titleOf(p)} · {themeName(p.design.theme)}
        </p>
        {open > 0 && (
          <p className="mt-3 text-label text-ink-muted">
            The handoff includes {open} open {open === 1 ? "thread" : "threads"}.
          </p>
        )}
      </Dialog>
    </div>
  );
}
