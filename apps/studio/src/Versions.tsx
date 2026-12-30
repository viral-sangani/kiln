"use client";
import { useState } from "react";
import { Button, Select, CopyButton } from "@kilnui/react/porcelain";
import { Download } from "lucide-react";
import { type Project, promptFor, titleOf, previewDesign } from "./data";
import { Live } from "./stage";
import { api, report } from "./client";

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

export function Versions({ p }: { p: Project }) {
  const [id, choose] = useState(p.approved ?? p.versions.at(-1)?.id);
  const snap = p.versions.find((v) => v.id === id);
  if (!snap) return null;
  async function save(revision: number) {
    try {
      const file = await api<{ filename: string; source: string }>("boards/" + p.key + "/handoff/" + revision);
      download(file.source, file.filename);
    } catch (error) {
      report(error);
    }
  }
  return (
    <div className="grid gap-4">
      <Select
        label="Version"
        hideLabel
        value={String(id)}
        onValueChange={(v) => choose(+v)}
        options={p.versions
          .slice()
          .reverse()
          .map((v) => ({ label: v.reason + " v" + v.id + " · " + titleOf(p, v.design), value: String(v.id) }))}
      />
      <Live project={p} design={previewDesign(snap.design)} className="h-[45dvh]" />
      {snap.reason === "Approved" && (
        <div className="flex flex-wrap gap-2">
          <Button size="sm" leadingIcon={<Download />} onClick={() => save(snap.id)}>
            Download code
          </Button>
          <CopyButton
            size="sm"
            variant="secondary"
            value={promptFor(p, snap)}
            label="Copy implementation brief"
          />
        </div>
      )}
    </div>
  );
}
