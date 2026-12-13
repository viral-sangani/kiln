/*
 * The scope every UI Stacks preview renders in. It is its own module so that the originals' stylesheet, like their
 * code, loads only when a preview is shown.
 */
import { useLayoutEffect, useRef, useState, type ComponentType } from "react";
import "./uistacks.css";

/*
 * The narrowest width at which the layouts that need scaling stay inside the card, with their menus and tooltips on
 * screen. A 390px phone leaves 314px; a 320px one only 244px, where those previews are scaled down.
 */
const NARROWEST = 304;

export function original(Scene: ComponentType) {
  return function UIStacksOriginal({ dark }: { dark: boolean }) {
    return (
      <div className={dark ? "uistacks-original dark" : "uistacks-original"}>
        <Scene />
      </div>
    );
  };
}

/** Like `original`, zoomed to fit when there is less than NARROWEST px. Upstream's popups allow for a zoomed parent. */
export function fitted(Scene: ComponentType) {
  return function FittedUIStacksOriginal({ dark }: { dark: boolean }) {
    const room = useRef<HTMLDivElement>(null);
    const [zoom, setZoom] = useState(1);
    useLayoutEffect(() => {
      const node = room.current;
      if (!node || typeof ResizeObserver === "undefined") return;
      const fit = () => setZoom(node.clientWidth ? Math.min(1, node.clientWidth / NARROWEST) : 1);
      fit();
      const observer = new ResizeObserver(fit);
      observer.observe(node);
      return () => observer.disconnect();
    }, []);
    return (
      <div ref={room} style={{ width: "100%", minWidth: 0 }}>
        <div className={dark ? "uistacks-original dark" : "uistacks-original"} style={zoom < 1 ? { width: NARROWEST, zoom } : undefined}>
          <Scene />
        </div>
      </div>
    );
  };
}
