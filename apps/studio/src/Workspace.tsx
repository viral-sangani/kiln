import { useState } from "react";
import {
  Badge,
  Button,
  Card,
  Dialog,
  IconButton,
  DropdownMenu,
  Input,
  RadioGroup,
  SearchInput,
  Select,
  toast,
} from "@kilnui/react/porcelain";
import { AppShell } from "@kilnui/react/porcelain/blocks";
import { ArrowRight, Ellipsis, FolderOpen, Grid2X2, Moon, Palette, Plug, Plus, LogOut, Sun } from "lucide-react";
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
            { label: "Subscription dashboard", value: "subscriptions" },
            { label: "Button study", value: "buttons" },
            { label: "Portfolio dashboard", value: "folio" },
            { label: "Retreat landing page", value: "coast" },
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
  connect: () => void;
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
function Projects({ projects, p, open, go }: WorkspaceProps) {
  const [search, filter] = useState("");
  const query = search.trim().toLowerCase();
  // The current board already has a preview with its own actions. Search covers every board.
  const shown = projects.filter((board) =>
    query ? (board.name + " " + board.screen).toLowerCase().includes(query) : board.key !== p.key,
  );
  const layouts = namesOf(p);
  return (
    <div className="grid gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-display-sm font-semibold tracking-tight">Reviews</h1>
        <div className="max-w-52">
          <SearchInput
            size="sm"
            aria-label="Search reviews"
            placeholder="Search reviews"
            onValueChange={filter}
          />
        </div>
      </header>
      {!query && (
        <div className="mb-1 grid items-stretch overflow-hidden rounded-panel bg-inset @2xl:grid-cols-[1.15fr_1fr]">
          <div className="canvas grid grid-cols-2 gap-3 px-5 py-5">
            {!layouts.length ? (
              <div className="col-span-2 grid min-h-32 place-items-center">
                <Plug size={32} className="text-ink-muted" />
              </div>
            ) : (
              [0, 2, 1, 5]
                .filter((n) => layouts[n])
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
            <span className="wrap-anywhere text-label font-medium text-ink-muted">{p.name}</span>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="wrap-anywhere text-heading font-semibold leading-7 tracking-tight">{p.screen}</h2>
              {p.approved && <Badge tone="success">v{p.approved} approved</Badge>}
            </div>
            {layouts.length > 0 && (
              <p className="text-label text-ink-muted">
                {layouts.length} {layouts.length === 1 ? "layout" : "layouts"}
                {p.kept.length > 0 && ` · ${p.kept.length} kept`}
              </p>
            )}
            <div className="flex flex-wrap gap-2 pt-1">
              <Button size="sm" trailingIcon={<ArrowRight />} onClick={() => open(p.key)}>
                Open board
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => go(p.approved ? "handoff" : layouts.length ? "review" : "connections")}
              >
                {p.approved ? "View handoff" : layouts.length ? "Review draft" : "Connect agent"}
              </Button>
            </div>
          </div>
        </div>
      )}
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
                <h2 className="wrap-anywhere text-body-lg font-semibold">
                  <button
                    onClick={() => open(project.key)}
                    className="kiln-card-target text-start after:absolute after:inset-0 hover:underline"
                  >
                    {project.screen}
                  </button>
                </h2>
                <p className="mt-1 wrap-anywhere text-label text-ink-muted">
                  {project.name} · {themeName(project.design.theme)}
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
        {query && !shown.length && (
          <p role="status" className="col-span-full py-10 text-center text-ink-muted">
            No matching reviews.
          </p>
        )}
      </div>
    </div>
  );
}

function Appearance({ p, update }: WorkspaceProps) {
  return (
    <div className="grid gap-4">
      <p className="text-label text-ink-muted">
        Applies to all layouts on this board. Approved revisions stay unchanged.
      </p>
      <div className="grid grid-cols-1 gap-4 @lg:grid-cols-2">
        {themes.map(({ id, name }) => (
          <div
            key={id}
            className={`relative rounded-panel bg-panel p-3 shadow-resting ${id === p.design.theme ? "ring-2 ring-signal" : ""}`}
          >
            <Skin theme={id} className="grid min-h-44 place-items-center rounded-nested bg-backdrop p-3">
              <Card size="sm" inert aria-hidden className="w-full max-w-[224px] gap-1! px-4">
                <span className="wrap-anywhere text-title font-semibold">{p.name}</span>
                <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                  <Badge tone="accent" dot>
                    Draft
                  </Badge>
                  <Button size="xs" shape="rounded">
                    Continue
                  </Button>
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
          </div>
        ))}
      </div>
    </div>
  );
}

export function Workspace(props: WorkspaceProps) {
  const { page, p, projects, create, open, go, dark, toggle } = props;
  const dest = [
    { id: "projects", label: "Reviews", icon: <Grid2X2 /> },
    { id: "appearance", label: "Themes", icon: <Palette /> },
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
        if (dest.some((d) => d.id === item.id)) go(item.id as Page);
        else open(item.id);
      }}
      user={{ name: props.user.name, detail: props.user.email }}
      userAction={
        <IconButton variant="ghost" size="sm" aria-label="Sign out" title="Sign out" onClick={props.logout}>
          <LogOut />
        </IconButton>
      }
      actions={
        <>
          <IconButton aria-label={dark ? "Light mode" : "Dark mode"} size="sm" variant="ghost" onClick={toggle}>
            {dark ? <Sun /> : <Moon />}
          </IconButton>
          {page === "projects" ? (
            <DropdownMenu
              align="end"
              trigger={
                <IconButton aria-label="Review options" variant="ghost" size="sm">
                  <Ellipsis />
                </IconButton>
              }
              items={[
                { id: "connect", label: "Connect agent", icon: <Plug /> },
                { id: "project", label: "New project", icon: <Plus /> },
              ]}
              onAction={(id) => (id === "connect" ? props.connect() : create())}
            />
          ) : (
            <Button size="sm" trailingIcon={<ArrowRight />} onClick={() => open(p.key)}>
              Open board
            </Button>
          )}
        </>
      }
    >
      <div className="@container mx-auto max-w-[1150px]">
        {page !== "projects" && (
          <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-display-sm font-semibold tracking-tight">
              {dest.find((d) => d.id === page)?.label}
            </h1>
            <div className="w-56 max-w-full">
              <Select
                label="Board"
                hideLabel
                value={p.key}
                size="sm"
                onValueChange={(key) => {
                  open(key);
                  go(page);
                }}
                options={projects.map((s) => ({ value: s.key, label: s.name + " / " + s.screen }))}
              />
            </div>
          </header>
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
