import { useState } from "react";
import {
  Badge,
  Button,
  Card,
  Dialog,
  IconButton,
  Input,
  RadioGroup,
  SearchInput,
  Select,
  Switch,
  toast,
} from "@kilnui/react/porcelain";
import { AppShell, PageHeader } from "@kilnui/react/porcelain/blocks";
import { ArrowRight, FolderOpen, Grid2X2, Moon, Palette, Plug, Plus, LogOut, Sun } from "lucide-react";
import {
  alternative,
  namesOf,
  type Access,
  type User,
  type Changes,
  type NewBoard,
  themeName,
  themes,
  type Page,
  type Project,
} from "./data";
import { KilnLogo } from "../../playground/src/gallery/KilnLogo";
import { Skin, ThemeChooser, Thumb } from "./stage";

import { Connections } from "./Agent";
import type { Commit } from "./client";

export function NewProject({
  open,
  close,
  add,
  parent,
}: {
  open: boolean;
  close: () => void;
  add: (p: NewBoard) => Promise<boolean>;
  parent?: Project;
}) {
  const [name, set] = useState(parent?.name ?? "");
  const [screen, title] = useState("");
  const [busy, setBusy] = useState(false);
  const [kind, choose] = useState<NewBoard["kind"]>("agent");
  const [theme, pick] = useState(parent?.design.theme ?? "porcelain");
  const defaultScreen = {
    agent: "Overview",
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
      description="Start with your agent or explore a Kiln example."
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
            placeholder="Your project"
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
            {
              label: "Blank board",
              value: "agent",
              description: "Design with Claude Code, Codex or another MCP client",
            },
            { label: "Button study", value: "buttons", description: "Eight treatments for the same call to action" },
            { label: "Portfolio dashboard", value: "folio", description: "Charts, accounts and a holdings table" },
            {
              label: "Retreat landing page",
              value: "coast",
              description: "Photography, typography and a travel guide",
            },
          ]}
        />
        <div className="flex items-center justify-between gap-4 text-body font-medium">
          Theme
          <ThemeChooser value={theme} change={pick} />
        </div>
      </div>
    </Dialog>
  );
}

