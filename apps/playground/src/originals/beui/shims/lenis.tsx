/*
 * Stands in for lenis and lenis/react, which beUI's SmoothScroll wraps. Lenis eases wheel scrolling; this keeps the
 * native scroll and reports it in Lenis' shape (scroll, progress, velocity, scrollTo), so components that read the
 * smooth-scroll state still work. What is lost is only the wheel easing itself.
 */
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";

export interface LenisLike {
  scroll: number;
  limit: number;
  progress: number;
  velocity: number;
  scrollTo: (target: number | string | HTMLElement, options?: { offset?: number; immediate?: boolean }) => void;
}
export default LenisLike;

type Source = Window | HTMLElement;
const Ctx = createContext<Source | null>(null);

function read(source: Source) {
  if (source instanceof Window) {
    return { y: window.scrollY, max: Math.max(0, document.documentElement.scrollHeight - window.innerHeight) };
  }
  return { y: source.scrollTop, max: Math.max(0, source.scrollHeight - source.clientHeight) };
}

export function ReactLenis({ root, className, children }: { root?: boolean; className?: string; options?: unknown; children?: ReactNode }) {
  const [el, setEl] = useState<HTMLDivElement | null>(null);
  if (root) return <Ctx.Provider value={typeof window === "undefined" ? null : window}>{children}</Ctx.Provider>;
  return (
    <Ctx.Provider value={el}>
      <div ref={setEl} className={className}>
        {children}
      </div>
    </Ctx.Provider>
  );
}

export function useLenis(callback?: (instance: LenisLike) => void): LenisLike | undefined {
  const source = useContext(Ctx);
  const cb = useRef(callback);
  cb.current = callback;
  const [instance, setInstance] = useState<LenisLike>();
  useEffect(() => {
    if (!source) return;
    let lastY = read(source).y;
    let lastT = performance.now();
    const lenis: LenisLike = {
      scroll: lastY,
      limit: read(source).max,
      progress: 0,
      velocity: 0,
      scrollTo(target, options) {
        const offset = options?.offset ?? 0;
        let top: number;
        if (typeof target === "number") top = target;
        else {
          const node = typeof target === "string" ? document.querySelector(target) : target;
          if (!(node instanceof HTMLElement)) return;
          top = source instanceof Window ? node.getBoundingClientRect().top + window.scrollY : node.offsetTop;
        }
        source.scrollTo({ top: top + offset, behavior: options?.immediate ? "auto" : "smooth" });
      },
    };
    const onScroll = () => {
      const { y, max } = read(source);
      const now = performance.now();
      lenis.velocity = ((y - lastY) / (now - lastT || 16)) * 16;
      lenis.scroll = y;
      lenis.limit = max;
      lenis.progress = max > 0 ? y / max : 0;
      lastY = y;
      lastT = now;
      cb.current?.(lenis);
    };
    onScroll();
    source.addEventListener("scroll", onScroll, { passive: true });
    setInstance(lenis);
    return () => source.removeEventListener("scroll", onScroll);
  }, [source]);
  return instance;
}
