import { useRef, useState } from "react";
import {
  Badge,
  Button,
  Card,
  ConfirmButton,
  CopyButton,
  Dialog,
  Select,
  Textarea,
  toast,
} from "@kilnui/react/porcelain";
import { CodeXml, Keyboard, Plug, Plus, Terminal, PanelsTopLeft } from "lucide-react";
import { age, useNow } from "./time";
import { api, base, report, type Commit } from "./client";
import { isFrozen, namesOf, promptFor, type Access, type Project } from "./data";

export function RequestPanel({
  p,
  commit,
  showStatus = false,
  region,
}: {
  p: Project;
  commit: Commit;
  showStatus?: boolean;
  region?: string;
}) {
  const [message, write] = useState("");
  const task = p.task;
  const active = task?.status === "waiting" || task?.status === "acknowledged";
  const [saving, set] = useState(false);
  const submit = async (explore?: string) => {
    set(true);
    const ok = await commit(
      active
        ? { action: "cancel" }
        : {
            action: "request",
            target: explore,
            prompt: explore
              ? (
                  "Explore eight alternatives for " +
                  explore +
                  ". Keep the rest of the layout and data unchanged. " +
                  message.trim()
                ).slice(0, 4000)
              : message.trim() ||
                (namesOf(p).length
                  ? "Use the selected layouts and address the unresolved comments."
                  : "Propose eight distinct layouts with the same sample content."),
          },
    );
    if (ok) write("");
    set(false);
  };
  return (
    <div className="grid min-w-0 gap-3">
      {showStatus && task && (
        <div role="status" className="grid gap-2 text-label">
          <strong>
            {
              {
                waiting: "Waiting for your agent",
                acknowledged: "Request received",
                ready: "Ready to review",
                failed: "Request failed",
              }[task.status]
            }
          </strong>
          {task.message && <span className="wrap-anywhere text-ink-muted">{task.message}</span>}
        </div>
      )}
      {active ? (
        <p className="wrap-anywhere text-label">{task.prompt}</p>
      ) : (
        <Textarea
          label={namesOf(p).length ? "Requested changes" : "Design request"}
          value={message}
          onValueChange={write}
          maxLength={4000}
          minRows={2}
          maxRows={5}
          placeholder={namesOf(p).length ? "Make the header smaller" : "Design a sales dashboard"}
        />
      )}
      <Button disabled={saving} size="sm" onClick={() => submit()} variant={active ? "secondary" : "primary"}>
        {active ? "Cancel request" : namesOf(p).length ? "Request revision" : "Request designs"}
      </Button>
      {region && !active && !isFrozen(p, region) && (
        <Button disabled={saving} size="sm" variant="secondary" onClick={() => submit(region)}>
          Explore 8 section variations
        </Button>
      )}
      <CopyButton
        value={promptFor(active ? p : { ...p, request: message })}
        label={active ? "Copy resume prompt" : "Copy agent prompt"}
        variant="secondary"
        size="sm"
      />
      <p className="text-caption text-ink-muted">
        {active
          ? "If your agent is idle, paste the resume prompt in your project thread."
          : "Open comments and locks are included."}
      </p>
    </div>
  );
}

const clients = [
  { value: "T3 Code", label: "T3 Code", icon: <PanelsTopLeft /> },
  { value: "Claude Code", label: "Claude Code", icon: <Terminal /> },
  { value: "Codex", label: "Codex", icon: <CodeXml /> },
  { value: "Other MCP client", label: "Other MCP client", icon: <Keyboard /> },
];

// The inbox names a new project after its client until it has a project name.
function scopeName(p: Project) {
  return clients.some((c) => c.value === p.name) ? "This project" : p.name;
}

type ConnectionProps = {
  p?: Project;
  access: Access[];
  refresh: () => Promise<void>;
  onOpenChange: (open: boolean) => void;
};

