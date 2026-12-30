import { useEffect, useRef, useState } from "react";
import {
  Badge,
  Button,
  CodeBlock,
  CopyButton,
  EmptyState,
  SegmentedControl,
  Select,
} from "@kilnui/react/porcelain";
import { Columns2, CodeXml, Download, Eye, ImagePlus, SquareArrowOutUpRight } from "lucide-react";
import { type Device, type Project, type Revision, previewDesign, promptFor, titleOf, themeName } from "./data";
import { Devices, Live } from "./stage";
import { api, report } from "./client";
import type { selectArtifact } from "../server/source";

type Artifact = NonNullable<ReturnType<typeof selectArtifact>>;
type Props = { p: Project; review: () => void };
type Preview = { p: Project; snap: Revision };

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

// A file is only referenced in this tab. Neither the filename nor its bytes enter the board.
function Screenshot({ file, clear }: { file: File; clear: () => void }) {
  const [url, set] = useState("");
  useEffect(() => {
    const src = URL.createObjectURL(file);
    set(src);
    return () => URL.revokeObjectURL(src);
  }, [file]);
  return (
    <div className="sheet scroll min-h-0 flex-1 overflow-auto bg-page">
      {url && (
        <img
          className="block h-auto w-full"
          alt="Local implementation"
          src={url}
          onError={() => {
            clear();
            report(Error("Could not open this image."));
          }}
        />
      )}
    </div>
  );
}

