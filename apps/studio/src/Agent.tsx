import { useState } from "react";
import { Badge, Button, Card, CopyButton, RadioGroup, Textarea, toast } from "@kilnui/react/porcelain";
import { PageHeader } from "@kilnui/react/porcelain/blocks";
import { ArrowRight, Check, CodeXml, Keyboard, LockKeyhole, Plug, Terminal } from "lucide-react";
import { api, base, report, type Commit } from "./client";
import { namesOf, promptFor, type Access, type Page, type Project } from "./data";

export function RequestPanel({ p, commit }: { p: Project; commit: Commit }) {
  const [message, write] = useState(p.request);
  const task = p.task;
  const active = task?.status === "waiting" || task?.status === "acknowledged";
  const [saving, set] = useState(false);
  const submit = async () => {
    set(true);
    await commit(
      active
        ? { action: "cancel" }
        : {
            action: "request",
            prompt:
              message.trim() ||
              (namesOf(p).length
                ? "Use the selected layouts and address the unresolved comments."
                : "Propose eight distinct layouts with the same sample content."),
          },
    );
    set(false);
  };
  return (
    <div className="grid min-w-0 gap-3">
      {task && (
        <div role="status" className="grid gap-2 text-label">
          <strong>
            {
              {
                waiting: "Waiting for your agent",
                acknowledged: "Agent acknowledged",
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
          label={namesOf(p).length ? "What should change?" : "What should your agent design?"}
          value={message}
          onValueChange={write}
          maxLength={4000}
          minRows={2}
          maxRows={5}
          placeholder={
            namesOf(p).length ? "Keep the chart. Try a tighter header." : "Explore eight layouts for this screen."
          }
        />
      )}
      <Button disabled={saving} size="sm" onClick={submit} variant={active ? "secondary" : "primary"}>
        {active ? "Cancel request" : namesOf(p).length ? "Request revision" : "Request designs"}
      </Button>
      <CopyButton
        value={promptFor(active ? p : { ...p, request: message })}
        label={active ? "Copy resume prompt" : "Copy agent prompt"}
        variant="secondary"
        size="sm"
      />
      <p className="text-caption text-ink-muted">
        Your agent reads requests and comments on its next tool call. Paste the prompt into {p.agent} to resume an
        idle conversation.
      </p>
    </div>
  );
}

export function Connections({
  p,
  update,
  go,
  access,
  refresh,
  commit,
}: {
  p: Project;
  update: (v: { agent: Project["agent"] }) => void;
  go: (page: Page) => void;
  access: Access[];
  refresh: () => Promise<void>;
  commit: Commit;
}) {
  const [secret, reveal] = useState("");
  const [busy, set] = useState(false);
  const endpoint = location.origin + base + "mcp";
  const variable = "KILN_" + p.projectId.slice(0, 8).toUpperCase() + "_TOKEN";
  const alias = "kiln-" + p.projectId.slice(0, 8);
  const command =
    p.agent === "Claude Code"
      ? "claude mcp add --transport http --scope local " +
        alias +
        " " +
        endpoint +
        ' --header "Authorization: Bearer $' +
        variable +
        '"'
      : p.agent === "Codex"
        ? "codex mcp add " + alias + " --url " + endpoint + " --bearer-token-env-var " + variable
        : endpoint;
  const change = async (id?: string) => {
    set(true);
    try {
      if (id) {
        await api("boards/" + p.key + "/revoke", { id });
        reveal("");
        toast.success("Project token revoked");
      } else {
        const data = await api<{ token: string }>("boards/" + p.key + "/grant", { client: p.agent });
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
    <PageHeader
      className="rounded-panel shadow-resting"
      breadcrumbs={[{ label: p.name }, { label: "Connections" }]}
      title="Project agent"
      headingLevel={1}
      condense={false}
      description={"Grant access to the boards in " + p.name + " only."}
      status={
        access.some((a) => a.used) ? (
          <Badge tone="success">Agent verified</Badge>
        ) : (
          <Badge>{access.length ? "Awaiting first call" : "No connection"}</Badge>
        )
      }
      primaryAction={{ id: "open", label: "Open board", onSelect: () => go("layouts"), icon: <ArrowRight /> }}
    >
      <div className="grid items-start gap-5 @3xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 gap-4">
          <RadioGroup
            layout="cards"
            label="Coding client"
            value={p.agent}
            onValueChange={(agent) => update({ agent: agent as Project["agent"] })}
            options={[
              { value: "Claude Code", label: "Claude Code", icon: <Terminal /> },
              { value: "Codex", label: "Codex", icon: <CodeXml /> },
              { value: "Other MCP client", label: "Other MCP client", icon: <Keyboard /> },
            ]}
          />
          <Card className="min-w-0 gap-4! px-5">
            <h2 className="text-lead font-semibold">Connect {p.agent}</h2>
            <p className="text-label text-ink-muted">
              Create a token for this project. Keep it private and out of version control.
            </p>
            {secret ? (
              <div className="grid min-w-0 gap-2 rounded-control bg-inset p-3">
                <strong className="text-label">Copy now. This token is shown once.</strong>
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
                Create project token
              </Button>
            )}
            <p className="wrap-anywhere text-label leading-5 text-ink-muted">
              {p.agent === "Other MCP client"
                ? "Set up Streamable HTTP with the token as the Authorization bearer header."
                : "Set " +
                  variable +
                  " in the shell where you start " +
                  p.agent +
                  ". Run this command from the project folder and reopen the conversation."}
            </p>
            <pre
              tabIndex={0}
              className="whitespace-pre-wrap break-all rounded-control bg-inset p-3 text-caption leading-5"
            >
              {command}
            </pre>
            <CopyButton
              label={p.agent === "Other MCP client" ? "Copy MCP URL" : "Copy command"}
              value={command}
              size="sm"
              variant="secondary"
            />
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
        <div className="grid min-w-0 gap-4">
          <Card className="min-w-0 px-5">
            <h2 className="text-lead font-semibold">{p.screen}</h2>
            <RequestPanel p={p} commit={commit} />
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
      </div>
    </PageHeader>
  );
}
