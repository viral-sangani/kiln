import type { ThemeDemos } from "./demos";

/** A step of adding Kiln to a React project by hand: what it does, and the command to run in the project's root. */
export interface InstallStep {
  label: string;
  command: string;
}

export const REPO = "https://github.com/viral-sangani/kiln";
/** The newest release's tarball. Running its CLI with npx needs no clone and no install. */
export const LATEST = `${REPO}/releases/latest/download/kiln-ui.tgz`;

/** The one command that adds Kiln, with a theme, to the project in the current folder. */
export const installCommand = (theme: Pick<ThemeDemos, "id">) => `npx -y ${LATEST} install ${theme.id}`;

/** How a person adds Kiln to a project themselves. Agents get the same from the prompt (prompt.ts). */
export function installSteps(theme: ThemeDemos): InstallStep[] {
  return [
    { label: "Add Kiln to your React project", command: installCommand(theme) },
    { label: "Use a component", command: `import { Button } from "@kilnui/react/${theme.id}";` },
  ];
}
