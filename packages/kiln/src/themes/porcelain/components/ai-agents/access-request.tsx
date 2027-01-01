/*!
 * Kiln · Porcelain · Access request
 * Original Kiln work. Asks which parts of an app an assistant may use, and for how long. Approval request asks about one action; this one
 * sets what may happen without asking.
 */
"use client";

import { useId, type ComponentProps, type ReactNode } from "react";
import { useSkin } from "../../../../core/skin.js";
import { useControllableState } from "../../../../core/state.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { Button } from "../actions/button.js";
import { SegmentedControl } from "../choice/segmented-control.js";
import { Switch } from "../choice/switch.js";

export interface AccessRequestScope {
  /** Unique key, and what `value` holds while it is allowed, e.g. "pay-suppliers". */
  id: string;
  /** What it lets the assistant do, in plain words, e.g. "Pay saved suppliers". */
  label: string;
  /** Its limit, e.g. "Up to $400 a day". */
  description?: string;
  /** A 20 px glyph, e.g. `<Eye />`. */
  icon?: ReactNode;
  /** The app can't work without it: it stays on and can't be switched off. */
  required?: boolean;
}

export interface AccessRequestDuration {
  /** The value reported, e.g. "today". */
  value: string;
  /** What the segment says, e.g. "Today". */
  label: string;
}

/** What the person allowed. */
export interface AccessRequestGrant {
  /** The ids of the scopes left on, in the order of `scopes`. */
  scopes: string[];
  /** The chosen duration's value; undefined when no durations were offered. */
  duration?: string;
}

/** Every word Access request writes itself. */
export const accessRequestLabels = {
  allow: "Allow",
  deny: "Not now",
  /** Names the durations. */
  duration: "For how long",
  /** Shown in place of the description while everything is off. */
  none: "Turn on at least one to allow access.",
};

export type AccessRequestLabels = typeof accessRequestLabels;

export interface AccessRequestProps extends Omit<ComponentProps<"section">, "title" | "children" | "defaultValue" | "onChange" | "onDurationChange" | "resource"> {
  /** The question, e.g. "Let Juniper use Till?". */
  title: string;
  /** A line under it, e.g. "You can change this any time in Apps". */
  description?: string;
  /** Who asks, as a 56 px visual, e.g. an Avatar or the assistant's mark. */
  requester?: ReactNode;
  /** What it asks for, as a 56 px visual, e.g. the app's icon on its colour. */
  resource?: ReactNode;
  /** What it could do, one switch each, mildest first. */
  scopes: AccessRequestScope[];
  /** The ids of the allowed scopes, when you control them. */
  value?: string[];
  /** The ids on at first, uncontrolled. Leave the risky ones out. Default: only the required ones. */
  defaultValue?: string[];
  /** Called with the allowed ids when a switch turns. */
  onValueChange?: (allowed: string[]) => void;
  /** How long access can last, two to four choices, e.g. an hour, today, always. Leave it out for no limit. */
  durations?: AccessRequestDuration[];
  /** The chosen duration, when you control it. */
  duration?: string;
  /** The duration chosen at first, uncontrolled. Defaults to the first, which should be the shortest. */
  defaultDuration?: string;
  /** Called with the new duration. */
  onDurationChange?: (duration: string) => void;
  /** Called with what was allowed, e.g. ({ scopes, duration }) => grant(scopes, duration). */
  onAllow?: (grant: AccessRequestGrant) => void;
  /** Called when the person says no. */
  onDeny?: () => void;
  /** "card" has its own surface; "plain" has none, for inside a Bottom sheet or a Dialog. Default "card". */
  variant?: "card" | "plain";
  /** The title's heading level (default 2). */
  headingLevel?: 2 | 3 | 4;
  /** Replaces its words, e.g. `{ allow: "Erlauben", deny: "Nicht jetzt" }`. */
  labels?: Partial<AccessRequestLabels>;
}

/**
 * The moment an assistant asks for an app: who asks, for what, which powers it gets and how long they last. Every power
 * is a switch the person can turn off before allowing, so yes never means everything.
 */
