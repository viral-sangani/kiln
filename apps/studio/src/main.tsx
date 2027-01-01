"use client";

import "./style.css";
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { LayerContainer } from "@kilnui/react";
import { MotionConfig } from "motion/react";
import {
  Button,
  Dialog,
  DropdownMenu,
  EmptyState,
  Toaster,
  type DropdownMenuEntry,
} from "@kilnui/react/porcelain";
import {
  CodeXml,
  History,
  LogOut,
  MessageCircle,
  Moon,
  Plug,
  Plus,
  Sun,
  Send,
  Monitor,
  Smartphone,
} from "lucide-react";
import { KilnLogo } from "../../playground/src/gallery/KilnLogo";
import { ExplainBoard, ExplainInput } from "./Explain";
import { Canvas } from "./Canvas";
import { Projects } from "./Projects";
import { NewProject } from "./Workspace";
import {
  displayName,
  namesOf,
  openThreads,
  type Device,
  type Changes,
  type NewBoard,
  type Project,
} from "./data";
import { api, base, report, useWorkspace, type Commit } from "./client";
import { Connections, RequestPanel } from "./Agent";
import { Auth, Welcome } from "./Auth";
import { Versions } from "./Versions";

function Studio() {
  const { data, status, refresh, commit: save, flush } = useWorkspace();
  const [selected, setKey] = useState(location.hash.slice(1));
  const [device, setDevice] = useState<Device>("desktop");
  const [dark, setDark] = useState(false);
  const [dialog, show] = useState("");
  const [jump, goToNote] = useState(0);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);
  useEffect(() => {
    if (data && !data.user) {
      setKey(location.hash.slice(1));
      show("");
      setDark(false);
    }
  }, [data?.user?.id]);
  useEffect(() => {
    const follow = () => {
      show("");
      setKey(location.hash.slice(1));
      goToNote(0);
      void refresh();
    };
    window.addEventListener("hashchange", follow);
    return () => window.removeEventListener("hashchange", follow);
  }, []);
  // Agent links and the very first delivery open directly. #projects is always
  // a way back to the gallery, even in a workspace with just one canvas.
  const sole = data?.user && data.boards.length === 1 ? data.boards[0] : undefined;
  useEffect(() => {
    if (!selected && sole && namesOf(sole).length && !dialog) {
      setKey(sole.key);
      history.replaceState(null, "", "#" + sole.key);
    }
  }, [selected, sole, dialog]);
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
  const p = projects.find((b) => b.key === selected);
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
  const add = async (values: NewBoard) => {
    try {
      await flush();
      const board = await api<Project>("boards", values);
      await refresh(true);
      show("");
      location.hash = board.key;
      return true;
    } catch (error) {
      report(error);
      return false;
    }
  };
  const unassigned = Object.entries(data.access)
    .filter(([id]) => !projects.some((board) => board.projectId === id))
    .flatMap(([, grants]) => grants);
  const access = p ? (data.access[p.projectId] ?? []) : unassigned;
  const commit: Commit = (op) => (p ? save(p.key, op) : Promise.resolve(false));
  const update = (changes: Changes) => void commit({ action: "patch", changes });
  const close = (open: boolean) => {
    if (!open) show("");
  };
  const modal =
    dialog === "input" && p?.explanation ? (
      <ExplainInput p={p} commit={commit} close={() => show("")} />
    ) : dialog === "connect" ? (
      <Connections key={p?.key} p={p} access={access} refresh={() => refresh(true)} onOpenChange={close} />
    ) : dialog === "request" && p ? (
      <Dialog title="Design request" open onOpenChange={close}>
        <RequestPanel p={p} commit={commit} showStatus />
      </Dialog>
    ) : dialog === "versions" && p ? (
      <Dialog title="Version history" size="lg" open onOpenChange={close}>
        <Versions p={p} />
      </Dialog>
    ) : dialog === "project" || dialog === "board" || dialog === "explain" ? (
      <NewProject
        initial={dialog === "explain" ? "explain" : "agent"}
        open
        close={() => show("")}
        add={add}
        parent={dialog === "board" ? p : undefined}
      />
    ) : null;
  if (!p && selected && selected !== "projects")
    return (
      <main className="canvas grid h-full place-items-center p-5">
        <EmptyState
          title="Board unavailable"
          description="Check the link or sign in with the account that owns this board."
        >
          <Button href="#projects">My projects</Button>
          <Button onClick={logout} variant="ghost">
            Sign out
          </Button>
        </EmptyState>
      </main>
    );
  if (!projects.length)
    return (
      <>
        <Welcome start={() => show("explain")} name={user.name} connect={() => show("connect")} logout={logout} />
        {modal}
      </>
    );
  const menu: DropdownMenuEntry[] = [
    ...(p?.explanation
      ? [{ id: "board", label: "New board", icon: <Plus /> }]
      : p
        ? [
            { id: "request", label: "Design request", icon: <Send /> },
            {
              id: "device",
              label: device === "desktop" ? "Phone previews" : "Desktop previews",
              icon: device === "desktop" ? <Smartphone /> : <Monitor />,
            },
            { id: "versions", label: "Version history", icon: <History />, disabled: !p.versions.length },
            { id: "board", label: "New board", icon: <Plus /> },
          ]
        : [{ id: "project", label: "New project", icon: <Plus /> }]),
    { id: "connect", label: p ? "Project agent" : "Connect agent", icon: <Plug /> },
    { id: "mode", label: dark ? "Light mode" : "Dark mode", icon: dark ? <Sun /> : <Moon /> },
    { type: "separator" },
    { id: "logout", label: "Sign out", icon: <LogOut /> },
  ];
  const comments = p ? openThreads(p).length : 0;
  const names = p ? namesOf(p) : [];
  const planned =
    p?.task?.status === "acknowledged"
      ? (p.task.planned?.filter((name) => !names.includes(name) && !p.issues.some((i) => i.name === name)) ?? [])
      : [];
  return (
    <div data-studio={p ? "canvas" : "projects"} className="flex min-h-0 flex-1 flex-col bg-panel">
      <header className="studio-header flex shrink-0 items-center gap-3 border-b border-line-soft bg-panel">
        <a
          href="#projects"
          aria-label="Kiln Studio projects"
          className="flex shrink-0 items-center gap-3 rounded-chip font-semibold tracking-[-.035em]"
        >
          <KilnLogo className="studio-logo" />
          {!p && "Kiln Studio"}
        </a>
        {p && (
          <>
            <a className="shrink-0 rounded-key text-body text-ink-muted hover:text-ink" href="#projects">
              Projects
            </a>
            <span aria-hidden className="font-normal text-ink-faint">
              /
            </span>
            <h1 className="min-w-0 truncate text-body-lg font-semibold tracking-tight">{displayName(p)}</h1>
          </>
        )}
        <div className="ms-auto flex shrink-0 items-center gap-3">
          {status === "Offline" && (
            <Button size="sm" variant="ghost" onClick={() => refresh(true)}>
              Reconnect
            </Button>
          )}
          {p?.explanation && (
            <Button
              variant="secondary"
              size="sm"
              leadingIcon={<CodeXml />}
              aria-label="Agent input"
              onClick={() => show("input")}
            >
              <span className="max-sm:hidden">Agent input</span>
            </Button>
          )}
          {p && names.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              leadingIcon={<MessageCircle />}
              className="text-ink-muted"
              aria-label={comments ? comments + " open comments, show next" : "Add comment"}
              onClick={() => goToNote((t) => t + 1)}
            >
              {comments || null}
            </Button>
          )}
          <DropdownMenu
            align="end"
            width={210}
            items={menu}
            onAction={(id) => {
              if (id === "logout") void logout();
              else if (id === "mode") setDark(!dark);
              else if (id === "device") setDevice(device === "desktop" ? "mobile" : "desktop");
              else show(id);
            }}
            trigger={
              <button
                type="button"
                title={user.name}
                aria-label="Workspace menu"
                className="studio-avatar grid place-items-center rounded-full text-body font-semibold"
              >
                {Array.from(user.name)[0]?.toUpperCase()}
              </button>
            }
          />
        </div>
      </header>
      {!p ? (
        <Projects projects={projects} updated={data.updated} />
      ) : (
        <>
          {p.issues.map((i) => (
            <p key={i.name} role="status" className="px-4 py-1 text-label text-critical-ink">
              {i.name} · {i.message}
            </p>
          ))}
          {p.task && (
            <div role="status" className="flex items-center justify-center gap-3 px-3 py-1 text-label">
              <span className="truncate">
                {
                  {
                    waiting: "Waiting for your agent",
                    acknowledged: "Request received",
                    ready: "Designs ready",
                    failed: "Request failed",
                  }[p.task.status]
                }
                {p.task.message && " · " + p.task.message}
              </span>
              <Button
                size="xs"
                variant="ghost"
                onClick={() =>
                  p.task?.status === "ready" || p.task?.status === "failed"
                    ? void commit({ action: "cancel" })
                    : show("request")
                }
              >
                {p.task.status === "ready" || p.task.status === "failed" ? "Dismiss" : "View request"}
              </Button>
            </div>
          )}
          {p.explanation ? (
            <ExplainBoard
              key={p.key}
              {...{ p, jump, commit }}
              saving={status === "Saving…"}
              person={{ id: user.id, name: user.name }}
              assistant={data.assistant}
            />
          ) : names.length ? (
            <Canvas
              key={p.key}
              assistant={data.assistant}
              saving={status === "Saving…"}
              {...{ p, update, device, setDevice, commit, dark, planned, jump }}
              person={{ id: user.id, name: user.name }}
            />
          ) : (
            <div className="canvas grid flex-1 place-items-center">
              <EmptyState title={planned.length ? planned.length + " designs pending" : "Waiting for designs"}>
                <Button variant="secondary" onClick={() => show(access.length ? "request" : "connect")}>
                  {access.length ? "Design request" : "Connect agent"}
                </Button>
              </EmptyState>
            </div>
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
