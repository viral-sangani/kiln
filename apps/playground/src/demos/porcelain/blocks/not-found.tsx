"use client";

import { NotFound, type NotFoundVariant } from "@kilnui/react/porcelain/blocks";
import { SegmentedControl } from "@kilnui/react/porcelain";
import { useState } from "react";

// ─── Not found ──────────────────────────────────────────────────────────────────────────────────
const NOT_FOUND_VARIANTS: { value: NotFoundVariant; label: string }[] = [
  { value: "glitch", label: "Glitch" },
  { value: "magnetic", label: "Magnetic" },
  { value: "spotlight", label: "Spotlight" },
  { value: "stacked", label: "Stacked" },
  { value: "terminal", label: "Terminal" },
];

export default function NotFoundDemo() {
  const [variant, setVariant] = useState<NotFoundVariant>("glitch");
  return (
    <div className="@container flex w-full flex-col items-center gap-4">
      <div className="max-w-full overflow-x-auto p-1">
        <div className="mx-auto w-max">
          <SegmentedControl
            size="sm"
            aria-label="Not found style"
            className="@max-sm:[&_[role=radio]]:px-1"
            options={NOT_FOUND_VARIANTS}
            value={variant}
            onValueChange={(value) => setVariant(value as NotFoundVariant)}
          />
        </div>
      </div>
      {/* The key replays the entrance (the scramble, the typing) when the style changes. */}
      <NotFound
        key={variant}
        variant={variant}
        path="/guides/tide-tables"
        cwd="~/harbor"
        secondaryAction={{ label: "Search the docs", href: "#docs" }}
      />
    </div>
  );
}
