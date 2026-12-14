import { Button } from "@kiln/ui/porcelain";
import { Check, Copy } from "lucide-react";
import type { ThemeDemos } from "../demos";
import { FAILED_MESSAGE, useCopyPrompt } from "./CopyPrompt";
import { KilnLogo } from "./KilnLogo";
import { hrefOf } from "./route";

const quietLink =
  "rounded-chip px-1 text-label font-medium leading-5 text-ink-muted underline-offset-4 outline-none transition-colors hover:text-ink hover:underline focus-visible:ring-2 focus-visible:ring-signal";

/**
 * The start page (#/): the prompt and nothing in its way. Copy it, paste it into a coding agent, and the agent finds
 * the components from there. Browsing is one quiet link away: Components and Blocks. No site header, side navigation
 * or theme switch here; those belong to the browsing pages.
 */
export function Landing({ theme }: { theme: ThemeDemos }) {
  const { state, copy } = useCopyPrompt(theme);
  return (
    <main id="content" className="grid min-h-dvh place-items-center px-6 py-16">
      <div className="flex w-full max-w-sm flex-col items-center text-center">
        <KilnLogo className="size-12" />
        <h1 id="page-title" tabIndex={-1} className="mt-6 text-display font-semibold leading-10 tracking-[-0.02em] text-ink outline-none">
          Kiln
        </h1>
        <p className="mt-2 text-body-lg leading-6 text-ink-muted">Copy the prompt, give it to your coding agent, and ask for what you’re building.</p>

        <Button
          variant="primary"
          size="lg"
          shape="pill"
          className="mt-8 min-w-48"
          leadingIcon={state === "copied" ? <Check strokeWidth={2} /> : <Copy strokeWidth={1.75} />}
          onClick={copy}
        >
          {state === "copied" ? "Copied" : "Copy prompt"}
        </Button>
        {/* Always in the layout, so the links below don't jump when it speaks. */}
        <p role="status" className="mt-3 min-h-5 text-label leading-5 text-ink-muted">
          {state === "copied" ? "Prompt copied to the clipboard" : state === "failed" ? FAILED_MESSAGE : null}
        </p>

        <nav aria-label="Browse" className="mt-10 flex items-center gap-4">
          <a href={hrefOf({ page: "components" })} className={quietLink}>
            Components
          </a>
          <span aria-hidden className="size-1 rounded-full bg-line" />
          <a href={hrefOf({ page: "category", category: "blocks" })} className={quietLink}>
            Blocks
          </a>
        </nav>
      </div>
    </main>
  );
}
