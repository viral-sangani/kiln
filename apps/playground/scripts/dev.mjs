import { createServer } from "vite";
import { mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { nodeAssistant } from "../../studio/server/on-device.ts";
import { studioHandler } from "../../studio/server/http.ts";

// Keep the SDK's Vite hot reload and mount the real Studio API under the production path.
const dir = process.env.STUDIO_DATA ?? join(homedir(), ".kiln", "studio");
mkdirSync(dir, { recursive: true, mode: 0o700 });
const app = studioHandler(join(dir, "studio.sqlite"), undefined, process.env.STUDIO_SIGNUP !== "closed", {
  assistant: await nodeAssistant(process.env),
});
const server = await createServer({
  plugins: [
    {
      name: "kiln-studio",
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          const path = new URL(req.url, "http://localhost").pathname;
          if (path === "/studio") {
            res.writeHead(307, { location: "/studio/" });
            res.end();
            return;
          }
          if (path.startsWith("/studio/")) return app.serve(req, res);
          next();
        });
        server.httpServer?.once("close", app.close);
      },
    },
  ],
});
await server.listen();
server.printUrls();
server.bindCLIShortcuts({ print: true });
