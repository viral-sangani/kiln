/*
 * beUI's overlays portal into document.body, outside the preview, where beUI's scoped styles and colours would not
 * reach them. port.mjs points those portals here instead: one `.beui-scope` element at the end of <body> that carries
 * the same styles, in the mode of the preview that last rendered (../../beui.tsx calls setBeuiPortalMode).
 */
let root: HTMLElement | null = null;
let dark = false;

const apply = () => root?.classList.toggle("beui-dark", dark);

export function beuiPortalRoot(): HTMLElement {
  if (!root || !root.isConnected) {
    root = document.createElement("div");
    root.className = "beui-scope beui-portal";
    root.dataset.original = "beui";
    document.body.appendChild(root);
  }
  apply();
  return root;
}

export function setBeuiPortalMode(next: boolean) {
  dark = next;
  apply();
}