function Compare({ p, snap }: Preview) {
  const [device, setDevice] = useState<Device>("desktop");
  const [shots, set] = useState<Partial<Record<Device, File>>>({});
  const picker = useRef<HTMLInputElement>(null);
  const shot = shots[device];
  const clear = () => set((current) => ({ ...current, [device]: undefined }));
  return (
    <div className="flex h-full min-h-[460px] flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Devices value={device} change={setDevice} />
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={picker}
            hidden
            aria-label="Implementation screenshot"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 20 * 1024 * 1024) {
                report(Error("Choose a PNG, JPEG or WebP up to 20 MB."));
                return;
              }
              set((current) => ({ ...current, [device]: file }));
            }}
          />
          {shot && (
            <Button size="sm" variant="ghost" onClick={clear}>
              Remove
            </Button>
          )}
          <Button
            size="sm"
            variant="secondary"
            leadingIcon={<ImagePlus />}
            onClick={() => picker.current?.click()}
          >
            {shot ? "Replace screenshot" : "Choose screenshot"}
          </Button>
        </div>
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 min-[1120px]:grid-cols-2 max-[1119px]:min-h-[880px] max-[1119px]:grid-rows-2">
        <div className="flex min-h-0 min-w-0 flex-col gap-2">
          <h3 className="text-label font-medium">Approved · Revision {snap.id}</h3>
          <Live project={p} design={previewDesign(snap.design)} device={device} className="min-h-0 flex-1" />
        </div>
        <div className="flex min-h-0 min-w-0 flex-col gap-2">
          <h3 className="text-label font-medium">Implementation · {device === "desktop" ? "Desktop" : "Phone"}</h3>
          <div
            className={
              "mx-auto flex min-h-0 w-full flex-1 flex-col " +
              (device === "mobile" ? "max-w-[390px]" : "max-w-[1040px]")
            }
          >
            {shot ? (
              <Screenshot key={device} file={shot} clear={clear} />
            ) : (
              <div className="grid flex-1 place-items-center rounded-panel border border-dashed border-line bg-page px-5">
                <EmptyState
                  title="Compare a screenshot"
                  description="The image stays in this tab. Choose a PNG, JPEG or WebP."
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function loadFile(board: string, revision: number, part: string) {
  return api<Artifact>("boards/" + board + "/handoff/" + revision + "?part=" + encodeURIComponent(part));
}

function ApprovedFile({ p, snap, review, choose }: Props & Preview & { choose: (id: number) => void }) {
  const [tab, setTab] = useState("preview");
  const [part, select] = useState("screen");
  const [loaded, set] = useState<{ part: string; file: Artifact }>();
  const [failed, fail] = useState(false);
  const [retry, reload] = useState(0);
  useEffect(() => {
    let cancelled = false;
    fail(false);
    loadFile(p.key, snap.id, part)
      .then((file) => {
        if (!cancelled) set({ part, file });
      })
      .catch((error) => {
        if (!cancelled) {
          fail(true);
          report(error);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [p.key, snap.id, part, retry]);
  const file = loaded?.part === part ? loaded.file : undefined;
  const revisions = p.versions.filter((v) => v.reason === "Approved").reverse();
  const parts = loaded?.file.parts ?? [];
  const brief =
    part === "screen"
      ? promptFor(p, snap)
      : "Use kiln_handoff for board " +
        p.key +
        ", revision " +
        snap.id +
        ", part " +
        JSON.stringify(part) +
        ". Append the source chunks using next as start until null. Implement only this approved part in the existing project. Preserve the recorded tokens, dependencies and review notes. Compare desktop and phone screenshots before deployment. Wait for permission to deploy.";
  const state = failed ? (
    <Button size="sm" variant="secondary" onClick={() => reload(retry + 1)}>
      Reload approved file
    </Button>
  ) : (
    <span role="status" className="text-label text-ink-muted">
      Loading…
    </span>
  );
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="toolrow flex flex-wrap items-center justify-between gap-2 border-b border-line bg-panel px-4 py-3">
        <div className="flex items-center gap-2">
          <Badge tone="success" statusIcon>
            Approved
          </Badge>
          {revisions.length > 1 ? (
            <div className="w-40">
              <Select
                size="sm"
                label="Approved revision"
                hideLabel
                options={revisions.map((v) => ({
                  value: String(v.id),
                  label: "Revision " + v.id + (v.id === p.approved ? " · Latest" : ""),
                }))}
                value={String(snap.id)}
                onValueChange={(v) => choose(Number(v))}
              />
            </div>
          ) : (
            <span className="text-label font-medium">Revision {snap.id}</span>
          )}
        </div>
        <SegmentedControl
          size="sm"
          value={tab}
          onValueChange={setTab}
          aria-label="Handoff view"
          className="max-[480px]:[&_svg]:hidden"
          options={[
            { value: "preview", label: "Preview", icon: <Eye /> },
            { value: "code", label: "Source", icon: <CodeXml /> },
            { value: "compare", label: "Compare build", icon: <Columns2 /> },
          ]}
        />
      </div>
      <div className="review flex min-h-0 flex-1">
        <div
          className={
            (tab === "preview" ? "handoffcanvas " : "") +
            "canvas scroll min-h-0 min-w-0 flex-1 overflow-auto p-4 sm:p-5"
          }
        >
          {tab === "code" ? (
            file ? (
              <CodeBlock
                className="max-w-none!"
                code={file.source}
                language="tsx"
                title={file.filename}
                maxHeight={650}
                lineNumbers={false}
              />
            ) : (
              state
            )
          ) : tab === "preview" ? (
            <div className="handoff-grid grid h-full gap-4">
              {(["desktop", "mobile"] as const).map((size) => (
                <div key={size} className="flex min-h-0 min-w-0 flex-col gap-2">
                  <p className="text-label font-medium">{size === "mobile" ? "Phone" : "Desktop"}</p>
                  <Live project={p} design={previewDesign(snap.design)} device={size} className="min-h-0 flex-1" />
                </div>
              ))}
            </div>
          ) : (
            <Compare p={p} snap={snap} />
          )}
        </div>
        <aside className="scroll flex w-[300px] shrink-0 flex-col gap-4 overflow-auto border-l border-line bg-panel p-5">
          <h2 className="text-lead font-semibold">Implementation</h2>
          {parts.length > 1 && (
            <Select
              label="Export"
              size="sm"
              value={part}
              onValueChange={(v) => {
                select(v);
                setTab("code");
              }}
              options={parts.map((x) => ({
                value: x.id,
                label: x.label,
                description:
                  x.id === "screen"
                    ? undefined
                    : x.id.startsWith("section:")
                      ? "Section · " + x.id.slice(8)
                      : "Control",
              }))}
            />
          )}
          {file ? (
            <>
              <div className="grid gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  leadingIcon={<Download />}
                  onClick={() => download(file.source, file.filename)}
                >
                  {file.filename}
                </Button>
                <CopyButton value={brief} label="Copy handoff brief" variant="secondary" />
              </div>
              <dl className="grid gap-3 border-y border-line-soft py-4 text-label">
                {[
                  ["Layout", file.decisions?.layout ?? titleOf(p, snap.design)],
                  ["Theme", themeName(snap.design.theme)],
                  ["Kiln UI", snap.sdk],
                  ["Mode at approval", snap.dark ? "Dark" : "Light"],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-2">
                    <dt className="text-ink-muted">{k}</dt>
                    <dd className="min-w-0 text-end font-medium wrap-anywhere">{v}</dd>
                  </div>
                ))}
              </dl>
              {previewDesign(snap.design).theme !== snap.design.theme && (
                <p role="status" className="text-label text-ink-muted">
                  Retired theme. Preview uses Porcelain. The export preserves the approved theme.
                </p>
              )}
              {file.decisions?.note && <p className="wrap-anywhere text-label">{file.decisions.note}</p>}
              {!!file.notes?.length && (
                <details className="text-label">
                  <summary className="cursor-pointer font-medium">Open threads · {file.notes.length}</summary>
                  {file.notes.map((n) => (
                    <div key={n.region} className="mt-2 grid gap-1 rounded-control bg-inset p-3 wrap-anywhere">
                      <strong>
                        {n.region} · {n.at === "mobile" ? "Phone" : "Desktop"}
                      </strong>
                      {n.comments
                        .filter((c) => !c.deleted)
                        .map((c) => (
                          <p key={c.id}>{c.body}</p>
                        ))}
                    </div>
                  ))}
                </details>
              )}
              <details className="text-label">
                <summary className="cursor-pointer font-medium">Design details</summary>
                <pre
                  tabIndex={0}
                  aria-label="Design details"
                  className="scroll mt-2 max-h-60 overflow-auto rounded-control bg-inset p-3 text-caption leading-5 whitespace-pre-wrap wrap-anywhere"
                >
                  {JSON.stringify(
                    {
                      tokens: file.tokens,
                      decisions: file.decisions,
                      dependencies: file.dependencies,
                      sourceHash: file.sourceHash,
                    },
                    null,
                    2,
                  )}
                </pre>
              </details>
              <p className="text-label leading-5 text-ink-muted">{file.instructions}</p>
              <details className="text-label">
                <summary className="cursor-pointer font-medium">Handoff brief</summary>
                <pre
                  tabIndex={0}
                  aria-label="Handoff brief"
                  className="scroll max-h-40 overflow-auto rounded-control bg-inset p-3 text-caption leading-5 whitespace-pre-wrap wrap-anywhere"
                >
                  {brief}
                </pre>
              </details>
            </>
          ) : (
            tab !== "code" && state
          )}
          <Button size="sm" variant="ghost" trailingIcon={<SquareArrowOutUpRight />} onClick={review}>
            Return to draft
          </Button>
        </aside>
      </div>
    </div>
  );
}

export function Handoff({ p, review }: Props) {
  const [chosen, choose] = useState<{ board: string; revision: number }>();
  const snap = p.versions.find(
    (r) => r.reason === "Approved" && r.id === (chosen?.board === p.key ? chosen.revision : p.approved),
  );
  if (!snap)
    return (
      <div className="canvas grid min-h-0 flex-1 place-items-center p-6">
        <div className="w-full max-w-md rounded-panel bg-panel p-6 shadow-resting">
          <EmptyState title="No approved design" description="Approve a draft to get the React source.">
            <Button onClick={review} leadingIcon={<Eye />}>
              Review draft
            </Button>
          </EmptyState>
        </div>
      </div>
    );
  return (
    <ApprovedFile
      key={p.key + snap.id}
      p={p}
      snap={snap}
      review={review}
      choose={(revision) => choose({ board: p.key, revision })}
    />
  );
}
