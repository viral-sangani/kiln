import { useEffect, useState } from "react";
import {
  Badge,
  Button,
  CodeBlock,
  CommentThread,
  CopyButton,
  Dialog,
  EmptyState,
  Select,
  SegmentedControl,
  toast,
} from "@kilnui/react/porcelain";
import {
  Check,
  CheckCheck,
  CodeXml,
  Download,
  Eye,
  FileCheck2,
  GitBranch,
  History,
  MessageCircle,
  MessagesSquare,
  SquareArrowOutUpRight,
} from "lucide-react";
import {
  direction,
  placements,
  type Changes,
  previewDesign,
  promptFor,
  titleOf,
  themeName,
  type Project,
  type Device,
  type Thread,
} from "./data";
import { Devices, Live, ThemeChooser } from "./stage";

import { RequestPanel } from "./Agent";
import { api, report, type Commit } from "./client";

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
  const areas = custom
    ? placements(p).map((x) => x.id)
    : [
        "Header",
        "Lead section",
        "Second section",
        ...(p.kind === "folio" && p.design.primary !== 1 && p.design.secondary !== 1 ? ["Holdings"] : []),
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
            className={"grid min-h-0 flex-1 gap-3 " + (previous ? "grid-rows-2 xl:grid-cols-2 xl:grid-rows-1" : "")}
          >
            {previous && (
              <div className="flex min-h-0 flex-col gap-2">
                <Button size="xs" variant="secondary" onClick={() => compare(undefined)}>
                  Revision {previous.id} · Close comparison
                </Button>
                <Live project={p} design={previewDesign(previous.design)} device={device} className="min-h-0 flex-1" />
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
                if (window.innerWidth < 680) document.getElementById("notes")?.scrollIntoView({ block: "nearest" });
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
                <RequestPanel p={p} commit={commit} />
              </div>
            </>
          ) : (
            <div className="flex flex-col">
              {p.versions.length === 0 && (
                <EmptyState size="sm" title="No revisions yet" />
              )}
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
                        changes: { design: previewDesign(v.design), draftThreads: v.threads, pick: [v.design.primary] },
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

function download(value: string, name: string) {
  const url = URL.createObjectURL(new Blob([value], { type: "text/plain;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function Handoff({ p, review }: { p: Project; review: () => void }) {
  const [tab, setTab] = useState("preview");
  const snap = p.versions.find((r) => r.id === p.approved);
  const [artifact, set] = useState<{
    source: string;
    revision: number;
    filename: string;
    board: string;
    instructions: string;
  }>();
  const [retry, load] = useState(0);
  useEffect(() => {
    let cancelled = false;
    if (snap)
      api<NonNullable<typeof artifact>>("boards/" + p.key + "/handoff/" + snap.id)
        .then((a) => {
          if (!cancelled) set(a);
        })
        .catch(report);
    return () => {
      cancelled = true;
    };
  }, [p.key, snap?.id, retry]);
  if (!snap)
    return (
      <div className="canvas grid min-h-0 flex-1 place-items-center p-6">
        <div className="w-full max-w-md rounded-panel bg-panel p-6 shadow-resting">
          <EmptyState
            title="No approved design"
            description="Approve a draft to get the React source."
          >
            <Button onClick={review} leadingIcon={<Eye />}>
              Review draft
            </Button>
          </EmptyState>
        </div>
      </div>
    );
  if (artifact?.revision !== snap.id || artifact.board !== p.key)
    return (
      <div className="m-auto">
        <Button variant="ghost" onClick={() => load(retry + 1)}>
          Reload approved file
        </Button>
      </div>
    );
  const code = artifact.source,
    name = artifact.filename;
  const brief = promptFor(p, snap);
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="toolrow flex flex-wrap items-center justify-between gap-2 border-b border-line bg-panel px-4 py-3">
        <div className="flex items-center gap-2">
          <Badge tone="success" statusIcon>
            Approved
          </Badge>
          <span className="text-label font-medium">Revision {snap.id}</span>
        </div>
        <SegmentedControl
          size="sm"
          value={tab}
          onValueChange={setTab}
          aria-label="Handoff view"
          options={[
            { value: "preview", label: "Preview", icon: <Eye /> },
            { value: "code", label: "Source", icon: <CodeXml /> },
          ]}
        />
      </div>
      <div className="review flex min-h-0 flex-1">
        <div className="handoffcanvas canvas scroll min-h-0 min-w-0 flex-1 overflow-auto p-4 sm:p-5">
          {tab === "code" ? (
            <CodeBlock
              className="max-w-none!"
              code={code}
              language="tsx"
              title={name}
              maxHeight={650}
              lineNumbers={false}
            />
          ) : (
            <div className="handoff-grid grid h-full gap-4">
              {(["desktop", "mobile"] as const).map((size) => (
                <div key={size} className="flex min-h-0 min-w-0 flex-col gap-2">
                  <p className="text-label font-medium">{size === "mobile" ? "Phone" : "Desktop"}</p>
                  <Live project={p} design={previewDesign(snap.design)} device={size} className="min-h-0 flex-1" />
                </div>
              ))}
            </div>
          )}
        </div>
        <aside className="scroll flex w-[288px] shrink-0 flex-col gap-4 overflow-auto border-l border-line bg-panel p-5">
          <h2 className="flex items-center gap-2 text-lead font-semibold">
            <CheckCheck size={18} />
            Implementation
          </h2>
          <dl className="grid gap-3 border-y border-line-soft py-4 text-label">
            {[
              ["Layout", titleOf(p, snap.design)],
              ["Theme", themeName(snap.design.theme)],
              ["Kiln UI", snap.sdk],
              ["Mode at approval", snap.dark ? "Dark" : "Light"],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-2">
                <dt className="text-ink-muted">{k}</dt>
                <dd className="text-end font-medium">{v}</dd>
              </div>
            ))}
          </dl>
          <Button size="sm" variant="secondary" leadingIcon={<Download />} onClick={() => download(code, name)}>
            {name}
          </Button>
          <p className="text-label leading-5 text-ink-muted">{artifact.instructions}</p>
          <p className="mt-1 text-body font-semibold">{p.agent}</p>
          <pre
            tabIndex={0}
            aria-label="Handoff brief"
            className="scroll max-h-40 overflow-auto rounded-control bg-inset p-3 text-caption leading-5 whitespace-pre-wrap"
          >
            {brief}
          </pre>
          <CopyButton value={brief} label="Copy handoff brief" variant="secondary" />
          <Button size="sm" variant="ghost" trailingIcon={<SquareArrowOutUpRight />} onClick={review}>
            Return to draft
          </Button>
        </aside>
      </div>
    </div>
  );
}
