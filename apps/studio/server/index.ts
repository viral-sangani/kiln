import { mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { nodeAssistant } from "./on-device.ts";
import { studio } from "./http.ts";

const dir = process.env.STUDIO_DATA ?? join(homedir(), ".kiln", "studio");
const port = Number(process.env.PORT ?? 4174);
const origin = process.env.STUDIO_ORIGIN;
process.umask(0o077);
mkdirSync(dir, { recursive: true, mode: 0o700 });
const assistant = await nodeAssistant(process.env);
const server = studio(join(dir, "studio.sqlite"), origin, process.env.STUDIO_SIGNUP !== "closed", {
  assistant,
});
server.listen(port, "127.0.0.1", () =>
  console.log("Kiln Studio listening at " + (origin ?? "http://127.0.0.1:" + port)),
);
for (const event of ["SIGTERM", "SIGINT"]) process.once(event, () => server.close());
