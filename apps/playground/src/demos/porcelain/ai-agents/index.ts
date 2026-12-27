import type { DemoEntry } from "../../types";

export default [
  {
    slug: "approval-request",
    name: "Approval request",
    origin: "ported",
    summary: "Asks a person to allow or deny an action an AI agent wants to take, with its risk and the details.",
    keywords: ["human in the loop", "permission prompt", "tool call approval", "consent", "allow or deny", "agent action", "risk level"],
    span: "wide",
  },
  {
    slug: "tool-call",
    name: "Tool call",
    origin: "ported",
    summary: "One call an AI agent makes to a tool, with its status and timing, and its arguments and result folded underneath.",
    keywords: ["function call", "tool result", "tool use", "MCP call", "terminal output", "agent step", "collapsible log"],
    span: "wide",
  },
  {
    slug: "file-diff",
    name: "File diff",
    origin: "ported",
    summary: "An agent's change to one file as a unified diff, with line numbers, folded unchanged lines and accept or reject.",
    keywords: ["code diff", "unified diff", "code review", "patch", "changes", "git diff", "accept changes", "edit preview"],
    span: "wide",
  },
  {
    slug: "agent-activity",
    name: "Agent activity",
    origin: "ported",
    summary: "What an AI agent is doing, step by step and as it happens, that folds into a one-line summary when the run ends.",
    keywords: ["agent steps", "chain of thought", "run log", "activity feed", "agent progress", "working indicator", "trace"],
    span: "wide",
  },
  {
    slug: "todo-list",
    name: "Todo list",
    origin: "ported",
    summary: "An agent's plan as a checklist whose tasks move from to do to in progress to done, with a running count.",
    keywords: ["task list", "agent plan", "checklist", "progress steps", "plan of action", "to-do", "task tracker"],
  },
  {
    slug: "ai-sidebar",
    name: "AI sidebar",
    origin: "ported",
    summary: "A tree of an agent's projects, folders, files and bookmarks that you can drag into place, move with the keyboard, rename in place and act on from a row menu.",
    keywords: ["file tree", "resource tree", "drag and drop tree", "project explorer", "chat history sidebar", "folders", "sortable tree", "workspace files"],
    span: "normal",
  },
] satisfies DemoEntry[];