type WorkspaceProps = {
  p: Project;
  projects: Project[];
  page: Page;
  open: (key: string) => void;
  go: (page: Page) => void;
  create: () => void;
  dark: boolean;
  toggle: () => void;
  update: (p: Changes) => void;
  user: User;
  logout: () => void;
  addBoard: () => void;
  access: Access[];
  refresh: () => Promise<void>;
  commit: Commit;
};
function Projects({ projects, p, open, create, go, addBoard }: WorkspaceProps) {
  const [search, filter] = useState("");
  const shown = projects.filter((p) => (p.name + " " + p.screen).toLowerCase().includes(search.toLowerCase()));
  return (
    <PageHeader
      className="rounded-panel shadow-resting"
      breadcrumbs={[{ label: "Personal workspace" }, { label: "Projects" }]}
      title="Projects"
      condense={false}
      headingLevel={1}
      primaryAction={{ id: "new", icon: <Plus />, label: "New project", onSelect: create }}
    >
      <div className="grid gap-5">
        {!search && (
          <div className="mb-1 grid items-stretch overflow-hidden rounded-panel bg-inset @2xl:grid-cols-[1.15fr_1fr]">
            <div className="canvas grid grid-cols-2 gap-3 px-5 py-5">
              {!namesOf(p).length ? (
                <div className="col-span-2 grid min-h-32 place-items-center">
                  <Plug size={32} className="text-ink-muted" />
                </div>
              ) : (
                [0, 2, 1, 5]
                  .filter((n) => namesOf(p)[n])
                  .map((n) => (
                    <div
                      key={n}
                      className="relative isolate aspect-[1.51] overflow-hidden rounded-control-sm bg-page shadow-resting"
                    >
                      <Thumb project={p} design={alternative(p, n)} />
                    </div>
                  ))
              )}
            </div>
            <div className="flex flex-col items-start justify-center gap-3 px-6 py-5">
              <span className="text-label font-medium text-ink-muted">Continue in {p.name}</span>
              <h2 className="text-heading font-semibold leading-7 tracking-tight">{p.screen}</h2>
              <p className="text-label text-ink-muted">
                {namesOf(p).length} layouts · {p.kept.length} kept · {themeName(p.design.theme)}
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <Button size="sm" trailingIcon={<ArrowRight />} onClick={() => open(p.key)}>
                  Open board
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => go(p.approved ? "handoff" : namesOf(p).length ? "review" : "connections")}
                >
                  {p.approved ? "View handoff" : namesOf(p).length ? "Review draft" : "Connect agent"}
                </Button>
                <Button size="sm" variant="ghost" onClick={addBoard}>
                  New board
                </Button>
              </div>
            </div>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lead font-semibold">All projects</h2>
          <div className="max-w-52">
            <SearchInput size="sm" aria-label="Search projects" placeholder="Find a project" onValueChange={filter} />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-5 @xl:grid-cols-2 @5xl:grid-cols-3">
          {shown.map((project) => (
            <Card interactive key={project.key} size="sm" className="group p-3!">
              <div className="relative isolate aspect-[1.6] overflow-hidden rounded-nested bg-backdrop ring-1 ring-line-soft">
                {namesOf(project).length ? (
                  <Thumb project={project} design={project.design} />
                ) : (
                  <span className="absolute inset-0 grid place-items-center text-label text-ink-muted">
                    Waiting for layouts
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between gap-1 px-1">
                <div className="min-w-0">
                  <h3 className="truncate text-body-lg font-semibold">
                    <button
                      onClick={() => open(project.key)}
                      className="kiln-card-target after:absolute after:inset-0 hover:underline"
                    >
                      {project.name}
                    </button>
                  </h3>
                  <p className="mt-1 truncate text-label text-ink-muted">
                    {project.screen} · {themeName(project.design.theme)}
                  </p>
                </div>
                {project.approved ? (
                  <Badge tone="success">v{project.approved} approved</Badge>
                ) : (
                  <ArrowRight size={17} />
                )}
              </div>
            </Card>
          ))}
          {!search && (
            <button
              className="flex min-h-32 items-center justify-center gap-2 rounded-panel border border-dashed border-rail-strong text-body font-medium text-ink-muted hover:bg-inset hover:text-ink"
              onClick={create}
            >
              <Plus size={16} />
              Create another project
            </button>
          )}
        </div>
        {!shown.length && <p className="py-10 text-center text-ink-muted">No projects match your search.</p>}
      </div>
    </PageHeader>
  );
}

function Appearance({ p, dark, toggle, update, go }: WorkspaceProps) {
  return (
    <PageHeader
      className="rounded-panel shadow-resting"
      breadcrumbs={[{ label: p.name }, { label: "Settings" }]}
      title="Design systems"
      description="Set a theme for every layout on this board. Your approved revision stays unchanged."
      headingLevel={1}
      condense={false}
      primaryAction={{ id: "return", label: "Open board", icon: <ArrowRight />, onSelect: () => go("layouts") }}
    >
      <div className="grid gap-5">
        <Switch checked={dark} onCheckedChange={toggle} label="Dark mode" />
        <div className="grid grid-cols-1 gap-4 @lg:grid-cols-2 @5xl:grid-cols-3">
          {themes.map(({ id, name, summary }) => (
            <div
              key={id}
              className={`relative rounded-panel bg-panel p-3 shadow-resting ${id === p.design.theme ? "ring-2 ring-signal" : ""}`}
            >
              <Skin theme={id} className="grid h-32 place-items-center rounded-nested bg-backdrop p-3">
                <Card size="sm" className="w-full max-w-[224px] gap-1! px-4">
                  <h3 className="text-title font-semibold">{p.name}</h3>
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                    <Badge tone="accent" dot>
                      Draft
                    </Badge>
                    <span inert>
                      <Button size="xs" shape="rounded">
                        Continue
                      </Button>
                    </span>
                  </div>
                </Card>
              </Skin>
              <h2 className="mt-3 text-body font-semibold">
                <button
                  className="after:absolute after:inset-0"
                  aria-pressed={p.design.theme === id}
                  onClick={() => {
                    update({ defaultTheme: id });
                    toast.success(name + " applied to all layouts");
                  }}
                >
                  {name}
                </button>
              </h2>
              <p className="mt-1 text-label leading-5 text-ink-muted">{summary}</p>
            </div>
          ))}
        </div>
      </div>
    </PageHeader>
  );
}

export function Workspace(props: WorkspaceProps) {
  const { page, p, projects, create, open, go, dark, toggle } = props;
  const dest = [
    { id: "projects", label: "Projects", icon: <Grid2X2 /> },
    { id: "appearance", label: "Design systems", icon: <Palette /> },
    { id: "connections", label: "Project agent", icon: <Plug /> },
  ];
  return (
    <AppShell
      brand={
        <>
          <KilnLogo className="size-6" />
          Kiln Studio
        </>
      }
      nav={[
        { id: "home", items: dest },
        {
          id: "boards",
          label: "Boards",
          items: projects.map((s) => ({ id: s.key, label: s.name + " / " + s.screen, icon: <FolderOpen /> })),
        },
      ]}
      activeId={page}
      onNavigate={(item) => {
        if (item.id === "new") {
          create();
          return;
        }
        if (dest.some((d) => d.id === item.id)) go(item.id as Page);
        else open(item.id);
      }}
      user={{ name: props.user.name, detail: props.user.email }}
      userAction={
        <IconButton variant="ghost" size="sm" aria-label="Sign out" title="Sign out" onClick={props.logout}>
          <LogOut />
        </IconButton>
      }
      breadcrumbs={[{ label: "Studio" }, { label: dest.find((d) => d.id === page)?.label ?? "Projects" }]}
      actions={
        <>
          <IconButton aria-label={dark ? "Light mode" : "Dark mode"} size="sm" variant="ghost" onClick={toggle}>
            {dark ? <Sun /> : <Moon />}
          </IconButton>
          <Button size="sm" variant="secondary" onClick={() => open(p.key)}>
            Open {p.name}
          </Button>
        </>
      }
    >
      <div className="@container mx-auto max-w-[1150px]">
        {page !== "projects" && (
          <div className="mb-4 max-w-56">
            <Select
              label="Board"
              value={p.key}
              size="sm"
              onValueChange={(key) => {
                open(key);
                go(page);
              }}
              options={projects.map((s) => ({ value: s.key, label: s.name + " / " + s.screen }))}
            />
          </div>
        )}
        {page === "projects" ? (
          <Projects {...props} />
        ) : page === "connections" ? (
          <Connections key={p.key} {...props} />
        ) : (
          <Appearance {...props} />
        )}
      </div>
    </AppShell>
  );
}
