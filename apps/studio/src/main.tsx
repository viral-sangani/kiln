"use client";

import "./style.css";
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { LayerContainer } from "@kilnui/react";
import { MotionConfig } from "motion/react";
import {
  Avatar,
  Button,
  CopyButton,
  Dialog,
  EmptyState,
  DropdownMenu,
  IconButton,
  SegmentedControl,
  Toaster,
  toast,
  type DropdownMenuEntry,
} from "@kilnui/react/porcelain";
import {
  ChevronDown,
  CodeXml,
  Component,
  Files,
  Folder,
  Grid2X2,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  Moon,
  Palette,
  Plug,
  Plus,
  Sun,
} from "lucide-react";
import { KilnLogo } from "../../playground/src/gallery/KilnLogo";
import { Board, ElementsPanel } from "./Board";
import { Handoff, WorkingCopy } from "./Review";
import { Workspace, NewProject } from "./Workspace";
import { namesOf, promptFor, type Changes, type NewBoard, type Device, type Page, type Project } from "./data";
import { api, base, report, useWorkspace, type Commit } from "./client";
import { Connections } from "./Agent";
import { Brief } from "./Brief";
import { Auth, Welcome } from "./Auth";
import type { Design } from "./Pieces";

const tabs = [
  { value: "layouts", label: "Layouts", icon: <LayoutDashboard /> },
  { value: "elements", label: "Components", icon: <Component /> },
  { value: "review", label: "Review", icon: <MessageCircle /> },
  { value: "handoff", label: "Handoff", icon: <CodeXml /> },
];
function Studio() {
  const { data, status, refresh, commit: save, flush } = useWorkspace();
  const [selected, setKey] = useState(location.hash.slice(1));
  const [page, go] = useState<Page>(selected ? "layouts" : "projects");
  const [device, setDevice] = useState<Device>("desktop");
  const [dark, setDark] = useState(false);
  const [dialog, show] = useState<"project" | "board" | "connect" | null>(null);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);
  useEffect(() => {
    if (data && !data.user) {
      // A board link shared in T3 should survive the sign-in screen.
      const linked = location.hash.slice(1);
      setKey(linked);
      go(linked ? "layouts" : "projects");
      show(null);
      setDark(false);
    }
  }, [data?.user?.id]);
  useEffect(() => {
    const follow = () => {
      const linked = location.hash.slice(1);
      show(null);
      setKey(linked);
      go(linked ? "layouts" : "projects");
      void refresh();
    };
    window.addEventListener("hashchange", follow);
    return () => window.removeEventListener("hashchange", follow);
  }, []);
  // The first incoming presentation opens automatically, including when this
  // tab was waiting before the agent published. Never interrupt an open board.
  const sole = data?.user && data.boards.length === 1 ? data.boards[0] : undefined;
  useEffect(() => {
    if (!selected && sole && namesOf(sole).length && !dialog && page === "projects") {
      setKey(sole.key);
      history.replaceState(null, "", "#" + sole.key);
      go("layouts");
    }
  }, [selected, sole, dialog, page]);
  if (!data)
    return (
      <div className="grid h-full place-items-center">
        {status === "Offline" ? (
          <Button onClick={() => refresh(true)}>Retry connection</Button>
        ) : (
          "Opening Kiln Studio…"
        )}
      </div>
    );
  if (!data.user)
    return <Auth registration={data.registration} invited={data.invited} refresh={() => refresh(true)} />;
  const user = data.user;
  const projects = data.boards;
  const linked = projects.find((b) => b.key === selected);
  const p = linked ?? projects[0];
  const toggle = () => setDark((on) => !on);
  const create = () => show("project");
  const addBoard = () => show("board");
  const logout = async () => {
    try {
      await flush();
      await api("logout", {});
      history.replaceState(null, "", base);
      await refresh(true);
    } catch (error) {
      report(error);
    }
  };
  const open = (key: string) => {
    setKey(key);
    history.replaceState(null, "", "#" + key);
    go("layouts");
  };
  const add = async (values: NewBoard) => {
    try {
      await flush();
      const board = await api<Project>("boards", values);
      await refresh(true);
      open(board.key);
      toast.success(board.screen + " created");
      return true;
    } catch (error) {
      report(error);
      return false;
    }
  };
  const connect = () => show("connect");
  const unassigned = Object.entries(data.access)
    .filter(([id]) => !projects.some((board) => board.projectId === id))
    .flatMap(([, grants]) => grants);
  const modal =
    dialog === "connect" ? (
      <Dialog
        title="Connect agent"
        open
        onOpenChange={(open) => {
          if (!open) show(null);
        }}
      >
        <Connections access={unassigned} refresh={() => refresh(true)} />
      </Dialog>
    ) : (
      dialog && <NewProject open close={() => show(null)} add={add} parent={dialog === "board" ? p : undefined} />
    );
  if (selected && !linked)
    return (
      <main className="canvas grid h-full place-items-center p-5">
        <EmptyState
          title="Board unavailable"
          description="Check the link or sign in with the account that owns this board."
        >
          <Button
            onClick={() => {
              history.replaceState(null, "", base);
              setKey("");
              go("projects");
            }}
          >
            My reviews
          </Button>
          <Button onClick={logout} variant="ghost">
            Sign out
          </Button>
        </EmptyState>
      </main>
    );
  if (!p)
    return (
      <>
        <Welcome connect={connect} logout={logout} name={user.name} />
        {modal}
      </>
    );
  const key = p.key;
  const commit: Commit = (op) => save(key, op);
  const update = (changes: Changes) => void commit({ action: "patch", changes });
  const review = (design: Design) => {
    update({ design, pick: [design.primary] });
    go("review");
  };
  const editor = { p, update, device, setDevice, review };
  const work = ["projects", "connections", "appearance"].includes(page);
  const access = data.access[p.projectId] ?? [];
  const hasDesign = namesOf(p).length > 0;
  const planned =
    p.task?.status === "acknowledged"
      ? (p.task.planned?.filter((n) => !namesOf(p).includes(n) && !p.issues.some((i) => i.name === n)) ?? [])
      : [];
  const navigation: DropdownMenuEntry[] = [
    { id: "projects", label: "All reviews", icon: <Grid2X2 /> },
    { id: "new", label: "New project", icon: <Plus /> },
    { id: "new-board", label: "New board in " + p.name, icon: <Plus /> },
    { type: "separator" },
    ...projects.map((project) => ({
      id: project.key,
      label: project.name,
      description: project.screen,
      icon: <Folder />,
    })),
    { type: "separator" },
    { id: "appearance", label: "Themes", icon: <Palette /> },
    { id: "connections", label: "Project agent", icon: <Plug /> },
    { id: "logout", label: "Sign out", icon: <LogOut /> },
  ];
  const route = (s: string) => {
    if (s === "logout") void logout();
    else if (s === "new-board") addBoard();
    else if (s === "new") create();
    else if (projects.some((p) => p.key === s)) open(s);
    else go(s as Page);
  };
  return (
    <div data-studio={page} className="flex min-h-0 flex-1 flex-col">
      {work ? (
        <Workspace
          {...{
            p,
            projects,
            open,
            page,
            go,
            create,
            dark,
            toggle,
            update,
            user,
            logout,
            addBoard,
            connect,
            access,
            commit,
            refresh: () => refresh(true),
          }}
        />
      ) : (
        <>
          <header className="editorhead flex shrink-0 items-center gap-3 border-b border-line-soft bg-panel px-4 py-3">
            <div className="editorbrand flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                className="brandlink flex shrink-0 items-center gap-2 rounded-chip"
                onClick={() => go("projects")}
                title="All reviews"
                aria-label="Kiln Studio reviews"
              >
                <KilnLogo className="size-7" />
                <span className="wordmark text-body-lg font-semibold tracking-tight">Kiln Studio</span>
              </button>
              <span className="wordmark h-5 border-l border-line" />
              <DropdownMenu
                width={236}
                trigger={
                  <Button
                    aria-label={p.name + " · Switch review"}
                    variant="ghost"
                    size="sm"
                    className="max-w-44 px-1.5!"
                    trailingIcon={<ChevronDown />}
                  >
                    <strong className="truncate text-body font-semibold">{p.name}</strong>
                  </Button>
                }
                items={navigation}
                onAction={route}
              />
              <span aria-hidden className="doctitle text-ink-faint">
                /
              </span>
              <span className="doctitle truncate text-label text-ink-muted">{p.screen}</span>
            </div>
            <div className="editorsteps flex justify-center">
              <SegmentedControl
                aria-label="Studio view"
                shape="rounded"
                size="sm"
                options={tabs.map((t) => ({ ...t, disabled: !hasDesign && t.value !== "layouts" }))}
                value={page}
                onValueChange={(v) => go(v as Page)}
              />
            </div>
            <div className="editoractions flex items-center justify-end gap-1.5">
              <span className="disclosure mr-1 text-caption text-ink-muted">{status}</span>
              <Brief
                key={key}
                p={p}
                commit={commit}
                connect={() => go("connections")}
                connected={access.some((a) => !!a.used)}
              />
              <IconButton
                variant="ghost"
                size="sm"
                aria-label="Project agent"
                title="Project agent"
                onClick={() => go("connections")}
              >
                <Plug strokeWidth={1.7} />
              </IconButton>
              <IconButton
                size="sm"
                variant="ghost"
                aria-label={dark ? "Light mode" : "Dark mode"}
                onClick={toggle}
              >
                {dark ? <Sun strokeWidth={1.6} /> : <Moon strokeWidth={1.6} />}
              </IconButton>
              <DropdownMenu
                align="end"
                width={208}
                trigger={
                  <button type="button" aria-label="Workspace menu" className="rounded-full">
                    <Avatar size="sm" name={user.name} />
                  </button>
                }
                items={[
                  { id: "projects", label: "Your reviews", icon: <Files /> },
                  { id: "appearance", label: "Themes", icon: <Palette /> },
                  { id: "logout", label: "Sign out", icon: <LogOut /> },
                ]}
                onAction={route}
              />
            </div>
          </header>
          {p.issues.map((i) => (
            <p key={i.name} className="shrink-0 bg-panel px-4 py-2 text-label text-critical-ink" role="status">
              {i.name} · {i.message}
            </p>
          ))}
          {p.task && (
            <div
              role="status"
              className="flex shrink-0 flex-wrap items-center justify-center gap-2 border-b border-line-soft bg-panel p-2 text-label"
            >
              {
                {
                  waiting: "Waiting for your agent",
                  acknowledged: "Request received",
                  ready: "Designs ready",
                  failed: "Request failed",
                }[p.task.status]
              }
              {planned.length > 0 && <span className="text-ink-muted">{planned.length} pending</span>}
              {p.task.message && <span className="max-w-sm truncate text-ink-muted">{p.task.message}</span>}
              {p.task.status === "ready" && p.task.first !== undefined ? (
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={() => {
                    update({ pick: [p.task!.first!] });
                    go("review");
                  }}
                >
                  Review new layout
                </Button>
              ) : (
                <Button size="xs" variant="ghost" onClick={() => go("connections")}>
                  Project agent
                </Button>
              )}
              {(p.task.status === "ready" || p.task.status === "failed") && (
                <Button size="xs" variant="ghost" onClick={() => commit({ action: "cancel" })}>
                  Dismiss
                </Button>
              )}
            </div>
          )}
          {!hasDesign && planned.length ? (
            <div className="canvas scroll grid min-h-0 flex-1 content-center gap-5 overflow-auto p-5 sm:grid-cols-2 lg:grid-cols-4">
              {planned.map((name) => (
                <div
                  key={name}
                  className="grid aspect-video place-items-center rounded-panel border border-dashed border-rail-strong text-body text-ink-muted"
                >
                  {name} · Pending
                </div>
              ))}
            </div>
          ) : !hasDesign ? (
            <div className="canvas scroll grid flex-1 place-items-center overflow-auto p-5">
              <div className="w-full max-w-md rounded-panel bg-panel p-6 shadow-resting">
                <EmptyState
                  title={p.screen}
                  description={
                    access.length
                      ? "Ask your project agent for the first eight layouts."
                      : "Connect your project agent to publish designs here."
                  }
                >
                  <Button onClick={() => go("connections")} leadingIcon={<Plug />}>
                    {access.length ? "Manage access" : "Connect agent"}
                  </Button>
                  <CopyButton label="Copy prompt" value={promptFor(p)} variant="secondary" />
                </EmptyState>
              </div>
            </div>
          ) : page === "layouts" ? (
            <Board
              key={key}
              planned={planned}
              {...editor}
              person={{ id: user.id, name: user.name }}
              onBranch={async (index) => {
                if (await commit({ action: "branch", index })) toast.success("Layout duplicated");
              }}
              onExplore={async (index) => {
                if (
                  await commit({
                    action: "request",
                    layout: index,
                    prompt:
                      "Explore eight variations of " +
                      namesOf(p)[index] +
                      " using the same content. Keep locked sections and address open feedback.",
                  })
                ) {
                  toast.success("Eight variations requested");
                }
              }}
            />
          ) : page === "elements" ? (
            <ElementsPanel key={key} {...editor} />
          ) : page === "review" ? (
            <WorkingCopy
              key={key}
              person={{ id: user.id, name: user.name }}
              commit={commit}
              {...editor}
              dark={dark}
              handoff={() => go("handoff")}
            />
          ) : (
            <Handoff p={p} review={() => go("review")} />
          )}
        </>
      )}
      {modal}
    </div>
  );
}
createRoot(document.getElementById("studio")!).render(
  <MotionConfig reducedMotion="user">
    <LayerContainer className="studio flex min-w-0 flex-col overflow-hidden bg-page text-ink">
      <Studio />
      <Toaster position="bottom-right" duration={3500} />
    </LayerContainer>
  </MotionConfig>,
);
