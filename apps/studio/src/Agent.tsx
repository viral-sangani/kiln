import { useState } from "react";
import { Badge, Button, Card, CopyButton, RadioGroup, Textarea, toast } from "@kilnui/react/porcelain";
import { Check, CodeXml, Keyboard, LockKeyhole, Plug, Terminal, PanelsTopLeft } from "lucide-react";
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

export function Connections({
  p,
  update,
  access,
  refresh,
  commit,
}: {
  p?: Project;
  update?: (v: { agent: Project["agent"] }) => void;
  access: Access[];
  refresh: () => Promise<void>;
  commit?: Commit;
}) {
  const [selected, select] = useState<Project["agent"]>("T3 Code");
  const agent = p?.agent ?? selected;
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
          : "Use kiln_present for the first review and give me its URL. ") +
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
  const change = async (id?: string) => {
    set(true);
    try {
      if (id) {
        await api(p ? "boards/" + p.key + "/revoke" : "connections/revoke", { id });
        reveal("");
        issuedFor("");
        toast.success("Connection revoked");
      } else {
        const data = await api<{ token: string; projectId?: string }>(
          p ? "boards/" + p.key + "/grant" : "connections",
          { client: agent },
        );
        if (data.projectId) issuedFor(data.projectId);
        reveal(data.token);
      }
      await refresh();
    } catch (error) {
      report(error);
    } finally {
      set(false);
    }
  };
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center gap-2">
        {access.some((a) => a.used) ? (
          <Badge tone="success">Agent verified</Badge>
        ) : (
          <Badge>{access.length ? "Awaiting first call" : "No connection"}</Badge>
        )}
        <p className="wrap-anywhere text-label text-ink-muted">
          {p
            ? "Access is limited to " + p.name + "."
            : "Each token can access only the designs published through its connection."}
        </p>
      </div>
      <div className="grid items-start gap-5 @3xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 gap-4">
          <RadioGroup
            layout="cards"
            label="MCP client"
            value={agent}
            onValueChange={(value) =>
              update ? update({ agent: value as Project["agent"] }) : select(value as Project["agent"])
            }
            options={[
              { value: "T3 Code", label: "T3 Code", icon: <PanelsTopLeft /> },
              { value: "Claude Code", label: "Claude Code", icon: <Terminal /> },
              { value: "Codex", label: "Codex", icon: <CodeXml /> },
              { value: "Other MCP client", label: "Other MCP client", icon: <Keyboard /> },
            ]}
          />
          <Card className="min-w-0 gap-4! px-5">
            <h2 className="text-lead font-semibold">
              {agent === "Other MCP client" ? "Connect a client" : `Connect ${agent}`}
            </h2>
            <p className="text-label text-ink-muted">Keep the token private and out of version control.</p>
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
              <Button size="sm" disabled={busy} onClick={() => change()} leadingIcon={<Plug />}>
                {p ? "Create project token" : "Create agent token"}
              </Button>
            )}
            {aliasId && (
              <>
                <p className="wrap-anywhere text-label leading-5 text-ink-muted">
                  {agent === "T3 Code"
                    ? "Paste the setup prompt in your T3 project thread. Enter the token only in the private prompt."
                    : agent === "Other MCP client"
                      ? "Use Streamable HTTP. Send the bearer token in the Authorization header."
                      : `Set ${variable} to the token in the shell you use for ${agent}. Run this in the project folder and reopen the chat.`}
                </p>
                <pre
                  tabIndex={0}
                  className="whitespace-pre-wrap break-all rounded-control bg-inset p-3 text-caption leading-5"
                >
                  {command}
                </pre>
                <CopyButton
                  label={
                    agent === "T3 Code"
                      ? "Copy setup prompt"
                      : agent === "Other MCP client"
                        ? "Copy MCP URL"
                        : "Copy command"
                  }
                  value={command}
                  size="sm"
                  variant="secondary"
                />
              </>
            )}
          </Card>
          {access.map((a) => (
            <Card key={a.id} className="min-w-0 px-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <strong>
                    {a.client} · {a.id.slice(0, 6)}
                  </strong>
                  <p className="text-caption text-ink-muted">
                    {a.used ? "Last call " + new Date(a.used).toLocaleString() : "Awaiting first call"}
                  </p>
                </div>
                <Button size="xs" variant="outline" disabled={busy} onClick={() => change(a.id)}>
                  Revoke
                </Button>
              </div>
            </Card>
          ))}
        </div>
        {p && commit && (
          <div className="grid min-w-0 gap-4">
            <Card className="min-w-0 px-5">
              <h2 className="text-lead font-semibold">{p.screen}</h2>
              <RequestPanel p={p} commit={commit} showStatus />
            </Card>
            <Card className="px-5">
              <h2 className="text-lead font-semibold">Project access</h2>
              {[
                "Search the Kiln catalog",
                "Read boards and comments",
                "Publish layouts and replies",
                "Fetch approved source",
              ].map((s) => (
                <p className="flex items-center gap-2 text-label" key={s}>
                  <Check size={16} className="text-positive-ink" />
                  {s}
                </p>
              ))}
              <p className="flex items-center gap-2 text-label">
                <LockKeyhole size={16} />
                Only you can approve
              </p>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
