"use client";

import { ConfirmButton } from "@kiln/ui/porcelain";
import { Trash2 } from "lucide-react";
import { useState } from "react";

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export default function ConfirmButtonDemo() {
  const [files, setFiles] = useState(["Brand guide.fig", "Launch notes.md"]);
  return (
    <div className="flex flex-col items-center gap-4">
      <ConfirmButton label="Delete project" icon={<Trash2 />} prompt="Delete Northwind?" onConfirm={() => wait(1200)} onUndo={() => wait(600)} />
      <ConfirmButton label="Revoke access" prompt="Revoke Ada’s access?" confirmLabel="Revoke" pendingLabel="Revoking" doneLabel="Revoked" confirmMode="hold" tone="neutral" />
      <ul className="flex w-64 flex-col gap-1">
        {files.map((file) => (
          <li key={file} className="flex h-11 items-center justify-between rounded-control bg-panel ps-3 pe-1 text-body text-ink shadow-control">
            {file}
            <ConfirmButton compact label={`Delete ${file}`} prompt={`Delete ${file}?`} onConfirm={() => wait(700).then(() => setFiles((all) => all.filter((f) => f !== file)))} />
          </li>
        ))}
      </ul>
    </div>
  );
}
