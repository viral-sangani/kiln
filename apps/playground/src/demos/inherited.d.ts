/** The Kiln themes that extend Porcelain, in package export order (vite.config.ts). */
declare module "virtual:kiln-inherited-themes" {
  const themes: Omit<import("./types").ThemeDemos, "demos">[];
  export default themes;
}