export function AccessRequest({
  title,
  description,
  requester,
  resource,
  scopes,
  value,
  defaultValue = [],
  onValueChange,
  durations,
  duration,
  defaultDuration,
  onDurationChange,
  onAllow,
  onDeny,
  variant = "card",
  headingLevel = 2,
  labels,
  className = "",
  ...rest
}: AccessRequestProps) {
  const text = { ...accessRequestLabels, ...labels };
  const id = useId();
  const reduce = useReduceMotion();
  const card = variant === "card";
  const skin = useSkin("card", "raised", !card);
  const [chosen, setChosen] = useControllableState(value, defaultValue, onValueChange);
  const [selected, setLasts] = useControllableState(duration, defaultDuration ?? durations?.[0]?.value ?? "", onDurationChange);
  const lasts = durations?.find((option) => option.value === selected)?.value ?? durations?.[0]?.value;
  const isOn = (scope: AccessRequestScope) => Boolean(scope.required) || chosen.includes(scope.id);
  const allowed = scopes.filter(isOn).map((scope) => scope.id);
  const none = allowed.length === 0;
  const Heading = `h${headingLevel}` as const;

  return (
    <section
      {...(card ? skin?.host : undefined)}
      {...rest}
      aria-labelledby={`${id}-title`}
      className={`flex w-full flex-col text-ink ${card ? "max-w-[420px] rounded-panel-lg bg-panel p-5 shadow-resting" : ""} ${className}`}
    >
      {card && skin?.layer}
      {(requester || resource) && (
        <div aria-hidden className="mb-4 flex items-center justify-center gap-3">
          {requester && <span className="grid size-14 shrink-0 place-items-center">{requester}</span>}
          {requester && resource && (
            <span className="flex gap-1.5">
              {[0, 1, 2, 3, 4].map((i) => (
                // A pulse runs from who asks to what it asks for.
                <span key={i} className={`size-1 rounded-full bg-ink ${reduce ? "" : "animate-pulse motion-reduce:animate-none"}`} style={{ animationDelay: `${i * 160}ms`, animationIterationCount: 2 }} />
              ))}
            </span>
          )}
          {resource && <span className="grid size-14 shrink-0 place-items-center">{resource}</span>}
        </div>
      )}
      <Heading id={`${id}-title`} className="text-balance text-center text-title font-semibold leading-7 tracking-[-0.02em]">
        {title}
      </Heading>
      <p role="status" className="mt-0.5 min-h-5 text-balance text-center text-label leading-5 text-ink-muted">
        {none ? text.none : description}
      </p>

      <ul className="m-0 mt-4 list-none rounded-nested bg-inset px-4 py-1.5">
        {scopes.map((scope) => (
          <li key={scope.id} className="flex items-start gap-3 py-2.5">
            {scope.icon && (
              <span aria-hidden className="grid h-5 w-5 shrink-0 place-items-center text-ink [&_svg]:size-5">
                {scope.icon}
              </span>
            )}
            <Switch
              side="left"
              label={<span className="font-medium">{scope.label}</span>}
              description={scope.description}
              checked={isOn(scope)}
              disabled={scope.required}
              onCheckedChange={(next) => setChosen(scopes.filter((s) => (s.id === scope.id ? next : isOn(s))).map((s) => s.id))}
              className="min-w-0 flex-1"
            />
          </li>
        ))}
      </ul>

      {durations && durations.length > 0 && <SegmentedControl aria-label={text.duration} options={durations} value={lasts} onValueChange={setLasts} size="lg" fullWidth className="mt-3 [&_[role=radio]]:px-2" />}

      <div className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(min(100%,6.5rem),1fr))] gap-2">
        <Button size="xl" variant="secondary" onClick={() => onDeny?.()}>
          {text.deny}
        </Button>
        <Button size="xl" disabled={none} onClick={() => onAllow?.({ scopes: allowed, ...(durations?.length ? { duration: lasts } : {}) })}>
          {text.allow}
        </Button>
      </div>
    </section>
  );
}
