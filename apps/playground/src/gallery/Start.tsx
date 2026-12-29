"use client";

import { Avatar, Badge, Button, Card, Progress, Switch } from "@kilnui/react/porcelain";
import { ArrowRight, ArrowUpRight, Check, Plus, Sparkle } from "lucide-react";
import type { ReactNode } from "react";
import { THEMES, type ThemeDemos } from "../demos";
import { REPO } from "../install";
import { GitHubMark, KilnLogo } from "./KilnLogo";
import { ModeControl } from "./ModeControl";

function CatalogSample() {
  return (
    <Card size="sm" className="w-full max-w-72 gap-4! px-5 shadow-floating">
      <div className="flex items-center gap-3">
        <Avatar name="Hazel Park" size="md" />
        <span className="flex-1 text-body-lg font-semibold tracking-tight">Hazel Park</span>
        <Badge tone="success" dot>
          Online
        </Badge>
      </div>
      <div className="grid gap-2">
        <div className="flex justify-between text-label">
          <span>Storage</span>
          <span className="text-ink-muted">64 GB of 100 GB</span>
        </div>
        <Progress aria-label="Storage" size="sm" value={64} showValue={false} tone="accent" />
      </div>
      <div className="flex items-center justify-between border-t border-line-soft pt-3 text-label">
        <span>Sync across devices</span>
        <Switch size="sm" defaultChecked aria-label="Sync across devices" />
      </div>
    </Card>
  );
}

function StudioSample() {
  const buttons = [
    <Button size="sm">Start free</Button>,
    <Button size="sm" variant="outline">
      Start free
    </Button>,
    <Button size="sm" className="bg-none! bg-signal-ink">
      Start free
    </Button>,
    <Button size="sm" variant="metallic" leadingIcon={<Sparkle />}>
      Start free
    </Button>,
    <Button size="sm" trailingIcon={<ArrowRight />}>
      Start free
    </Button>,
    <Button size="sm" variant="secondary" shape="rounded" leadingIcon={<Plus />}>
      Start free
    </Button>,
  ];
  return (
    <div className="grid w-full min-w-[356px] max-w-[462px] grid-cols-3 gap-2 max-sm:scale-[.78] max-[360px]:scale-[.68]">
      {buttons.map((button, i) => (
        <div
          key={i}
          className={`relative grid h-[92px] place-items-center rounded-nested bg-panel shadow-resting ${i === 4 ? "ring-2 ring-signal" : ""}`}
        >
          <span className="absolute start-2 top-1.5 font-mono text-caption text-ink-muted">
            {String.fromCharCode(65 + i)}
          </span>
          {button}
          {i === 4 && (
            <span className="absolute -right-1.5 -bottom-1.5 grid size-5 place-items-center rounded-full bg-signal-ink text-on-contrast">
              <Check size={13} strokeWidth={3} />
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

function Choice({
  name,
  href,
  description,
  children,
}: {
  name: string;
  href: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="group relative flex min-w-0 flex-col rounded-panel bg-panel p-2 shadow-resting motion-safe:transition-shadow hover:shadow-floating focus-within:ring-2 focus-within:ring-signal">
      <div
        inert
        aria-hidden
        className="flex h-56 items-center justify-center overflow-hidden rounded-nested bg-backdrop px-3 sm:h-72 sm:px-5"
        style={{
          backgroundImage:
            "radial-gradient(color-mix(in srgb, var(--kiln-ink) 14%, transparent) 0.8px, transparent 0.8px)",
          backgroundSize: "16px 16px",
        }}
      >
        {children}
      </div>
      <div className="px-4 pt-4 pb-5 max-sm:order-first sm:px-6 sm:pt-7 sm:pb-6">
        <h2 className="text-heading font-semibold tracking-tight">
          <a
            href={href}
            className="flex items-center justify-between outline-none after:absolute after:inset-0 after:rounded-panel"
          >
            {name}
            <ArrowUpRight
              aria-hidden
              size={26}
              strokeWidth={1.65}
              className="motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5"
            />
          </a>
        </h2>
        <p className="mt-2 max-w-sm text-pretty text-body-lg leading-6 text-ink-muted">{description}</p>
      </div>
    </section>
  );
}

export function Start({ theme }: { theme: ThemeDemos }) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-6xl flex-col px-4 sm:px-8">
      <header className="flex h-20 items-center gap-4">
        <a
          href="/"
          className="mr-auto flex items-center gap-2.5 rounded-control text-title font-semibold tracking-tight"
        >
          <KilnLogo className="size-9" />
          Kiln
        </a>
        <a href={REPO} className="rounded-full p-1 text-ink-muted hover:text-ink" aria-label="Kiln on GitHub">
          <GitHubMark className="size-5" />
        </a>
        <ModeControl compact />
      </header>
      <main className="my-auto py-7 sm:pb-24">
        <h1
          id="page-title"
          tabIndex={-1}
          className="mb-7 text-balance text-3xl font-semibold tracking-[-0.045em] outline-none sm:mb-10 sm:text-5xl"
        >
          Where do you want to start?
        </h1>
        <div className="grid gap-5 min-[920px]:grid-cols-2">
          <Choice
            name="UI SDK"
            href="/sdk"
            description={`Browse ${theme.demos.length} React components and blocks in ${THEMES.length} themes. Copy code or get a prompt for your agent.`}
          >
            <CatalogSample />
          </Choice>
          <Choice
            name="Studio"
            href="/studio/"
            description="Explore layouts with your agent, compare variations and approve a design before you build."
          >
            <StudioSample />
          </Choice>
        </div>
      </main>
    </div>
  );
}
