import { readFileSync } from "node:fs";
const root = new URL("../../../packages/kiln/", import.meta.url);
export function read(path: string) {
  return readFileSync(new URL(path, root), "utf8");
}
const source = (name: string) => readFileSync(new URL("../src/" + name + ".tsx", import.meta.url), "utf8");
const photo = (name: string) =>
  "data:image/webp;base64," +
  readFileSync(new URL("../../playground/src/styles/backdrop/" + name + ".webp", import.meta.url)).toString("base64");
export const versions: Record<string, string> = {};
for (const lib of ["react", "react-dom", "motion", "lucide-react", "tailwindcss"]) {
  versions[lib] = JSON.parse(
    readFileSync(new URL("../node_modules/" + lib + "/package.json", import.meta.url), "utf8"),
  ).version;
}
export const pieces = source("Pieces");
export const screens = {
  Folio: source("Folio"),
  Screen: source("Screen"),
  Coast: source("Coast")
    .replace(/^import light from .*$/m, "const light = " + JSON.stringify(photo("brofjorden-fog")) + ";")
    .replace(/^import night from .*$/m, "const night = " + JSON.stringify(photo("brofjorden")) + ";"),
};
