/*
 * Where the vendored Arc components put their layers. Arc portals menus, sheets and tooltips into document.body,
 * outside any scope, so its tokens would not reach them. ArcScope (../scope.tsx) provides a host element on the body
 * that carries the scope's class and theme; the Radix shims and the rewritten createPortal calls render into it.
 */
import { createContext, useContext, type ReactNode } from "react";
import { createPortal } from "react-dom";

export const PortalHostContext = createContext<HTMLElement | null>(null);

/** The nearest ArcScope's portal host, or the body outside one. */
export function usePortalHost(): HTMLElement | null {
  const host = useContext(PortalHostContext);
  return host ?? (typeof document === "undefined" ? null : document.body);
}

function ArcPortal({ children, container }: { children: ReactNode; container?: Element | DocumentFragment | null }) {
  const host = usePortalHost();
  const target = container ?? host;
  return target ? createPortal(children, target) : null;
}

/** Drop-in for `createPortal(node, document.body)`: renders the node into the scope's portal host. */
export function createArcPortal(children: ReactNode) {
  return <ArcPortal>{children}</ArcPortal>;
}

export { ArcPortal };
