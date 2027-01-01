import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { localAssistant, type Assistant } from "./answers.ts";

export async function nodeAssistant(env: NodeJS.ProcessEnv) {
  if (env.STUDIO_CHAT_DISABLED === "1") return;
  return localAssistant(env) ?? (await onDevice());
}

const source = fileURLToPath(new URL("./on-device.swift", import.meta.url));
function infer(input?: string, signal?: AbortSignal) {
  return new Promise<string>((resolve, reject) => {
    const run = execFile(
      "/usr/bin/swift",
      input ? [source] : [source, "--check"],
      {
        signal,
        timeout: input ? 43000 : 12000,
        maxBuffer: 65536,
      },
      (error, output) => (error ? reject(Error("On-device model unavailable")) : resolve(output.trim())),
    );
    run.stdin?.on("error", () => {}).end(input);
  });
}

// Only Node hosts probe for a local model. A configured
// chat endpoint takes priority and the browser never gets its credentials.
export async function onDevice(): Promise<Assistant | undefined> {
  if (
    process.platform !== "darwin" ||
    !existsSync("/System/Library/Frameworks/FoundationModels.framework") ||
    !existsSync("/usr/bin/swift") ||
    (!existsSync("/Library/Developer/CommandLineTools/usr/bin/swift") &&
      !existsSync("/Applications/Xcode.app/Contents/Developer"))
  )
    return;
  try {
    await infer();
  } catch {
    return;
  }
  return {
    name: "On-device AI",
    run: ([system, board, ...turns], signal) => {
      const history = turns
        .slice(-7, -1)
        .map((m) => (m.role === "assistant" ? "Assistant" : "User") + ": " + m.content)
        .join("\n")
        .slice(-2200);
      return infer(
        JSON.stringify({
          instructions: system.content,
          input:
            board.content.slice(0, 4000) +
            "\n\nPrior conversation\n" +
            history +
            "\n\nAnswer this question in plain language: " +
            turns.at(-1)!.content.slice(0, 2300),
        }),
        signal,
      );
    },
  };
}
