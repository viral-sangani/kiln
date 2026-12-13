/*
 * beUI highlights agent code with shiki, which the playground does not have. Its loader treats a failed highlighter as
 * "highlighting is decoration: the code still renders as plain text" (upstream components/agents/agent-code.tsx), so
 * this highlighter always fails and those previews show beUI's unhighlighted fallback.
 */
export type Highlighter = never;

export function createHighlighter(_options: unknown): Promise<Highlighter> {
  return Promise.reject(new Error("shiki is not bundled in the Kiln playground"));
}
