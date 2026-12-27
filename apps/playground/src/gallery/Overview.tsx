import { Button, Card, CopyButton, SegmentedControl, Switch } from "@kilnui/react/porcelain";
import { ArrowUpRight, Check, Copy } from "lucide-react";
import { Suspense } from "react";
import { CATEGORIES, THEMES, type Demo, type ThemeDemos } from "../demos";
import { installSteps, REPO } from "../install";
import { FAILED_MESSAGE, useCopyPrompt } from "./CopyPrompt";
import { GitHubMark } from "./KilnLogo";
import { Live } from "./Live";
import { countLabel, coverOf, demosIn } from "./meta";
import { hrefOf } from "./route";
import { stageProps } from "./stage";
import { StageSkin } from "./StageSkin";

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal";

/**
 * The home page (/), which is also the catalog's index. The top is the Copy prompt hero, about 70% of the first screen
 * with the header: the two themes side by side, the same small interface in each, and the prompt for the chosen one.
 * Below it, every category with a live cover in that theme, then how to add Kiln to a project by hand. /components is
 * the same page, scrolled to the categories (see page-change.ts).
 */
export function Overview({ theme }: { theme: ThemeDemos }) {
  const categories = CATEGORIES.filter((c) => demosIn(theme, c.id).length > 0);
  return (
    <>
      <Hero theme={theme} />

      <section aria-labelledby="catalog-title">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h2 id="catalog-title" tabIndex={-1} className="scroll-mt-20 text-heading font-semibold leading-8 tracking-[-0.01em] text-ink outline-none">
            Components
          </h2>
          <p className="text-label leading-5 text-ink-muted">
            {theme.demos.length} in {categories.length} categories, shown in {theme.meta.name}
          </p>
        </div>
        <ul className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {categories.map((category) => {
            const cover = coverOf(theme, category.id);
            return (
              <li key={category.id} className="relative flex min-w-0 flex-col rounded-panel bg-panel p-1.5 shadow-resting transition-shadow hover:shadow-floating">
                {cover && <Cover theme={theme} demo={cover.demo} scale={cover.scale} />}
                <div className="flex items-baseline justify-between gap-3 px-2.5 pt-2.5 pb-1.5">
                  <h3 className="min-w-0 text-body font-medium leading-5 text-ink">
                    <a
                      href={hrefOf({ page: "category", category: category.id }, theme)}
                      className="outline-none after:absolute after:inset-0 after:rounded-panel focus-visible:after:ring-2 focus-visible:after:ring-signal"
                    >
                      {category.label}
                    </a>
                  </h3>
                  <span className="shrink-0 text-label tabular-nums text-ink-muted">{countLabel(category.id, demosIn(theme, category.id).length)}</span>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <Install theme={theme} />
    </>
  );
}

/**
 * The main call to action: pick a theme, copy its prompt, give it to a coding agent. With the 56 px header it fills about
 * 70% of the first screen. Its status line always takes its space, so nothing below jumps when it speaks.
 */
function Hero({ theme }: { theme: ThemeDemos }) {
  const { state, copy } = useCopyPrompt(theme);
  return (
    <section aria-labelledby="page-title" className="mb-12 flex min-h-[calc(70dvh-3.5rem)] flex-col items-center justify-center pt-10 pb-6 text-center sm:mb-16">
      <h1 id="page-title" tabIndex={-1} className="max-w-2xl text-display-lg font-semibold leading-11 tracking-[-0.025em] text-balance text-ink outline-none">
        UI your coding agent can find
      </h1>
      <p className="mt-4 max-w-md text-lead leading-6 text-pretty text-ink-muted">Pick a theme, copy the prompt, and ask your agent for what you’re building.</p>

      {THEMES.length > 1 && (
        <nav aria-label="Theme" className="mt-8 grid w-full max-w-3xl grid-cols-2 gap-2 sm:gap-3">
          {THEMES.map((t) => (
            <ThemeChoice key={t.id} theme={t} chosen={t.id === theme.id} />
          ))}
        </nav>
      )}

      <Button
        variant="primary"
        size="lg"
        shape="pill"
        className="mt-8 min-w-48"
        leadingIcon={state === "copied" ? <Check strokeWidth={2} /> : <Copy strokeWidth={1.75} />}
        onClick={copy}
      >
        {state === "copied" ? "Copied" : `Copy the ${theme.meta.name} prompt`}
      </Button>
      <p role="status" className="mt-3 min-h-5 text-label leading-5 text-ink-muted">
        {state === "copied" ? "Prompt copied to the clipboard" : state === "failed" ? FAILED_MESSAGE : null}
      </p>
    </section>
  );
}

/** What each theme is, in a few words, under its sample. */
const LOOKS: Record<string, string> = {
  porcelain: "Calm panels, hairlines and soft shadows.",
  glass: "Real glass that bends what’s behind it.",
};

/** One theme as a choice: the sample in that theme, its name, and its look. Choosing moves the whole site to it. */
function ThemeChoice({ theme, chosen }: { theme: ThemeDemos; chosen: boolean }) {
  return (
    <a
      href={hrefOf({ page: "home" }, theme)}
      aria-current={chosen ? "page" : undefined}
      className={`group flex min-w-0 flex-col rounded-panel bg-panel p-1.5 text-start shadow-resting transition-shadow ${focusRing} ${
        chosen ? "ring-2 ring-ink" : "hover:shadow-floating"
      }`}
    >
      <div {...stageProps(theme)} aria-hidden inert className="pointer-events-none flex h-36 items-center justify-center overflow-hidden rounded-nested bg-backdrop select-none sm:h-60">
        <Suspense fallback={null}>
          <StageSkin theme={theme.id}>
            <ThemeSample />
          </StageSkin>
        </Suspense>
      </div>
      <span className="flex items-start justify-between gap-2 px-2 pt-2.5 pb-1.5 sm:gap-3 sm:px-2.5">
        <span className="min-w-0">
          <span className="block text-body font-medium leading-5 text-ink">{theme.meta.name}</span>
          <span className="block text-label leading-5 text-ink-muted max-sm:sr-only">{LOOKS[theme.id] ?? theme.meta.summary}</span>
        </span>
        <span
          aria-hidden
          className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full ${chosen ? "bg-contrast text-on-contrast" : "shadow-[inset_0_0_0_1.5px_var(--kiln-line)]"}`}
        >
          {chosen && <Check strokeWidth={2.5} className="size-3" />}
        </span>
      </span>
    </a>
  );
}

/** The same small interface in every theme, so the difference is the theme alone. */
function ThemeSample() {
  return (
    <Card className="w-64 shrink-0 p-4 text-start max-sm:scale-50">
      <Switch label="Focus session" description="Mutes alerts until 11:30" defaultChecked size="sm" />
      <SegmentedControl
        size="sm"
        fullWidth
        aria-label="Length"
        className="mt-4"
        defaultValue="50"
        options={[
          { value: "25", label: "25 min" },
          { value: "50", label: "50 min" },
        ]}
      />
      <div className="mt-4 flex gap-2">
        <Button size="sm" variant="primary">
          Start
        </Button>
        <Button size="sm" variant="secondary">
          Later
        </Button>
      </div>
    </Card>
  );
}

/**
 * A still, shrunken copy of a live demo, in the page's theme. It is laid out 1/scale times wider than the card and then
 * scaled down, so it keeps its desktop layout, and it is inert: no focus, no pointer, nothing read out.
 */
function Cover({ theme, demo, scale }: { theme: ThemeDemos; demo: Demo; scale: number }) {
  const block = demo.category === "blocks";
  return (
    <div {...stageProps(theme)} aria-hidden inert className="pointer-events-none relative h-40 overflow-hidden rounded-nested bg-backdrop select-none">
      <div
        className={`absolute top-0 left-0 flex justify-center ${block ? "items-start p-6" : "items-center p-8"}`}
        style={{ width: `${100 / scale}%`, height: `${100 / scale}%`, transform: `scale(${scale})`, transformOrigin: "top left" }}
      >
        <div className={`@container w-full min-w-0 ${block ? "" : "flex justify-center"}`}>
          <Live theme={theme} demo={demo} place="tile" />
        </div>
      </div>
    </div>
  );
}

/** Adding Kiln to a project by hand, for people who'd rather not ask an agent. */
function Install({ theme }: { theme: ThemeDemos }) {
  const steps = installSteps(theme);
  return (
    <section aria-labelledby="install-title" className="mt-16">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h2 id="install-title" className="text-heading font-semibold leading-8 tracking-[-0.01em] text-ink">
          Add it yourself
        </h2>
        <a
          href={REPO}
          target="_blank"
          rel="noreferrer"
          className={`inline-flex min-h-8 items-center gap-1.5 rounded-control-sm text-label font-medium text-ink-muted transition-colors hover:text-ink ${focusRing}`}
        >
          <GitHubMark className="size-4" />
          Kiln on GitHub
          <ArrowUpRight aria-hidden strokeWidth={1.75} className="size-4" />
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      </div>
      <ol className="mt-5 flex flex-col gap-3">
        {steps.map((step, i) => (
          <li key={step.command} className="rounded-panel bg-panel p-1.5 shadow-resting">
            <p className="flex items-center gap-2 px-2.5 pt-1.5 pb-2.5 text-body font-medium leading-5 text-ink">
              <span aria-hidden className="flex size-5 shrink-0 items-center justify-center rounded-full bg-tint text-caption tabular-nums text-ink-muted">
                {i + 1}
              </span>
              {step.label}
            </p>
            <div className="flex items-start gap-2 rounded-nested bg-inset py-1.5 ps-3.5 pe-1.5">
              <code className="min-w-0 flex-1 py-1 font-mono text-label leading-5 break-all text-ink">{step.command}</code>
              <CopyButton value={step.command} size="sm" aria-label={`Copy: ${step.label}`} />
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-label leading-5 text-ink-muted">Run them in your project’s root. Kiln needs React 19 and Tailwind CSS 4.</p>
    </section>
  );
}
