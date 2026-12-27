"use client";

import { Button, ExpandableControl, ExpandableControlChip } from "@kiln/ui/porcelain";
import { Bell, X } from "lucide-react";
import { useState } from "react";

const TAGS = ["Design", "Research", "Q3 launch"];

export default function ExpandableControlDemo() {
  const [tags, setTags] = useState(TAGS);
  return (
    <div className="flex flex-col items-center gap-4">
      <ExpandableControl icon={<Bell />} label="Notifications" defaultPressed />
      <div className="flex flex-wrap items-center justify-center gap-2">
        {tags.map((tag) => (
          <ExpandableControlChip key={tag} label={tag} actionIcon={<X />} actionLabel={`Remove ${tag}`} onAction={() => setTags((all) => all.filter((t) => t !== tag))} />
        ))}
        {tags.length === 0 && (
          <Button size="sm" variant="ghost" onClick={() => setTags(TAGS)}>
            Restore tags
          </Button>
        )}
      </div>
    </div>
  );
}
