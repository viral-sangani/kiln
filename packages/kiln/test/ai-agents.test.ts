// The pure helpers behind the AI agent pieces: reading a unified diff, and writing a duration.
import { describe, expect, it } from "vitest";
import { formatAgentDuration } from "../src/core/ai-agents.js";
import { fileDiffLines } from "../src/themes/porcelain/components/ai-agents/file-diff.js";

describe("fileDiffLines", () => {
  it("skips file headers, numbers lines from each hunk header and drops the no-newline note", () => {
    const diff = [
      "diff --git a/app.ts b/app.ts",
      "index 3b18e51..a9c4f02 100644",
      "--- a/app.ts",
      "+++ b/app.ts",
      "@@ -10,3 +10,4 @@ export function start() {",
      " const port = 3000;",
      "-listen(port);",
      "+listen(port, host);",
      "+log(`Listening on ${port}`);",
      "\\ No newline at end of file",
      "@@ -40,2 +41,2 @@",
      " }",
      "-export default start;",
      "+export { start };",
    ].join("\n");
    expect(fileDiffLines(diff).map(({ type, oldLine, newLine, content }) => [type, oldLine, newLine, content])).toEqual([
      ["context", 10, 10, "const port = 3000;"],
      ["removed", 11, undefined, "listen(port);"],
      ["added", undefined, 11, "listen(port, host);"],
      ["added", undefined, 12, "log(`Listening on ${port}`);"],
      ["context", 40, 41, "}"],
      ["removed", 41, undefined, "export default start;"],
      ["added", undefined, 42, "export { start };"],
    ]);
  });

  it("reads text with no hunk header from line 1, keeps blank lines, and accepts Windows line ends", () => {
    const lines = fileDiffLines("+const a = 1;\r\n\r\n-const b = 2;\r\n");
    expect(lines.map((l) => [l.type, l.oldLine, l.newLine, l.content])).toEqual([
      ["added", undefined, 1, "const a = 1;"],
      ["context", 1, 2, ""],
      ["removed", 2, undefined, "const b = 2;"],
    ]);
    expect(new Set(lines.map((l) => l.id)).size).toBe(3);
  });
});

describe("formatAgentDuration", () => {
  it("writes tenths under ten seconds, whole seconds under a minute, then minutes", () => {
    expect([0, 400, 2_640, 9_940, 14_200, 59_400, 65_000, 120_000, 3_725_000].map(formatAgentDuration)).toEqual([
      "0.0s",
      "0.4s",
      "2.6s",
      "9.9s",
      "14s",
      "59s",
      "1m 5s",
      "2m",
      "62m 5s",
    ]);
  });
});
