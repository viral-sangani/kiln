# Kiln Studio

Studio is a private web app for trying layouts with your existing coding agent. The SDK and its [public documentation](https://kiln.sidemaxx.ing/) work without a Studio account.

## Choose a starting point

On [Kiln](https://kiln.sidemaxx.ing/) choose [UI SDK](https://kiln.sidemaxx.ing/sdk) for the public library or [Studio](https://kiln.sidemaxx.ing/studio/) for your private boards. Hosted Studio uses one-time invitation codes. A local account and its boards stay on the machine where you created them.

## Run it locally

Use Node 24 and pnpm 10. From the root of this checkout, run the following commands.

```sh
pnpm install --frozen-lockfile
pnpm studio
```

For the combined homepage, run `pnpm dev` instead and open the printed address. For standalone use, open [Studio](http://127.0.0.1:4174), create an account, then choose **New project**. The email is your local sign-in identifier. This version has no email verification or password recovery.

- **Subscription dashboard**, **Button study**, **Portfolio dashboard** and **Retreat landing page** each start with eight interactive examples. You can try every review step without an agent.
- **Blank board** starts with your screen name and theme. Use **Connect agent** to publish your own designs. A project can have several boards. Use the project picker to add a board with the same project access.

## Use a T3 Code thread

Your existing project thread is the conversation. Studio displays the work, collects feedback and stores approved code. Studio has no model credentials or repository access.

1. Create a project and open **Project agent**. Choose **T3 Code**. Select **Create project token**. Keep the token somewhere private until setup is complete. It is displayed once.
2. Copy **Setup prompt** to the T3 Code thread in the project where you plan to implement the design. This prompt contains the server URL and board ID. The token stays out of the prompt.
3. Supply the token in the private secret prompt. The agent sets up a project-scoped MCP connection. Check that Studio shows **Agent verified** after the first call. If you change machines, make sure the agent can reach the Studio URL.
4. Ask for alternatives in T3. For example, “Show eight ways to review subscription revenue. Reuse the same numbers. Include a chart-first view, a renewals table and a report. Wait for my review before changing files.”
5. Follow the board link. The link opens that board after sign-in and grants no access by itself. Open **Design brief** to send your selection, locked sections and unresolved notes back to the project.

The board refreshes about every two seconds while visible. An active agent can use `kiln_wait_for_review` to wait up to 25 seconds for a change. A disconnected or idle thread needs **Copy resume prompt**. A timeout never grants approval.

## Other MCP clients

1. Go to **Project agent**, choose the client and select **Create project token**. Copy it before leaving. A token grants access to every board in that project.
2. Set the environment variable shown under the token. The name includes a project-specific suffix. Use your shell's secret prompt or a local secret manager. Keep the token out of chat, commits and shared MCP configuration.
3. Copy Studio's command into a terminal in the target project. Run it once in the environment with the token. Claude Code uses local scope and saves the expanded authorization header locally. Codex reads the named environment variable when it starts. For another client, configure Streamable HTTP at `/studio/mcp` on the combined site or `/mcp` on the standalone server with an `Authorization: Bearer <token>` header. The client must be able to reach the Studio server.
4. Restart the client if needed. Copy **Agent prompt** from Studio into the existing project conversation. The project agent generates the designs. Studio does not need model credentials or repository access.
5. The first authenticated MCP call changes the connection status. **Revoke** disables a token on subsequent calls. Removing a client entry alone leaves its token valid.

For example, ask the agent to “Open my Orders board with kiln_board, read the guide and publish eight ways to review the same orders. Keep the same fixtures across all eight. Wait for my approval before editing any files.”

## Review a design

Drag artboards by their headers. Pan with a trackpad or the hand tool. Pinch to zoom or use Ctrl/Command and the wheel. Select a layout and use the arrow keys to move it. Press **0** to fit the board or **1** for actual size. Use the layout menu to duplicate a direction, group a selected pair or request eight variations. Duplicates keep their own theme, controls and review history.

Choose two directions to compare. **Combine** lets you assemble sections from both agent layouts or combine two examples from the same starter. Bookmarks keep a shortlist. Change the theme across the board or clear **All layouts** to change only the active direction. **Components** offers eight treatments each for the Button, Badge and Input slots. A slot appears in context wherever the agent placed it.

Use the comment icon on a layout to add a note on the canvas. Open **Review** to pin a comment on a section, choose the desktop or phone preview, save a revision, or compare a saved revision with the draft. A section lock requires new submissions to keep its immutable content and placement. A control lock preserves its treatment. Unlock the relevant item before requesting a conflicting change.

**Request revision** records a brief for the next tool call. **Explore 8 section variations** targets the selected section and asks the project agent to keep the surrounding design. An idle agent needs the resume prompt. You can cancel a request, see a failure, or review the new directions as they arrive. Comments stay on their original design. An open thread also follows its section ID to the requested revision when that ID survives.

**Approve** saves the exact TSX, fixture data, unresolved notes, theme, mode, catalog source hash and dependency versions. An earlier approval remains retrievable by revision number. Use **Handoff** to download the full screen, a section with its descendants, or a single control. Approvals created before partial export support retain their original full file. Copy the implementation prompt to the same project thread. In **Compare build**, choose a local screenshot for each device to compare it with the approved design. Screenshots stay in browser memory and disappear when you leave this view. Approval never edits project files. The interactive preview uses the SDK running in Studio, so the stored source and dependency versions are authoritative across upgrades.

## Agent tools

| Tool | Purpose |
| --- | --- |
| `kiln_project` | List the project's boards, active request IDs, themes and SDK version. |
| `kiln_create_board` | Start a separate screen in the connected project. |
| `kiln_board` | Read selections, controls, locks, feedback and section IDs. Set `guide: true` for a sample submission. Pass `layout` for an original. |
| `kiln_catalog` | Search the generated Kiln catalog by theme, layer and query or fetch an example and API by slug. Use `start` for pagination. |
| `kiln_publish` | Append one to eight directions. Reuse a batch key for an identical retry. Use the current `requestId` and `complete: false` until the final batch of a request. |
| `kiln_wait_for_review` | Pass the last board sequence as `after`. The response includes open notes, references, the current request and approval. |
| `kiln_request_status` | Acknowledge a request with optional planned layout names, or explain a failure. |
| `kiln_report_issue` | Show an unpublished direction's error. Publishing that name clears the issue. |
| `kiln_reply` | Reply to an existing thread at a specific board sequence number. |
| `kiln_handoff` | Read an approved artifact. Use an ID from `parts` for a specific `part`. Pin the revision and append the returned source chunks using `next` as `start` until `next` is null. |

## Publishing a design

The [schema](server/schema.ts) describes the allowed sections and placements. The [renderer](src/Screen.tsx) uses Kiln components and blocks. The [subscription starter](server/subscriptions.ts) shows a complete eight-layout batch.

- Choose a structured section such as `RecordsTable`, `KpiRow`, `Sidebar`, `Navigation`, `FunnelChart` or `Activity` for project sample data. Place a `Group` before its children and set their `parent` to the group ID. Up to three ancestor groups can be nested. Group layouts include `stack`, `split`, `sidebar` and `grid`. Each placement may override density, spacing and typography independently.
- Choose `CatalogExample` with a slug from `kiln_catalog` to embed an existing SDK example, including any of the 44 blocks. These demos use their own fixture data. The browser loads a trusted local module by slug. The server embeds the selected examples in approved source.
- Omit `position` to place each new direction automatically. For an arranged board, pass `position: { x, y, group }` in desktop pixels. Artboards are 672 × 465 and group names are optional.
- Use permanent IDs across directions. Give changed content a new ID. For control variations, reuse a `Controls` section and choose treatment indices 0 through 7 for Button, Badge or Input.
- Only send sample data. Code, raw HTML, arbitrary props, external imports and untrusted CSS cannot be submitted. Connect real services during implementation.

## Storage and hosting

Studio runs as one Node process on loopback. SQLite stores projects and approvals under `~/.kiln/studio` by default. Set `STUDIO_DATA` to an absolute persistent directory to move it and `PORT` to change the port. Back up the directory with Studio stopped. Passwords use salted scrypt hashes. Session and project tokens are stored as digests. Sign out to end a browser session. Project grants remain valid until revoked.

For a private host, build from a checkout with `pnpm build` and run `pnpm --filter @kiln/studio start` there. Keep the checkout and installed dependencies available. Use a same-host HTTPS reverse proxy, forward the original Host and Origin, and set `STUDIO_ORIGIN` to the exact HTTPS origin without a trailing slash. Set `STUDIO_SIGNUP=closed` after creating owner accounts. Keep this single-instance app behind access controls. The Cloudflare deployment uses the existing Kiln Worker. Static pages, Studio assets and the SDK are built together. Hosted Studio stores state in a SQLite Durable Object. Only `/studio/api/*` and `/studio/mcp` go to Studio's server.

From the repository root run `pnpm build` to create the deployable site. In `apps/playground`, run `pnpm exec cf deploy --prebuilt --dry-run` to check it. CI deploys the prebuilt output after the tests pass on main. The `STUDIO_INVITE_HASH` Worker secret holds a SHA-256 hex digest of a random invitation code. Anyone who knows an unused code can create one account. Rotating the secret enables one more signup without disabling existing accounts. An absent secret closes registration. Keep plaintext invitations and deployment secrets out of the repository.

## Checks

`pnpm --filter @kiln/studio check` runs type checking, the client build, server and MCP integration tests, independent TypeScript checks of exported designs, and a Chrome workflow with axe. The root `pnpm check` orders these builds automatically. Tests create their own databases and credentials and leave local client configuration alone.
