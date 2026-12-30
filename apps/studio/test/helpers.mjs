import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

export async function connect(origin, token) {
  const client = new Client({ name: "studio-check", version: "1" });
  await client.connect(
    new StreamableHTTPClientTransport(new URL(origin + "/mcp"), {
      requestInit: { headers: { Authorization: "Bearer " + token } },
    }),
  );
  return client;
}
export async function call(client, name, args = {}) {
  const out = await client.callTool({ name, arguments: args });
  if (out.isError) throw Error(out.content[0].text);
  return out.structuredContent;
}
export function example(board) {
  return {
    board,
    batch: "first",
    labels: { Button: "Download", Input: "Find a plan", Badge: "Live" },
    sections: [
      { id: "intro", type: "Heading", title: "Revenue", controls: ["Badge", "Button"] },
      {
        id: "totals",
        type: "KpiRow",
        title: "Overview",
        points: [
          { label: "Monthly revenue", value: 15240, delta: 4.7 },
          { label: "Paid seats", value: 834, delta: 2.6 },
        ],
      },
      {
        id: "chart",
        type: "LineChart",
        title: "Net growth",
        points: [9, 12, 11, 19, 24, 20, 29].map((value, i) => ({ label: "Week " + (i + 1), value })),
      },
      {
        id: "plans",
        type: "Table",
        title: "Plans",
        controls: ["Input"],
        rows: [
          { label: "Personal", value: "112 seats" },
          { label: "Pro", value: "642 seats" },
          { label: "Team", value: "80 seats" },
        ],
      },
    ],
    directions: [
      ["Overview", "intro", "totals", "chart", "plans"],
      ["Focus", "intro", "chart", "totals", "plans"],
      ["Split", "intro", "chart:half", "plans:half", "totals"],
      ["Ledger", "intro", "plans:wide", "totals:third", "chart"],
      ["Panorama", "intro", "chart", "plans:half", "totals:half"],
      ["Details", "intro:third", "totals:wide", "plans", "chart"],
      ["Compare", "intro", "totals", "chart:wide", "plans:third"],
      ["Summary", "intro", "plans:half", "chart:half", "totals"],
    ].map(([name, ...cells]) => ({
      name,
      placements: cells.map((cell) => {
        const [id, width] = cell.split(":");
        return { id, width };
      }),
    })),
  };
}

export { buttonStudy as controls } from "../server/boards.ts";

export async function approved(client, board) {
  const first = await call(client, "kiln_handoff", { board });
  let start = first.next;
  let source = first.source;
  while (start !== null) {
    const page = await call(client, "kiln_handoff", { board, revision: first.revision, start });
    if (page.next !== null && page.next <= start) throw Error("Non-advancing handoff");
    source += page.source;
    start = page.next;
  }
  return { ...first, source, next: null };
}
