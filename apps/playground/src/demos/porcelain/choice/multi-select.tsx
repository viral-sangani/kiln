"use client";

import { useState } from "react";
import { MultiSelect, type MultiSelectGroup } from "@kilnui/react/porcelain";

/* Multi-select: which teams can comment on a document, capped at four. */
const SHARE_TEAMS: MultiSelectGroup[] = [
  {
    label: "Product",
    options: [
      { value: "design", label: "Design", description: "12 people" },
      { value: "research", label: "Research", description: "5 people", keywords: ["ux"] },
      { value: "pm", label: "Product management", description: "8 people", keywords: ["pm"] },
    ],
  },
  {
    label: "Engineering",
    options: [
      { value: "platform", label: "Platform", description: "21 people", keywords: ["infra"] },
      { value: "mobile", label: "Mobile", description: "9 people", keywords: ["ios", "android"] },
      { value: "security", label: "Security", description: "Ask an admin to add them", disabled: true },
    ],
  },
  {
    label: "Business",
    options: [
      { value: "sales", label: "Sales", description: "14 people" },
      { value: "support", label: "Support", description: "17 people" },
    ],
  },
];

export default function MultiSelectDemo() {
  const [teams, setTeams] = useState(["design", "research", "platform"]);
  return (
    <div className="w-full max-w-sm">
      <MultiSelect label="Share with" name="teams" options={SHARE_TEAMS} value={teams} onValueChange={setTeams} max={4} placeholder="Choose teams" hint="Everyone on these teams can comment." />
    </div>
  );
}
