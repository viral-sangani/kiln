/**
 * Token themes share the component source and its Markdown page. The CLI and the public site's
 * static build present the same example, with the theme selected by the reader. Leave source
 * paths untouched so a link into the repository always points at the actual implementation.
 */
export function catalogPage(markdown, theme, item) {
  if (!theme?.extends || item.doc !== `catalog/${theme.extends}/${item.slug}.md`) return markdown;
  return markdown
    .replaceAll(/@kilnui\/react\/porcelain(?![\w-])/g, () => theme.imports.components)
    .replaceAll(/\bPorcelain\b/g, () => theme.name)
    .replace(/^(Live demo: https?:\/\/[^/\s]+)\//m, (_, host) => `${host}/${theme.id}/`);
}
