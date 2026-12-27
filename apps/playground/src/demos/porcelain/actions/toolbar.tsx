"use client";

import { useEffect, useState } from "react";
import { Toolbar, type ToolbarItem } from "@kilnui/react/porcelain";
import { Check, ChefHat, EyeOff, Flag, Link, Redo2, Reply, Undo2, Bookmark } from "lucide-react";

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const STEPS = ["Rub the butter into the flour until it looks like breadcrumbs.", "Stir in the yolk and 2 tbsp cold water, then chill for 30 minutes."];

const REVIEW_ACTIONS: ToolbarItem[] = [
  { id: "reply", label: "Reply", icon: <Reply /> },
  { id: "save", label: "Save", icon: <Bookmark />, doneLabel: "Saved", onSelect: () => wait(400) },
  { id: "hide", label: "Hide", icon: <EyeOff />, doneLabel: "Hidden" },
  { id: "report", label: "Report", icon: <Flag />, tone: "danger", doneLabel: "Reported" },
];

export default function ToolbarDemo() {
  const [cooking, setCooking] = useState(false);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(timer);
  }, [copied]);

  const editorActions: ToolbarItem[] = [
    { id: "undo", label: "Undo", icon: <Undo2 />, iconOnly: true, shortcut: ["⌘", "Z"] },
    { id: "redo", label: "Redo", icon: <Redo2 />, iconOnly: true, shortcut: ["⇧", "⌘", "Z"] },
    { type: "separator" },
    { id: "cook", label: "Cook mode", icon: <ChefHat />, pressed: cooking, onSelect: () => setCooking((on) => !on) },
    { id: "share", label: copied ? "Copied" : "Copy link", icon: copied ? <Check /> : <Link />, reserveLabels: ["Copied"], onSelect: () => setCopied(true) },
  ];

  return (
    <div className="flex w-full max-w-lg flex-col gap-6">
      <section className="flex flex-col gap-3 rounded-panel bg-panel p-4 shadow-resting">
        <Toolbar aria-label="Recipe editor" shape="rounded" size="sm" items={editorActions} className="self-start" />
        <h3 className="text-title-sm font-semibold leading-6 text-ink">Shortcrust pastry</h3>
        <ol className="flex list-decimal flex-col gap-1.5 ps-5 text-body leading-5 text-ink-muted">
          {STEPS.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </section>
      <section className="flex flex-col gap-2 rounded-panel bg-panel p-4 shadow-resting">
        <p className="text-label font-medium leading-5 text-ink">Ama Owusu · ★★★★★</p>
        <p className="text-body leading-5 text-ink-muted">Blind-baked it for 15 minutes with rice instead of beans and the base stayed crisp under the lemon curd.</p>
        <Toolbar aria-label="Review actions" reveal="one" variant="outline" size="sm" items={REVIEW_ACTIONS} className="self-start" />
      </section>
    </div>
  );
}
