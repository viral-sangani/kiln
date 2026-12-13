/** Loads another address in full: how the playground moves to another theme, since each compiles its own stylesheet.
 * One function, so tests can stand in for a navigation that jsdom can't do. */
export function loadPage(href: string) {
  location.assign(href);
}
