"use client";

import { Button } from "@kiln/ui/porcelain";
import { useState } from "react";
import {
  SignaturePad,
  signaturePadIsEmpty,
  signaturePadToSvg,
  type SignaturePadValue,
} from "@kiln/ui/porcelain";

export default function SignaturePadDemo() {
  const [signature, setSignature] = useState<SignaturePadValue>({ kind: "drawn", strokes: [] });
  const [accepted, setAccepted] = useState<string | null>(null);
  const empty = signaturePadIsEmpty(signature);
  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <SignaturePad
        label="Tenant signature"
        signer="Jordan Avery, tenant"
        value={signature}
        onValueChange={(next) => {
          setSignature(next);
          setAccepted(null);
        }}
      />
      <div className="flex items-center justify-between gap-3">
        <p role="status" className="text-label text-ink-muted">
          {accepted ?? (empty ? "Sign to accept the lease." : "Ready to accept.")}
        </p>
        <Button
          size="sm"
          disabled={empty}
          onClick={() => {
            const svg = signaturePadToSvg(signature);
            setAccepted(`Accepted. A ${(new Blob([svg]).size / 1024).toFixed(1)} KB SVG is ready to attach.`);
          }}
        >
          Accept lease
        </Button>
      </div>
    </div>
  );
}
