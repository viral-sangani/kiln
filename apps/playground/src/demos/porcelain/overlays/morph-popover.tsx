"use client";

import { Button, Input, MorphPopover, Switch } from "@kiln/ui/porcelain";
import { Check, ChevronDown, Link2 } from "lucide-react";
import { useState } from "react";

/* Morph popover: sharing a board from a toolbar button. */
export default function MorphPopoverDemo() {
  const [anyone, setAnyone] = useState(true);
  const [copied, setCopied] = useState(false);
  return (
    <MorphPopover trigger={<Button variant="secondary" trailingIcon={<ChevronDown />}>Share</Button>} title="Share this board" width={320}>
      <div className="grid gap-3">
        <Input aria-label="Board link" readOnly value="https://boards.example/r/field-notes" leadingIcon={<Link2 />} size="sm" />
        <Switch label="Anyone with the link can view" checked={anyone} onCheckedChange={setAnyone} />
        <Button size="sm" variant={copied ? "secondary" : "primary"} leadingIcon={copied ? <Check /> : undefined} onClick={() => setCopied(true)}>
          {copied ? "Link copied" : "Copy link"}
        </Button>
      </div>
    </MorphPopover>
  );
}
