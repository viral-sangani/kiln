import type { ThemeDemos } from "./demos";

/** A step of adding Kiln to a React project by hand: what it does, and the command to run in the project's root. */
export interface InstallStep {
  label: string;
  command: string;
}

const REPO = "https://github.com/viral-sangani/kiln";

/** How a person adds Kiln to a project themselves. Agents get the same from the prompt (prompt.ts). */
export function installSteps(theme: ThemeDemos): InstallStep[] {
  return [
    { label: "Get Kiln", command: `git clone --depth 1 ${REPO} ~/kiln && pnpm --dir ~/kiln install` },
    { label: "Add it to your project", command: `node ~/kiln/packages/kiln/bin/kiln.mjs install ${theme.id}` },
  ];
}
