"use client";

import { useState } from "react";
import { Button, Dialog, Input, RadioGroup } from "@kilnui/react/porcelain";
import { type NewBoard, type Project } from "./model";
import { ThemeChooser } from "./stage";

export function NewProject({
  open,
  close,
  add,
  parent,
  initial = "agent",
}: {
  open: boolean;
  close: () => void;
  add: (p: NewBoard) => Promise<boolean>;
  parent?: Project;
  initial?: NewBoard["kind"];
}) {
  const [name, set] = useState(parent?.name ?? "");
  const [screen, title] = useState("");
  const [busy, setBusy] = useState(false);
  const [kind, choose] = useState<NewBoard["kind"]>(initial);
  const [theme, pick] = useState(parent?.design.theme ?? "porcelain");
  const defaultScreen = {
    explain: "How caching works",
    agent: "Overview",
    subscriptions: "Subscription analytics",
    buttons: "Call to action",
    folio: "Portfolio overview",
    coast: "Retreat landing",
  }[kind];
  const submit = async () => {
    if (!name.trim() || busy) return;
    setBusy(true);
    if (
      await add({
        name: name.trim(),
        kind,
        theme,
        projectId: parent?.projectId,
        screen: screen.trim() || defaultScreen,
      })
    )
      close();
    setBusy(false);
  };
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) close();
      }}
      title={parent ? "New board in " + parent.name : "New project"}
      footer={
        <>
          <Button variant="ghost" onClick={close}>
            Cancel
          </Button>
          <Button disabled={!name.trim() || busy} onClick={submit}>
            {parent ? "Create board" : "Create project"}
          </Button>
        </>
      }
    >
      <div className="grid gap-5">
        {!parent && (
          <Input
            label="Project name"
            maxLength={28}
            value={name}
            onValueChange={set}
            onKeyDown={(e) => {
              if (e.key === "Enter") submit();
            }}
          />
        )}
        <Input
          label="Screen name"
          placeholder={defaultScreen}
          maxLength={72}
          value={screen}
          onValueChange={title}
          onKeyDown={(e) => {
            if (e.key === "Enter") submit();
          }}
        />
        <RadioGroup
          layout="cards"
          label="Starting point"
          value={kind}
          onValueChange={(s) => choose(s as NewBoard["kind"])}
          options={[
            { label: "Blank board", value: "agent" },
            { label: "Explain · Diagrams and charts", value: "explain" },
            { label: "Subscription dashboard", value: "subscriptions" },
            { label: "Button study", value: "buttons" },
            { label: "Portfolio dashboard", value: "folio" },
            { label: "Retreat landing page", value: "coast" },
          ]}
        />
        {kind === "explain" ? (
          <p className="text-body text-ink-muted">
            Start with an editable cache diagram and chart. Replace the example with your own data or ask your
            project agent to update it.
          </p>
        ) : (
          <div className="flex items-center justify-between gap-4 text-body font-medium">
            Theme
            <ThemeChooser value={theme} change={pick} />
          </div>
        )}
      </div>
    </Dialog>
  );
}
