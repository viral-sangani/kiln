import type { ThemeDemos } from "../demos";
import { hrefOf } from "./route";

/** An address that names no page, component or block. */
export function NotFoundPage({ theme }: { theme: ThemeDemos }) {
  return (
    <header className="pt-8 lg:pt-10">
      <h1 id="page-title" tabIndex={-1} className="text-display font-semibold leading-10 tracking-[-0.02em] text-ink outline-none">
        Page not found
      </h1>
      <p className="mt-2 text-body leading-6 text-ink-muted">
        <a
          href={hrefOf({ page: "components" }, theme)}
          className="rounded-chip font-medium text-ink underline decoration-ink-faint underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-signal"
        >
          Browse the components
        </a>
      </p>
    </header>
  );
}
