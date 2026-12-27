"use client";

import { useState } from "react";
import { ToggleGroup, ToggleGroupItem } from "@kilnui/react/porcelain";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Italic,
  MessageSquare,
  PenLine,
  Strikethrough,
  Underline,
} from "lucide-react";

/* Toggle group: a comment editor's toolbar, with styles that combine, one alignment at a time, and a view filter
   whose items carry icons and labels. */
type TextStyle = "bold" | "italic" | "underline" | "strike";

export default function ToggleGroupDemo() {
  const [styles, setStyles] = useState<string[]>(["bold"]);
  const [align, setAlign] = useState("left");
  const [show, setShow] = useState<string[]>(["comments"]);
  const on = (s: TextStyle) => styles.includes(s);
  const decoration = [on("underline") && "underline", on("strike") && "line-through"].filter(Boolean).join(" ") || "none";
  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <ToggleGroup type="multiple" aria-label="Text style" size="sm" value={styles} onValueChange={setStyles}>
          <ToggleGroupItem value="bold" label="Bold">
            <Bold />
          </ToggleGroupItem>
          <ToggleGroupItem value="italic" label="Italic">
            <Italic />
          </ToggleGroupItem>
          <ToggleGroupItem value="underline" label="Underline">
            <Underline />
          </ToggleGroupItem>
          <ToggleGroupItem value="strike" label="Strikethrough">
            <Strikethrough />
          </ToggleGroupItem>
        </ToggleGroup>
        <ToggleGroup type="single" aria-label="Alignment" size="sm" deselectable={false} value={align} onValueChange={setAlign}>
          <ToggleGroupItem value="left" label="Align left">
            <AlignLeft />
          </ToggleGroupItem>
          <ToggleGroupItem value="center" label="Align center">
            <AlignCenter />
          </ToggleGroupItem>
          <ToggleGroupItem value="right" label="Align right">
            <AlignRight />
          </ToggleGroupItem>
        </ToggleGroup>
      </div>
      <p
        className="rounded-control bg-inset px-3 py-2.5 text-body text-ink"
        style={{ fontWeight: on("bold") ? 600 : 400, fontStyle: on("italic") ? "italic" : "normal", textDecorationLine: decoration, textAlign: align as "left" | "center" | "right" }}
      >
        Ship the onboarding checklist on Thursday.
      </p>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
        <span className="text-label text-ink-muted">Show in margin</span>
        <ToggleGroup type="multiple" aria-label="Show in margin" value={show} onValueChange={setShow}>
          <ToggleGroupItem value="comments">
            <MessageSquare /> Comments
          </ToggleGroupItem>
          <ToggleGroupItem value="suggestions">
            <PenLine /> Suggestions
          </ToggleGroupItem>
        </ToggleGroup>
      </div>
    </div>
  );
}
