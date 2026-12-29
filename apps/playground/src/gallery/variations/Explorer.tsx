"use client";

import { Button, CodeBlock, Input } from "@kilnui/react/porcelain";
import { Bookmark, Check } from "lucide-react";
import { useId, useState } from "react";
import type { ThemeDemos } from "../../demos";
import { stageProps } from "../stage";
import { StageSkin } from "../StageSkin";
import { store } from "../store";
import { sample, type Collection } from "./sample";

interface Version {
  name: string;
  label: string;
}

/** The theme is deliberately left out. Reopening a favourite wears the current theme and copies its imports. */
function readVersions(key: string, choices: Collection["choices"]): Version[] {
  try {
    const saved = JSON.parse(store.get(key) ?? "[]");
    if (Array.isArray(saved)) {
      return saved.filter((item) => choices.some((choice) => choice.name === item?.name) && typeof item.label === "string" && item.label.trim());
    }
  } catch {
    // A malformed or obsolete entry mustn't prevent the editor from opening.
  }
  return [];
}

export function Explorer({ theme, ...collection }: Collection & { theme: ThemeDemos }) {
  const { name, choices, defaultLabel, labelProp } = collection;
  const key = `kiln-variations-${name}`;
  const id = useId();
  const [kept, setKept] = useState(() => readVersions(key, choices));
  const [selected, select] = useState(kept.at(-1)?.name ?? choices[0].name);
  const [draft, edit] = useState(kept.at(-1)?.label ?? defaultLabel);
  const [status, setStatus] = useState({ message: "", temporary: false });
  const label = draft.trim() || defaultLabel;
  const current = kept.find((item) => item.name === selected && item.label === label);
  const options = choices.map((choice) => ({ name: choice.name, ...sample(collection, choice, label, theme) }));
  const active = options.find((option) => option.name === selected)!;

  const toggle = () => {
    const next = current ? kept.filter((item) => item !== current) : [...kept, { name: selected, label }];
    setKept(next);
    const saved = next.length ? JSON.stringify(next) : null;
    store.set(key, saved);
    const temporary = store.get(key) !== saved;
    setStatus({ message: `${selected} ${current ? "removed" : "kept"}${temporary ? " for this visit only" : ""}.`, temporary });
  };

  return (
    <div className="px-3 pb-3 @sm:px-4 @sm:pb-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 pt-1 pb-3">
        <div className="flex min-w-0 flex-1 basis-40 items-center gap-2">
          <label htmlFor={id} className="shrink-0 text-label font-medium text-ink">Label</label>
          <Input
            id={id}
            size="sm"
            value={draft}
            placeholder={defaultLabel}
            onValueChange={edit}
            onBlur={() => edit(label)}
            className="min-w-0 max-w-72"
          />
        </div>
        <Button
          size="sm"
          variant="secondary"
          onClick={toggle}
          leadingIcon={<Bookmark strokeWidth={1.75} fill={current ? "currentColor" : "none"} />}
        >
          {current ? "Remove version" : "Keep version"}
        </Button>
        <p role="status" className={status.temporary ? "w-full text-label text-ink-muted" : "sr-only"}>{status.message}</p>
      </div>
      {kept.length > 0 && (
        <div role="group" aria-label="Kept versions" className="flex flex-wrap items-center gap-1.5 pb-3">
          <span className="pe-1 text-caption font-medium text-ink-muted">Kept</span>
          {kept.map((item) => (
            <Button
              key={`${item.name}/${item.label}`}
              size="xs"
              variant={item === current ? "primary" : "outline"}
              aria-current={item === current || undefined}
              onClick={() => {
                select(item.name);
                edit(item.label);
              }}
              className="max-w-full"
            >
              <span className="truncate">{item.name} · {item.label}</span>
            </Button>
          ))}
        </div>
      )}

      {/* One native radio per tile. Sample controls are siblings outside the tab order, so a press anywhere
          on the tile picks it without triggering a second action or nesting interactive elements. */}
      <div
        role="radiogroup"
        aria-label={`${name} variations`}
        className={`grid gap-3 ${labelProp ? "@lg:grid-cols-2" : "@[21rem]:grid-cols-2 @[46rem]:grid-cols-4"}`}
      >
        {options.map((option, index) => {
          const on = option === active;
          return (
            <div key={option.name} className={`relative flex min-w-0 flex-col rounded-nested p-1 ${on ? "ring-2 ring-signal" : "shadow-hairline hover:ring-1 hover:ring-line"}`}>
              <input
                type="radio"
                id={`${id}-option-${index}`}
                name={`${id}-variation`}
                value={option.name}
                checked={on}
                onChange={() => select(option.name)}
                className="absolute inset-0 z-10 size-full cursor-pointer appearance-none rounded-nested outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-signal"
              />
              <div
                {...stageProps(theme)}
                inert
                className={`flex min-w-0 flex-1 items-center justify-center rounded-control bg-backdrop [&>*]:max-w-full [&_label]:wrap-anywhere ${labelProp ? "min-h-36 p-4" : "min-h-24 p-1 @sm:p-2"}`}
              >
                <StageSkin theme={theme.id}>{option.element}</StageSkin>
              </div>
              <label htmlFor={`${id}-option-${index}`} className={`flex items-center gap-1.5 px-2 pt-2 pb-1 text-label font-medium leading-5 ${on ? "text-signal-ink" : "text-ink-muted"}`}>
                {option.name}
                {on && <Check aria-hidden className="ms-auto size-4 shrink-0" />}
              </label>
            </div>
          );
        })}
      </div>

      <CodeBlock
        key={active.code}
        title={`${active.name} · ${name}.tsx`}
        language="tsx"
        code={active.code}
        copyLabel="Copy TSX"
        lineNumbers={false}
        wrap
        className="mt-4 max-w-none! p-0! shadow-none!"
      />
    </div>
  );
}
