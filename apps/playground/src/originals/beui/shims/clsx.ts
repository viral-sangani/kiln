/* Stands in for clsx (beUI's lib/utils.ts): joins the truthy class names from strings, arrays and objects. */
export type ClassValue = string | number | bigint | boolean | null | undefined | ClassValue[] | Record<string, unknown>;

export function clsx(...inputs: ClassValue[]): string {
  const out: string[] = [];
  const add = (value: ClassValue) => {
    if (!value) return;
    if (typeof value === "string" || typeof value === "number" || typeof value === "bigint") out.push(String(value));
    else if (Array.isArray(value)) value.forEach(add);
    else if (typeof value === "object") for (const key in value) if (value[key]) out.push(key);
  };
  inputs.forEach(add);
  return out.join(" ");
}

export default clsx;