function ConnectionStatus({
  project,
  access,
  manage,
}: {
  project: string;
  access: Access[];
  manage: () => void;
}) {
  const now = useNow();
  // A newly issued token must not displace a client that has actually called Studio.
  const last = access.reduce<Access | undefined>(
    (latest, a) => (!latest || (a.used ?? 0) > (latest.used ?? 0) ? a : latest),
    undefined,
  );
  return (
    <div className="pt-0.5">
      <Card className="px-6 py-6! max-[380px]:p-4!">
        <div data-agent-status="" className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 wrap-anywhere">
            <h3 className="text-heading font-semibold leading-tight tracking-tight">
              {last?.client ?? "No connection"}
            </h3>
            <p className="mt-1 text-body text-ink-muted">
              {project} only
              {last?.used != null && (
                <>
                  {" "}
                  · Last active{" "}
                  <time title={new Date(last.used).toLocaleString()} dateTime={new Date(last.used).toISOString()}>
                    {age(last.used, now, true)}
                  </time>
                </>
              )}
              {access.length > 1 && <> · {access.length} connections</>}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {last &&
              (last.used !== null ? (
                <Badge tone="success" dot>
                  Connected
                </Badge>
              ) : (
                <Badge>Awaiting first call</Badge>
              ))}
            <Button size="sm" variant="outline" className="ring-1 ring-ink" onClick={manage}>
              {last ? "Manage access" : "Connect agent"}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}

export function Connections({ p, access, refresh, onOpenChange }: ConnectionProps) {
  const heading = useRef<HTMLSpanElement>(null);
  const [view, show] = useState<"status" | "manage" | "setup">(p ? "status" : access.length ? "manage" : "setup");
  const revoke = async (id: string) => {
    await api(p ? "boards/" + p.key + "/revoke" : "connections/revoke", { id });
    await refresh();
    toast.success("Connection revoked");
    if (access.length === 1) show(p ? "status" : "setup");
  };
  const title =
    view === "status"
      ? "Project agent"
      : view === "manage"
        ? "Manage access"
        : access.length && p
          ? "Add client"
          : "Connect agent";
  return (
    <Dialog
      open
      onOpenChange={onOpenChange}
      size="lg"
      view={view}
      initialFocus={p ? heading : undefined}
      title={
        <span
          tabIndex={-1}
          ref={heading}
          className="block text-heading leading-tight tracking-tight outline-none"
        >
          {title}
        </span>
      }
      className="bg-page!"
    >
      {view === "status" && p ? (
        <ConnectionStatus
          project={scopeName(p)}
          access={access}
          manage={() => show(access.length ? "manage" : "setup")}
        />
      ) : view === "manage" ? (
        <div className="grid min-w-0 gap-5">
          <p className="wrap-anywhere text-body text-ink-muted">
            {p
              ? "Clients can read project boards and comments, publish designs and replies, and download approved code. Only you can approve."
              : "Each client can access only the designs published through its connection."}
          </p>
          <ul
            aria-label="Client access"
            className="divide-y divide-line rounded-panel bg-panel px-4 shadow-resting max-[380px]:px-3"
          >
            {access.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div className="min-w-0">
                  <h3 className="font-semibold">
                    {a.client}
                    {access.some((other) => other.client === a.client && other.id !== a.id) && (
                      <span className="ms-2 font-mono text-caption font-normal text-ink-muted">
                        {a.id.slice(0, 6)}
                      </span>
                    )}
                  </h3>
                  <p className="mt-1 text-label text-ink-muted">
                    {a.used !== null ? "Last active " + new Date(a.used).toLocaleString() : "Awaiting first call"}
                  </p>
                </div>
                <ConfirmButton
                  label="Revoke"
                  prompt="Revoke?"
                  confirmLabel="Yes"
                  pendingLabel="Revoking"
                  doneLabel="Revoked"
                  errorLabel="Couldn't revoke"
                  onConfirm={() => revoke(a.id)}
                />
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center justify-between gap-2">
            {p && (
              <Button variant="ghost" size="sm" onClick={() => show("status")}>
                Back
              </Button>
            )}
            <Button className="ms-auto" size="sm" leadingIcon={<Plus />} onClick={() => show("setup")}>
              Add client
            </Button>
          </div>
        </div>
      ) : (
        <ClientSetup
          p={p}
          refresh={refresh}
          back={access.length ? () => show("manage") : p ? () => show("status") : undefined}
        />
      )}
    </Dialog>
  );
}

function ClientSetup({ p, refresh, back }: Pick<ConnectionProps, "p" | "refresh"> & { back?: () => void }) {
  const [agent, select] = useState<Project["agent"]>(p?.agent ?? "T3 Code");
  const [issued, issuedFor] = useState("");
  const aliasId = (p?.projectId ?? issued).slice(0, 8);
  const [secret, reveal] = useState("");
  const [busy, set] = useState(false);
  const endpoint = location.origin + base + "mcp";
  const variable = "KILN_" + aliasId.toUpperCase() + "_TOKEN";
  const alias = "kiln-" + aliasId;
  const command =
    agent === "T3 Code"
      ? "Connect Kiln Studio to this T3 project only. Use request_secret to collect my project token privately. Use t3_mcp_server_update with this project ID, name " +
        alias +
        ", URL " +
        endpoint +
        " and an Authorization header using the secret reference with prefix 'Bearer '. Verify with kiln_project. " +
        (p
          ? "Open board " + p.key + " with kiln_board, guide enabled. "
          : "Use kiln_present for designs or kiln_explain for diagrams and charts. Give me the board URL. ") +
        "Wait for my brief before publishing or editing files."
      : agent === "Claude Code"
        ? "claude mcp add --transport http --scope local " +
          alias +
          " " +
          endpoint +
          ' --header "Authorization: Bearer $' +
          variable +
          '"'
        : agent === "Codex"
          ? "codex mcp add " + alias + " --url " + endpoint + " --bearer-token-env-var " + variable
          : endpoint;
  const create = async () => {
    set(true);
    try {
      const data = await api<{ token: string; projectId?: string }>(
        p ? "boards/" + p.key + "/grant" : "connections",
        { client: agent },
      );
      if (data.projectId) issuedFor(data.projectId);
      reveal(data.token);
      await refresh();
    } catch (error) {
      report(error);
    } finally {
      set(false);
    }
  };
  const label =
    agent === "T3 Code" ? "Copy setup prompt" : agent === "Other MCP client" ? "Copy MCP URL" : "Copy command";
  return (
    <div className="grid min-w-0 gap-5">
      <Select
        label="MCP client"
        value={agent}
        disabled={busy || !!secret}
        onValueChange={(value) => select(value as Project["agent"])}
        options={clients}
      />
      {secret ? (
        <div className="grid min-w-0 gap-2 rounded-control bg-inset p-3">
          <strong className="text-label">Copy this token now. It appears only once.</strong>
          <code data-token="" className="break-all select-all text-caption">
            {secret}
          </code>
          <div className="flex flex-wrap gap-2">
            <CopyButton label="Copy token" value={secret} size="sm" />
            <Button size="sm" variant="ghost" onClick={() => reveal("")}>
              Hide token
            </Button>
          </div>
        </div>
      ) : (
        <p className="wrap-anywhere text-body text-ink-muted">
          {p ? scopeName(p) + " only." : "This token starts a separate project."} Keep it private.
        </p>
      )}
      {aliasId && (
        <div className="grid min-w-0 justify-items-start gap-3">
          <p className="wrap-anywhere text-body text-ink-muted">
            {agent === "T3 Code"
              ? "Paste the setup prompt in your T3 project thread. Enter the token only in the private prompt."
              : agent === "Other MCP client"
                ? "Use Streamable HTTP. Send the bearer token in the Authorization header."
                : `Set ${variable} to the token in the shell you use for ${agent}. Run this in the project folder and reopen the chat.`}
          </p>
          <details className="min-w-0 w-full text-label">
            <summary className="cursor-pointer">
              {agent === "T3 Code" ? "Setup prompt" : agent === "Other MCP client" ? "MCP URL" : "Command"}
            </summary>
            <pre
              tabIndex={0}
              className="mt-2 whitespace-pre-wrap break-all rounded-control bg-inset p-3 text-caption leading-5"
            >
              {command}
            </pre>
          </details>
          <CopyButton label={label} value={command} size="sm" variant="secondary" />
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        {back && (
          <Button size="sm" variant="ghost" disabled={busy} onClick={back}>
            Back
          </Button>
        )}
        {!secret && (
          <Button className="ms-auto" size="sm" disabled={busy} onClick={create} leadingIcon={<Plug />}>
            {p ? "Create project token" : "Create agent token"}
          </Button>
        )}
      </div>
    </div>
  );
}
