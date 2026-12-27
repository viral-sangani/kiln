# Signature pad

Liquid Glass theme · Text entry · component · ported from Arc (MIT)

Sign with a mouse, pen or finger in smooth ink, or type your name instead, with undo, clear and PNG or SVG export.

```tsx
import { SignaturePad, signaturePadIsEmpty, signaturePadToSvg } from "@kilnui/react/glass";
```

Search words: e-signature, draw signature, sign here, canvas drawing, autograph, consent.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Button, SignaturePad, signaturePadIsEmpty, signaturePadToSvg, type SignaturePadValue } from "@kilnui/react/glass";
import { useState } from "react";

export default function SignaturePadDemo() {
  const [signature, setSignature] = useState<SignaturePadValue>({ kind: "drawn", strokes: [] });
  const [accepted, setAccepted] = useState<string | null>(null);
  const empty = signaturePadIsEmpty(signature);
  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <SignaturePad
        label="Customer signature"
        signer="Ines Duarte, repair R-4821"
        value={signature}
        onValueChange={(next) => {
          setSignature(next);
          setAccepted(null);
        }}
      />
      <div className="flex items-center justify-between gap-3">
        <p role="status" className="text-label text-ink-muted">
          {accepted ?? (empty ? "Sign to approve the €151.40 quote." : "Ready to approve.")}
        </p>
        <Button
          size="sm"
          disabled={empty}
          onClick={() => {
            const svg = signaturePadToSvg(signature);
            setAccepted(`Approved. A ${(new Blob([svg]).size / 1024).toFixed(1)} KB SVG is attached to the work order.`);
          }}
        >
          Approve quote
        </Button>
      </div>
    </div>
  );
}
```

## API

### SignaturePad

`SignaturePad(props: SignaturePadProps)`. Defaults: `label = "Signature"`, `defaultValue = EMPTY`, `hint = "Sign here"`, `inkWeight = "medium"`, `allowTyped = true`, `typeLabel = "Type your full name"`, `disabled = false`, `className = ""`.

```ts
export interface SignaturePadProps extends NativeDiv {
  /** Names the field and the drawing surface, e.g. "Signature" or "Tenant's signature". */
  label?: string;
  /** The signature: drawn strokes or a typed name. */
  value?: SignaturePadValue;
  /** The starting signature when uncontrolled. Defaults to an empty drawing. */
  defaultValue?: SignaturePadValue;
  /** Called after every stroke, undo, clear, typed letter or switch between Draw and Type. */
  onValueChange?: (value: SignaturePadValue) => void;
  /** Printed under the baseline, e.g. "Maya Okafor, tenant". */
  signer?: string;
  /** Rests on the baseline until the first stroke, e.g. "Sign here". */
  hint?: string;
  /** The nib: fine, medium or bold. Medium by default. */
  inkWeight?: SignaturePadInkWeight;
  /** Offer the Type tab, so people who cannot draw can sign by typing their name. On by default. */
  allowTyped?: boolean;
  /** The label of the typed name field, e.g. "Type your full name". */
  typeLabel?: string;
  /** Greys it out; it can't be signed and posts nothing. */
  disabled?: boolean;
  /** Posts the signature under this name with its form, as an SVG document (`signaturePadToSvg`); empty when unsigned. */
  name?: string;
  /** The id of its form, when it sits outside it. */
  form?: string;
  /** Stops the form from being sent until it is signed. */
  required?: boolean;
  /** Every word the pad writes itself, e.g. `{ draw: "Dessiner", type: "Saisir", clear: "Effacer la signature" }`. */
  labels?: Partial<SignaturePadLabels>;
  /** Classes for the wrapper. */
  className?: string;
}
```

### Also exported

```ts
/** True when nothing is drawn, or the typed name is blank. */
function signaturePadIsEmpty(value: SignaturePadValue | null | undefined)

/** The SVG path data of every stroke, in pad units (`signaturePadSize`). Fill it to draw the signature. */
function signaturePadToPath(strokes: SignaturePadStroke[])

/** A standalone SVG document of the signature, cropped to the ink, or "" when it is empty. */
function signaturePadToSvg(value: SignaturePadValue, options: SignaturePadExportOptions = {})

/** A transparent PNG of the signature as a data URL, cropped to the ink. Null when it is empty or the browser has no canvas. */
function signaturePadToDataUrl(value: SignaturePadValue, options: SignaturePadExportOptions = {}): string | null

/** The pad's coordinate space. Strokes are stored in it and scale with the pad at every width. */
const signaturePadSize = { width: 600, height: 260 } as const
```

### Types

```ts
/** A sampled point in pad units, with pen pressure from 0 to 1 (or -1 when the device reports none) and ms since the stroke began. */
export interface SignaturePadPoint {
  x: number;
  y: number;
  p: number;
  t: number;
}

export interface SignaturePadStroke {
  id: string;
  points: SignaturePadPoint[];
  /** The nib diameter in pad units. */
  size: number;
}

/** A drawn signature (its strokes) or a typed one (the name). */
export type SignaturePadValue = { kind: "drawn"; strokes: SignaturePadStroke[] } | { kind: "typed"; name: string };

export type SignaturePadInkWeight = "fine" | "medium" | "bold";

export interface SignaturePadExportOptions {
  /** The ink, any CSS colour, e.g. "#1f2328". SVG defaults to `currentColor`; PNG to the canvas default, black. */
  color?: string;
  /** The font family of a typed signature, e.g. "Georgia, serif". Defaults to the system serif. */
  font?: string;
  /** Pixels per pad unit for PNG, e.g. 3 for print. Defaults to 2. */
  scale?: number;
}

/** Every word SignaturePad writes itself. `{label}` is filled in. */
export interface SignaturePadLabels {
  /** "Signature: 2 strokes. Draw with a mouse, pen or finger, or use the Type tab.": the drawing surface's name. */
  pad: (pad: { label: string; strokes: number; canType: boolean }) => string;
  /** "Draw with a mouse, pen or finger.": under the drawing surface. */
  drawHint: string;
  /** "Undo" */
  undo: string;
  /** "Redo" */
  redo: string;
  /** "Clear signature" */
  clear: string;
  /** "How to sign: {label}": the Draw and Type tabs' name. */
  howToSign: string;
  /** "Draw": the tab. */
  draw: string;
  /** "Type": the tab. */
  type: string;

  // Announcements
  /** "Stroke added. 2 in the signature." */
  strokeAdded: (count: number) => string;
  /** "Undone" */
  undone: string;
  /** "Redone" */
  redone: string;
  /** "Signature cleared. Undo brings it back." */
  cleared: string;
  /** "Draw your signature": after a switch to Draw. */
  drawPrompt: string;
  /** "Type your name to sign": after a switch to Type. */
  typePrompt: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/text-entry/signature-pad. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/text-entry/signature-pad.tsx`.
