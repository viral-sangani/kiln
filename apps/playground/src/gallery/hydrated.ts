import { useSyncExternalStore } from "react";

const never = () => () => {};

/**
 * False on the server and while React takes over the page's ready-made HTML, true from then on (and from the start on
 * a page opened inside the site). For what only this browser knows, such as a saved choice: the first render must match
 * the HTML, which was built for everyone.
 */
export const useHydrated = () => useSyncExternalStore(never, () => true, () => false);
