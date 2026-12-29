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

- **Button study**, **Portfolio dashboard** and **Retreat landing page** each start with eight interactive examples. You can try every review step without an agent.
- **Blank board** starts with your screen name and theme. Use **Connect agent** to publish your own designs. A project can have several boards. Use the project picker to add a board with the same project access.

## Design chat

Open **Design chat** on a board. On the hosted site, **Studio AI** sends the message, recent chat, selected design and review notes to Cloudflare Workers AI when you press Send. Use example data and omit sensitive content. The assistant can answer questions or append structured designs for review. A daily limit of 20 generations per account applies.

**Project agent** stores your message on this board. A connected client reads it through `kiln_board` and answers through `kiln_reply` with `region: "$chat"`. Use the resume prompt if needed. This option is also available locally. Any agent with a project token can read board chat.

## Connect a conversation

1. Go to **Project agent**, choose the client and select **Create project token**. Copy it before leaving. A token grants access to every board in that project.
2. Set the environment variable shown under the token. The name includes a project-specific suffix. Use your shell's secret prompt or a local secret manager. Keep the token out of chat, commits and shared MCP configuration.
3. Copy Studio's command into a terminal in the target project. Run it once in the environment with the token. Claude Code uses local scope and saves the expanded authorization header locally. Codex reads the named environment variable when it starts. For another client, configure Streamable HTTP at `/studio/mcp` on the combined site or `/mcp` on the standalone server with an `Authorization: Bearer <token>` header. The client must be able to reach the Studio server.
4. Restart the client if needed. Copy **Agent prompt** from Studio into the existing project conversation. The project agent generates the designs. Studio does not need model credentials or repository access.
5. The first authenticated MCP call changes the connection status. **Revoke** disables a token on subsequent calls. Removing a client entry alone leaves its token valid.

For example, ask the agent to “Open my Orders board with kiln_board, read the guide and publish eight ways to review the same orders. Keep the same fixtures across all eight. Wait for my approval before editing any files.”

## Review a design

Choose two directions to compare. **Combine** lets you assemble sections from both agent layouts or combine two examples from the same starter. Bookmarks keep a shortlist. Change the theme across the board or clear **All layouts** to change only the active direction. **Components** offers eight treatments each for the Button, Badge and Input slots. A slot appears in context wherever the agent placed it.

Open **Review** to pin a comment on a section, choose the desktop or phone preview, save a revision, or compare a saved revision with the draft. A section lock requires new submissions to keep its immutable content and placement. A control lock preserves its treatment. Unlock the relevant item before requesting a conflicting change.

**Request revision** records a brief for the next tool call. An idle agent needs the resume prompt. You can cancel a request, see a failure, or review the new directions as they arrive. Comments stay on their original design. An open thread also follows its section ID to the requested revision when that ID survives.

**Approve** saves the exact TSX, fixture data, unresolved notes, theme, mode, catalog source hash and dependency versions. An earlier approval remains retrievable by revision number. Use **Handoff** to download the file or copy a prompt for implementation. Approval never edits project files. The interactive preview uses the SDK running in Studio, so the stored source and dependency versions are authoritative across upgrades.

## Agent tools

| Tool | Purpose |
| --- | --- |
| `kiln_project` | List the project's boards, active request IDs, themes and SDK version. |
| `kiln_create_board` | Start a separate screen in the connected project. |
| `kiln_board` | Read selections, controls, locks, feedback and section IDs. Set `guide: true` for a sample submission. Pass `layout` for an original. |
| `kiln_catalog` | Search the generated Kiln catalog by theme, layer and query or fetch an example and API by slug. Use `start` for pagination. |
| `kiln_publish` | Append one to eight directions. Reuse a batch key for an identical retry. Use the current `requestId` and `complete: false` until the final batch of a request. |
| `kiln_request_status` | Acknowledge a request with optional planned layout names, or explain a failure. |
| `kiln_report_issue` | Show an unpublished direction's error. Publishing that name clears the issue. |
| `kiln_reply` | Reply to an existing thread at a specific board sequence number. |
| `kiln_handoff` | Read an approved artifact. Append the returned source chunks using `next` as `start` until `next` is null. |

The catalog covers the full SDK. The live agent renderer accepts only the structured sections defined in [the schema](server/schema.ts) and implemented in [Screen](src/Screen.tsx). These include standalone controls, headings, heroes, cards, KPIs, charts, lists, settings, tables, progress, checklists, forms, FAQs and empty states. Share section data across directions and vary the order, width, alignment and surface. For a button study, reuse one `Controls` section with `controls: ["Button"]` and set `treatments.Button` from 0 to 7 on eight directions. The same approach works for Badge and Input. Give changed content a new ID. Use safe sample data. The renderer does not execute uploaded JavaScript, arbitrary HTML, CSS or external URLs. Buttons show example interactions. Connect real services during implementation.

## Storage and hosting

Studio runs as one Node process on loopback. SQLite stores projects and approvals under `~/.kiln/studio` by default. Set `STUDIO_DATA` to an absolute persistent directory to move it and `PORT` to change the port. Back up the directory with Studio stopped. Passwords use salted scrypt hashes. Session and project tokens are stored as digests. Sign out to end a browser session. Project grants remain valid until revoked.

For a private host, build from a checkout with `pnpm build` and run `pnpm --filter @kiln/studio start` there. Keep the checkout and installed dependencies available. Use a same-host HTTPS reverse proxy, forward the original Host and Origin, and set `STUDIO_ORIGIN` to the exact HTTPS origin without a trailing slash. Set `STUDIO_SIGNUP=closed` after creating owner accounts. Keep this single-instance app behind access controls. The Cloudflare deployment uses the existing Kiln Worker. Static pages, Studio assets and the SDK are built together. Hosted Studio stores state in a SQLite Durable Object. Only `/studio/api/*` and `/studio/mcp` go to Studio's server.

From the repository root run `pnpm build` to create the deployable site. In `apps/playground`, run `pnpm exec cf deploy --prebuilt --dry-run` to check it. CI deploys the prebuilt output after the tests pass on main. The `STUDIO_INVITE_HASH` Worker secret holds a SHA-256 hex digest of a random invitation code. Anyone who knows an unused code can create one account. Rotating the secret enables one more signup without disabling existing accounts. An absent secret closes registration. Keep plaintext invitations and deployment secrets out of the repository.

## Checks

`pnpm --filter @kiln/studio check` runs type checking, the client build, server and MCP integration tests, independent TypeScript checks of exported designs, and a Chrome workflow with axe. The root `pnpm check` orders these builds automatically. Tests create their own databases and credentials and leave local client configuration alone.
