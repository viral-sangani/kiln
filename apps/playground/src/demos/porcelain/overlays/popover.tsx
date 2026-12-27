"use client";

import { Button, Input, Popover, Switch } from "@kilnui/react/porcelain";
import { Check, ChevronDown, Link2 } from "lucide-react";
import { useState } from "react";

/* Popover: sharing one photograph from the archive's record page. The panel is revealed from the corner nearest the button. */
const PHOTO = {
  title: "Harbour at dawn",
  plate: "Plate 1912-041",
  link: "https://archive.example/plates/1912-041",
};

export default function PopoverDemo() {
  const [fullSize, setFullSize] = useState(false);
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex w-full max-w-sm items-center gap-3 rounded-control bg-inset p-3">
      <div className="min-w-0 flex-1">
        <p className="truncate text-body font-medium text-ink">{PHOTO.title}</p>
        <p className="truncate text-label text-ink-muted">{PHOTO.plate} · Glass negative</p>
      </div>
      <Popover
        trigger={
          <Button size="sm" variant="secondary" trailingIcon={<ChevronDown />}>
            Share
          </Button>
        }
        title="Share this photograph"
        description="People with the link see the record and a preview."
        entrance="reveal"
        align="end"
        width={320}
        portal
        onOpenChange={(open) => open && setCopied(false)}
      >
        <div className="grid gap-3">
          <Input aria-label="Link to the record" readOnly value={PHOTO.link} leadingIcon={<Link2 />} size="sm" />
          <Switch label="Include the full-size scan" checked={fullSize} onCheckedChange={setFullSize} />
          <Button size="sm" variant={copied ? "secondary" : "primary"} leadingIcon={copied ? <Check /> : undefined} onClick={() => setCopied(true)}>
            {copied ? "Link copied" : "Copy link"}
          </Button>
        </div>
      </Popover>
    </div>
  );
}
