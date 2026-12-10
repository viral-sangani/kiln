// Helpers for the components that take or show files: File dropzone, Prompt input and Message. Pure functions, no
// styles. Tested in packages/kiln/test/files.test.ts.

/** A file size as people read it: 900 → "900 B", 1536 → "1.5 KB", 48 × 1024 → "48 KB", 2_400_000 → "2.3 MB". */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "";
  // Anything that would round to 1000 or more of a unit moves to the next one.
  if (bytes < 999.5) return `${Math.round(bytes)} B`;
  const units = ["KB", "MB", "GB", "TB"];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 999.5 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value >= 10 ? Math.round(value) : Math.round(value * 10) / 10} ${units[unit]}`;
}

/** True for an image MIME type, such as "image/png". Images get a thumbnail instead of a file glyph. */
export function isImageType(type: string | undefined): boolean {
  return typeof type === "string" && type.startsWith("image/");
}

/**
 * Whether a file matches an `accept` list, as `<input type="file" accept>` reads it: extensions (".pdf"), exact types
 * ("application/pdf") and wildcards ("image/*"), separated by commas. An empty or missing list accepts everything. The
 * picker filters on its own; dropped and pasted files go through this.
 */
export function acceptsFile(file: { name: string; type?: string }, accept: string | undefined): boolean {
  const rules = (accept ?? "")
    .split(",")
    .map((rule) => rule.trim().toLowerCase())
    .filter(Boolean);
  if (rules.length === 0) return true;
  const name = file.name.toLowerCase();
  const type = (file.type ?? "").toLowerCase();
  return rules.some((rule) => {
    if (rule.startsWith(".")) return name.endsWith(rule);
    if (rule.endsWith("/*")) return type.startsWith(rule.slice(0, -1));
    return type === rule;
  });
}
