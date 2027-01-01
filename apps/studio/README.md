# Kiln Studio

Studio is a private web app for reviewing layouts and exploring diagrams and charts with your coding agent. The SDK and its [public documentation](https://kiln.sidemaxx.ing/) work without a Studio account.

## Choose a starting point

On [Kiln](https://kiln.sidemaxx.ing/) choose [UI SDK](https://kiln.sidemaxx.ing/sdk) for the public library or [Studio](https://kiln.sidemaxx.ing/studio/) for your private boards. Hosted Studio uses one-time invitation codes. A local account and its boards stay on the machine where you created them.

## Run it locally

Use Node 24 and pnpm 10. From the root of this checkout, run the following commands.

```sh
pnpm install --frozen-lockfile
pnpm studio
```

For the combined homepage run `pnpm dev` and use the printed address with `/studio/` appended. The standalone address is [local Studio](http://127.0.0.1:4174). Sign in once or register locally. Studio has no email verification or password recovery.

## Open an agent review

Ask your project agent to show a design in Kiln. Follow the private link it returns. Signing in takes you straight to that board. An empty inbox opens the first published design automatically. Choose **Projects** to return to the gallery. You can also open `#projects` on your Studio URL. Each card opens its canvas and shows up to three live previews, the design count, the last update time and any open comment threads. Press **/** to search by project or screen name.

For example, “Show eight ways to review subscription revenue. Reuse the same numbers. Include a chart-first view, a renewals table and a report. Wait for my review before changing files.”

Use pins on the canvas for feedback and follow-up questions. Open **Design request** from your avatar to ask your project agent for a revision. Manual starters are available under **Projects → avatar → New project**.

## Explain a diagram or chart

Choose **Create an explanation** in the empty inbox, or select **Explain · Diagrams and charts** under **New project** or **New board**. The starter shows a cache. Under **Agent input**, change the hit rate to 95%. The paths update together and the weighted response time drops from 96 ms to 39 ms. The JSON editor lets you replace the whole example.

- Click a node, arrow, chart title, bar or point to ask a question. You can also tab to it and press Enter. Press Enter in the composer to send or Shift+Enter for a new line. Keep asking in the same popup. Click the checkmark to resolve a thread and select the object again to reopen it.
- Choose **V** and drag a node or move a focused node with the arrow keys. Pan with **H**, sketch with **P**, or choose **Ask** with **C**. Pinch or use Ctrl/Command and the wheel to zoom. Press **0** to fit the drawing. Undo and redo work across reloads.
- Ask your connected project agent to call `kiln_project` with `guide: true`, adapt `explainExample` and pass it to `kiln_explain`. Studio arranges the objects. For example, this input publishes a flow and a chart together.

```json
{
  "batch": "orders-v1",
  "explanation": {
    "title": "How do orders reach the warehouse?",
    "caption": "Example data",
    "nodes": [
      { "id": "shop", "label": "Shop", "icon": "browser" },
      { "id": "warehouse", "label": "Warehouse", "icon": "box" }
    ],
    "edges": [{ "id": "send", "from": "shop", "to": "warehouse", "label": "Send order" }],
    "charts": [{
      "id": "volume", "title": "Orders sent", "type": "line",
      "points": [
        { "id": "mon", "label": "Monday", "value": 85 },
        { "id": "tue", "label": "Tuesday", "value": 114 }
      ]
    }]
  }
}
```

Provide nodes, charts, or both. Charts accept `bar` and `line` with an optional `unit`. Set a `weight` on every point to compute a weighted mean. A weighted point can name an `edge` to show its percentage on the diagram. Use unique IDs across the entire drawing. To revise, get the latest `board` and `seq` from `kiln_board`, then submit both with a fresh batch and the complete explanation. Retain IDs for the same objects. Resolve open questions before removing their objects.

## Replies inside pins

Each new comment on a design or explanation asks the available assistant for a reply in that pin. Studio supplies the current diagram and chart data or the selected design section and controls, plus up to 12 recent messages from that thread. The assistant cannot access the repository or edit a board. A failed request leaves the question saved. Choose **Retry reply** to try again.

- Local Studio and the combined dev server use the Mac's on-device model when Apple Intelligence, Foundation Models and Swift are available. It uses a shorter context window.
- To use an OpenAI-compatible chat endpoint, set `STUDIO_CHAT_URL` to the full chat completions URL and `STUDIO_CHAT_MODEL` to the model ID before starting Studio. Optionally set `STUDIO_CHAT_KEY` on the server. This endpoint takes priority and receives the context above. Set `STUDIO_CHAT_DISABLED=1` to disable automatic replies locally.
- The hosted Worker uses Cloudflare Workers AI when its AI binding is present.
- Without an automatic assistant, a connected project agent can answer using `kiln_reply`. It must be actively checking for feedback. **Copy prompt** gives you a message to resume a paused agent. The agent can use `kiln_wait_for_review` to listen for follow-ups and `kiln_board` to check which questions still need answers.

## Local T3 Code connection

Ask the agent to register the following stdio server for the current T3 project only, using `t3_mcp_server_update` with the project ID. Use the absolute paths to Node 24, this checkout's launcher and the target workspace. The last two arguments are the local Studio root URL and the display name.

```sh
node /path/to/kiln/apps/studio/server/local-agent.ts /path/to/workspace http://127.0.0.1:4174/ "My app"
```

For a combined server use its actual URL, for example `http://localhost:5174/studio/`. Run Studio and the launcher under the same OS user and with the same `STUDIO_DATA` directory. The launcher uses that user's private SQLite store. On first publish it binds the workspace's canonical path to the single local Studio account. It refuses to guess if several accounts exist. Each workspace gets its own grant, with no password or bearer token passed to the agent. Use **Project agent → Manage access → Revoke** to disable it. Revocation survives restarts. To reconnect after revocation, pair over HTTP.

## Hosted or remote T3 Code connection

The hosted MCP endpoint is `https://kiln.sidemaxx.ing/studio/mcp`. It accepts Streamable HTTP with an `Authorization: Bearer <project token>` header. Use the token issued by Studio for this project. Your Studio password and browser session do not authorize MCP requests.

Choose **Connect agent** in the empty inbox or from the avatar menu on **Projects**, select **T3 Code** and create an agent token. Paste the setup prompt into the project thread and enter the token only in the private secret prompt. The new connection starts with no boards and cannot see any existing designs. For an existing project, open its canvas and choose **Project agent** from the avatar menu. The panel shows the most recently active client and when it last called Studio. **Connected** means the client has made an authenticated call. A new token shows **Awaiting first call** until then.

Use **Manage access** to review all connections, add a client or revoke an individual connection. When the project has no connection, choose **Connect agent**. Use **Design request** in the avatar menu to request changes.

The board refreshes about every two seconds while visible. An active agent can use `kiln_wait_for_review` to wait up to 25 seconds for a change. A disconnected or idle thread needs **Copy resume prompt**. A timeout never grants approval.

## Other MCP clients

1. Use **Connect agent** to issue a token for new reviews, or **Project agent → Manage access → Add client** to add another client to an existing project. Choose your client. Copy the token before leaving.
2. Set the environment variable shown under the token. The name includes a project-specific suffix. Use your shell's secret prompt or a local secret manager. Keep the token out of chat, commits and shared MCP configuration.
3. Copy Studio's command into a terminal in the target project. Run it once in the environment with the token. Claude Code uses local scope and saves the expanded authorization header locally. Codex reads the named environment variable when it starts. For another client, configure Streamable HTTP at `/studio/mcp` on the combined site or `/mcp` on the standalone server with an `Authorization: Bearer <token>` header. The client must be able to reach the Studio server.
4. Restart the client if needed. Ask it to use `kiln_present` for a new review or `kiln_board` for an existing one.
5. Under **Manage access**, confirming **Revoke** disables a token on subsequent calls. Removing a client entry alone leaves its token valid.

For example, ask the agent to “Open my Orders board with kiln_board, read the guide and publish eight ways to review the same orders. Keep the same fixtures across all eight. Wait for my approval before editing any files.”

## Review a design

The canvas has two areas, **Review** and **Final**. Pan with the hand tool or a trackpad. Pinch to zoom or use Ctrl/Command and the wheel. Press **0** to fit the board and **1** for actual size. Drag a design to move it. On a phone, drag its title and swipe elsewhere to pan. Use the arrow keys on a focused design to move it. Shift-click another design to select a pair for grouping.

Press **Ctrl+Z** (Mac **⌘Z**) to undo a canvas edit, or add **Shift** to redo it. There are also Undo and Redo buttons on the canvas. Text fields keep their own undo behavior. History follows the board across reloads and holds up to 50 edits (1 MiB). A new agent publication or reply starts a fresh history so undo cannot remove agent work. Moving a design to Final can be undone without deleting its approved file. Copies referenced by a saved version or submitted request stay available.

Double-click a design or choose **Open preview** from its menu to interact with it and try phone and desktop widths. Use the same menu to duplicate a design or ask your project agent for eight variations.

Press **C** or choose the comment tool, then click the design where the feedback belongs. Each pin stays with its design as it moves. Click the pin to reply, resolve it or request a revision. The comment count in the header steps through open threads. Your agent reads requests on its next MCP call.

**Move to Final approves a version.** Drag a design into Final or use its menu. Studio saves the exact TSX, fixture data, open notes, theme, mode, SDK source hash and dependencies. The agent can retrieve the newest approval or use the revision number in `finals` for a particular design. Moving a design back to Review withdraws it from the current selection while preserving historical exports. Open **Version history** from your avatar to download an approved file. Approving never edits project files or deploys a site.

## Agent tools

| Tool | Purpose |
| --- | --- |
| `kiln_project` | List the project's boards, active request IDs, themes and SDK version. Set `guide: true` to get examples for `kiln_present` and `kiln_explain`. |
| `kiln_explain` | Create or update a diagram or chart from structured data. Share the private URL. |
| `kiln_present` | Publish a new review with a screen name, batch key, sections and one to eight directions. Returns a private URL. Identical retries reuse the board. |
| `kiln_create_board` | Start a separate screen in the connected project. |
| `kiln_board` | Read selections, controls, locks, feedback and section IDs. Set `guide: true` for a sample submission. Pass `layout` for an original. |
| `kiln_catalog` | Search the generated Kiln catalog by theme, layer and query or fetch an example and API by slug. Use `start` for pagination. |
| `kiln_publish` | Append one to eight directions. Reuse a batch key for an identical retry. Use the current `requestId` and `complete: false` until the final batch of a request. |
| `kiln_wait_for_review` | Pass the last board sequence as `after`. The response includes open notes, references, the current request and approval. |
| `kiln_request_status` | Acknowledge a request with optional planned layout names, or explain a failure. |
| `kiln_report_issue` | Show an unpublished direction's error. Publishing that name clears the issue. |
| `kiln_reply` | Answer in the original popup. Pass `board`, `seq`, `body` and the `designKey`, `region` and `commentId` from `review.questions`. |
| `kiln_handoff` | Read an approved artifact. Use an ID from `parts` for a specific `part`. Pin the revision and append the returned source chunks using `next` as `start` until `next` is null. |

## Publishing a design

Start with `kiln_project({ guide: true })`. This read works before there are boards. Adapt the returned `example` to your task, choose a fresh batch key and pass it to `kiln_present`. The example compares a stacked inventory screen with a split layout using the same records. Share the returned URL. For revisions, call `kiln_board` with the returned board ID and `guide: true`, then use `kiln_publish` to append alternatives.

If a client is missing `kiln_explain` after an upgrade, refresh its MCP tool list or reconnect it. Existing project tokens work after the upgrade.

The [schema](server/schema.ts) describes the allowed sections and placements. The [renderer](src/Screen.tsx) uses Kiln components and blocks. The [subscription starter](server/subscriptions.ts) shows a complete eight-layout batch.

- Choose a structured section such as `RecordsTable`, `KpiRow`, `Sidebar`, `Navigation`, `FunnelChart` or `Activity` for project sample data. Place a `Group` before its children and set their `parent` to the group ID. Up to three ancestor groups can be nested. Group layouts include `stack`, `split`, `sidebar` and `grid`. Each placement may override density, spacing and typography independently.
- Choose `CatalogExample` with a slug from `kiln_catalog` to embed an existing SDK example, including any of the 45 blocks. These demos use their own fixture data. The browser loads a trusted local module by slug. The server embeds the selected examples in approved source.
- Omit `position` to place each new direction automatically. For an arranged board, pass `position: { x, y, group }` in desktop pixels. Artboards are 672 × 465 and group names are optional.
- Use permanent IDs across directions. Give changed content a new ID. For control variations, reuse a `Controls` section and choose treatment indices 0 through 7 for Button, Badge or Input.
- Only send sample data. Code, raw HTML, arbitrary props, external imports and untrusted CSS cannot be submitted. Connect real services during implementation.

## Storage and hosting

Studio runs as one Node process on loopback. SQLite stores projects and approvals under `~/.kiln/studio` by default. Set `STUDIO_DATA` to an absolute persistent directory to move it and `PORT` to change the port. Back up the directory with Studio stopped. Passwords use salted scrypt hashes. Session and project tokens are stored as digests. Sign out to end a browser session. Project grants remain valid until revoked.

For a private host, build from a checkout with `pnpm build` and run `pnpm --filter @kiln/studio start` there. Keep the checkout and installed dependencies available. Use a same-host HTTPS reverse proxy, forward the original Host and Origin, and set `STUDIO_ORIGIN` to the exact HTTPS origin without a trailing slash. Set `STUDIO_SIGNUP=closed` after creating owner accounts. Keep this single-instance app behind access controls. The Cloudflare deployment uses the existing Kiln Worker. Static pages, Studio assets and the SDK are built together. Hosted Studio stores state in a SQLite Durable Object. Only `/studio/api/*` and `/studio/mcp` go to Studio's server.

From the repository root run `pnpm build` to create the deployable site. In `apps/playground`, run `pnpm exec cf deploy --prebuilt --dry-run` to check it. CI deploys the prebuilt output after the tests pass on main. The `STUDIO_INVITE_HASH` Worker secret holds a SHA-256 hex digest of a random invitation code. Anyone who knows an unused code can create one account. Rotating the secret enables one more signup without disabling existing accounts. An absent secret closes registration. Keep plaintext invitations and deployment secrets out of the repository.

## Checks

`pnpm --filter @kiln/studio check` runs type checking, the client build, server and MCP integration tests, independent TypeScript checks of exported designs, and a Chrome workflow with axe. The root `pnpm check` orders these builds automatically. Tests create their own databases and credentials and leave local client configuration alone.
