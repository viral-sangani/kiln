import { springs, type SpringName } from "@kiln/ui";
import { Badge, Button, IconButton, Popover, StepSlider, Switch, ThemeToggle, type ThemeMode } from "@kiln/ui/porcelain";
import { MotionConfig, motion } from "motion/react";
import { RotateCcw, SlidersHorizontal } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { CATEGORIES, THEMES, themeFromUrl, type CategoryId, type Demo, type ThemeMeta } from "./demos";

/* Settings that live on <html>: the theme class and two token dials. Storage can be blocked, so every access is guarded. */

const store = {
  get(key: string) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key: string, value: string | null) {
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    } catch {
      /* private mode or blocked storage: the setting just isn't remembered */
    }
  },
};

const DEFAULT_HUE = 232;
const DEFAULT_ROUNDNESS = "1";
const HUES = [
  { label: "Blue", hue: 232 },
  { label: "Teal", hue: 190 },
  { label: "Green", hue: 150 },
  { label: "Amber", hue: 70 },
  { label: "Red", hue: 25 },
  { label: "Violet", hue: 295 },
];
const ROUNDNESS = [
  { value: "0", label: "Square" },
  { value: "0.5", label: "Crisp" },
  { value: "1", label: "Default" },
  { value: "1.4", label: "Soft" },
  { value: "1.8", label: "Round" },
];

function useDial(key: string, property: string, fallback: string) {
  const [value, setValue] = useState(() => store.get(key) ?? fallback);
  useEffect(() => {
    document.documentElement.style.setProperty(property, value);
  }, [property, value]);
  const update = (next: string) => {
    setValue(next);
    store.set(key, next === fallback ? null : next);
  };
  return [value, update] as const;
}

/* The page ----------------------------------------------------------------------------------------- */

export function App() {
  // The Kiln theme on show (?theme=), not to be confused with `theme` below, which is Light or Dark.
  const kilnTheme = themeFromUrl();
  const demosIn = (id: CategoryId) => kilnTheme.demos.filter((d) => d.category === id);
  // The badge on ported demos names the license, when all of the theme's sources share one.
  const licenses = [...new Set(kilnTheme.meta.sources.map((s) => s.license))];
  const portLabel = licenses.length === 1 ? `${licenses[0]} port` : "Port";
  const [theme, setTheme] = useState<ThemeMode>(() => (document.documentElement.classList.contains("dark") ? "dark" : "light"));
  const [hue, setHue] = useDial("kiln-hue", "--kiln-signal-hue", String(DEFAULT_HUE));
  const [roundness, setRoundness] = useDial("kiln-roundness", "--kiln-roundness", DEFAULT_ROUNDNESS);
  const [reduceMotion, setReduceMotion] = useState(false);
  const active = useActiveSection(["tokens", ...CATEGORIES.map((c) => c.id)]);

  const changeTheme = (mode: ThemeMode) => {
    setTheme(mode);
    document.documentElement.classList.toggle("dark", mode === "dark");
    store.set("kiln-theme", mode);
  };

  const ported = kilnTheme.demos.filter((d) => d.origin === "ported").length;
  const original = kilnTheme.demos.filter((d) => d.origin === "original").length;

  return (
    <MotionConfig reducedMotion={reduceMotion ? "always" : "user"}>
      <a
        href="#content"
        className="sr-only z-50 rounded-full bg-contrast px-4 py-2 text-label font-medium text-on-contrast focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to the components
      </a>

      <header className="sticky top-0 z-40 border-b border-line-faint bg-page/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-3 px-4 sm:px-6">
          <a href="#top" className="flex items-center gap-2.5 rounded-control-sm outline-none focus-visible:ring-2 focus-visible:ring-signal">
            <span aria-hidden className="grid size-8 place-items-center rounded-control-sm bg-contrast text-body font-semibold text-on-contrast">
              K
            </span>
            <span className="text-body-lg font-semibold tracking-[-0.01em] text-ink">Kiln</span>
          </a>
          <span className="hidden sm:block">
            <Badge size="sm" variant="outline">
              {kilnTheme.meta.name} theme
            </Badge>
          </span>
          {THEMES.length > 1 && (
            // Each theme loads its own stylesheet, so switching reloads the page with ?theme=.
            <nav aria-label="Themes" className="hidden items-center gap-1 md:flex">
              {THEMES.map((t) => (
                <a
                  key={t.id}
                  href={`?theme=${t.id}`}
                  aria-current={t.id === kilnTheme.id ? "page" : undefined}
                  className={`flex h-8 items-center rounded-full px-3 text-label font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-signal ${
                    t.id === kilnTheme.id ? "bg-tint text-ink" : "text-ink-muted hover:bg-tint/70 hover:text-ink"
                  }`}
                >
                  {t.meta.name}
                </a>
              ))}
            </nav>
          )}

          <div className="ml-auto flex items-center gap-2">
            <Popover
              title="Tune the tokens"
              description="Every component on the page follows these, live."
              align="end"
              width={320}
              portal
              trigger={
                <IconButton aria-label="Tune the tokens" variant="outline" size="md">
                  <SlidersHorizontal strokeWidth={1.5} />
                </IconButton>
              }
            >
              <div className="mt-4 flex flex-col gap-5">
                <fieldset>
                  <legend className="text-label font-medium leading-5 text-ink">Signal colour</legend>
                  <p className="text-caption leading-4 text-ink-muted">Sets --kiln-signal-hue. Every hue here passes the contrast check.</p>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {HUES.map((option) => (
                      <label key={option.hue} className="relative grid size-9 cursor-pointer place-items-center rounded-full">
                        <input
                          type="radio"
                          name="kiln-hue"
                          value={option.hue}
                          checked={Number(hue) === option.hue}
                          onChange={() => setHue(String(option.hue))}
                          className="peer sr-only"
                        />
                        <span
                          aria-hidden
                          className="size-7 rounded-full ring-offset-2 ring-offset-float transition-shadow peer-checked:ring-2 peer-checked:ring-ink peer-focus-visible:ring-2 peer-focus-visible:ring-signal"
                          style={{ background: `oklch(0.53 0.125 ${option.hue})` }}
                        />
                        <span className="sr-only">{option.label}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                <StepSlider label="Roundness" levels={ROUNDNESS} value={roundness} onValueChange={setRoundness} recommended={DEFAULT_ROUNDNESS} />
                <Switch
                  side="left"
                  label="Reduce motion"
                  description="Freezes springs and counters in every demo."
                  checked={reduceMotion}
                  onCheckedChange={setReduceMotion}
                />
                <Button
                  size="sm"
                  variant="ghost"
                  leadingIcon={<RotateCcw strokeWidth={1.5} />}
                  onClick={() => {
                    setHue(String(DEFAULT_HUE));
                    setRoundness(DEFAULT_ROUNDNESS);
                    setReduceMotion(false);
                  }}
                >
                  Reset
                </Button>
              </div>
            </Popover>
            <ThemeToggle value={theme} onValueChange={changeTheme} />
          </div>
        </div>
      </header>

      <div id="top" className="mx-auto flex max-w-[1440px] flex-col px-4 sm:px-6 lg:flex-row lg:gap-10">
        <nav
          aria-label="Sections"
          className="sticky top-16 z-30 -mx-4 border-b border-line-faint bg-page/85 px-4 backdrop-blur-md sm:-mx-6 sm:px-6 lg:top-16 lg:mx-0 lg:h-[calc(100dvh-4rem)] lg:w-48 lg:shrink-0 lg:overflow-y-auto lg:border-0 lg:bg-transparent lg:px-0 lg:py-8 lg:backdrop-blur-none"
        >
          <ul className="flex gap-1 overflow-x-auto py-2 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:py-0">
            {[{ id: "tokens", label: "Tokens", count: undefined as number | undefined }, ...CATEGORIES.map((c) => ({ id: c.id, label: c.label, count: demosIn(c.id).length }))].map(
              (item) => (
                <li key={item.id} className="shrink-0">
                  <a
                    href={`#${item.id}`}
                    aria-current={active === item.id ? "location" : undefined}
                    className={`flex h-8 items-center justify-between gap-3 rounded-full px-3 text-label font-medium whitespace-nowrap outline-none transition-colors focus-visible:ring-2 focus-visible:ring-signal lg:rounded-control-sm lg:px-2.5 ${
                      active === item.id ? "bg-tint text-ink" : "text-ink-muted hover:bg-tint/70 hover:text-ink"
                    }`}
                  >
                    {item.label}
                    {item.count !== undefined && <span className="hidden text-caption tabular-nums text-ink-faint lg:inline">{item.count}</span>}
                  </a>
                </li>
              ),
            )}
          </ul>
        </nav>

        <main id="content" className="min-w-0 flex-1 pb-24">
          <Intro meta={kilnTheme.meta} ported={ported} original={original} />
          <TokensSection themeId={kilnTheme.id} />
          {CATEGORIES.map((category) => {
            const demos = demosIn(category.id);
            return (
              <section key={category.id} id={category.id} aria-labelledby={`${category.id}-title`} className="pt-14">
                <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <h2 id={`${category.id}-title`} className="text-heading font-semibold leading-8 tracking-[-0.015em] text-ink">
                    {category.label}
                  </h2>
                  <p className="text-label leading-5 text-ink-muted">
                    {category.id === "blocks" ? `${demos.length} original blocks` : `${demos.length} ${demos.length === 1 ? "component" : "components"}`}
                  </p>
                </div>
                {demos.length === 0 ? (
                  <p className="rounded-panel bg-panel p-6 text-body text-ink-muted shadow-resting">Demos for this group are on their way.</p>
                ) : (
                  <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
                    {demos.map((demo) => (
                      <DemoTile key={demo.slug} demo={demo} portLabel={portLabel} />
                    ))}
                  </div>
                )}
              </section>
            );
          })}
          <Footer meta={kilnTheme.meta} />
        </main>
      </div>
    </MotionConfig>
  );
}

/** The section nearest the top of the viewport, for the nav's current marker. */
function useActiveSection(ids: string[]) {
  const [active, setActive] = useState(ids[0]);
  const key = ids.join(",");
  useEffect(() => {
    const sections = key
      .split(",")
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    if (!sections.length || typeof IntersectionObserver === "undefined") return;
    const visible = new Map<string, boolean>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) visible.set(entry.target.id, entry.isIntersecting);
        const first = sections.find((section) => visible.get(section.id));
        if (first) setActive(first.id);
      },
      { rootMargin: "-96px 0px -55% 0px" },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [key]);
  return active;
}

/* Intro -------------------------------------------------------------------------------------------- */

function Intro({ meta, ported, original }: { meta: ThemeMeta; ported: number; original: number }) {
  const licenses = [...new Set(meta.sources.map((source) => source.license))].join(" and ");
  const facts = [
    { value: String(ported), label: licenses ? `components ported under ${licenses}` : "ported components" },
    { value: String(original), label: "original blocks" },
    { value: "2", label: "modes, Light and Dark" },
    { value: "0", label: "runtime CSS-in-JS" },
  ];
  return (
    <div className="pt-10 lg:pt-12">
      <h1 className="text-display font-semibold leading-10 tracking-[-0.025em] text-ink sm:text-display-lg sm:leading-[44px]">Kiln</h1>
      <p className="mt-3 max-w-2xl text-lead leading-7 text-ink-muted">
        A personal React component SDK: themed sets of ready-made components, typed, tree-shakeable and styled with Tailwind and
        OKLCH tokens. This is {meta.name}. {meta.summary} Every tile below is live, so tab through it, switch between Light and
        Dark, or turn the dials in the header.
      </p>
      <dl className="mt-6 grid max-w-3xl grid-cols-2 gap-3 sm:grid-cols-4">
        {facts.map((fact) => (
          <div key={fact.label} className="flex flex-col rounded-nested bg-panel p-4 shadow-resting">
            <dt className="text-label leading-5 text-ink-muted">{fact.label}</dt>
            <dd className="order-first text-title font-semibold leading-7 tabular-nums text-ink">{fact.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/* Tokens ------------------------------------------------------------------------------------------- */

const COLOR_GROUPS: { title: string; tokens: string[] }[] = [
  { title: "Surfaces", tokens: ["page", "backdrop", "panel", "float", "inset", "tint", "rail", "rail-strong"] },
  { title: "Ink and lines", tokens: ["ink", "ink-muted", "ink-faint", "line", "contrast", "spotlight"] },
  { title: "Signal", tokens: ["signal", "signal-wash", "signal-ink"] },
  { title: "Status", tokens: ["positive", "positive-wash", "caution", "caution-wash", "critical", "critical-wash"] },
  { title: "AI", tokens: ["ai", "ai-wash", "ai-ink"] },
  { title: "Data", tokens: ["viz-1", "viz-2", "viz-3", "viz-4", "viz-5"] },
];

const RADII = ["micro", "mini", "key", "chip", "control-xs", "control-sm", "control", "control-lg", "menu", "nested", "panel", "panel-lg"];

// Literal class names, so Tailwind finds them when it scans this file.
const TYPE_SCALE = [
  { name: "display-lg", className: "text-display-lg font-semibold tracking-[-0.025em]" },
  { name: "display", className: "text-display font-semibold tracking-[-0.02em]" },
  { name: "heading", className: "text-heading font-semibold tracking-[-0.015em]" },
  { name: "title", className: "text-title font-medium" },
  { name: "lead", className: "text-lead" },
  { name: "body", className: "text-body" },
  { name: "label", className: "text-label" },
  { name: "caption", className: "text-caption" },
  { name: "micro", className: "text-micro" },
];

const SHADOWS = [
  { name: "resting", className: "shadow-resting" },
  { name: "floating", className: "shadow-floating" },
  { name: "control", className: "shadow-control" },
  { name: "hairline", className: "shadow-hairline" },
  { name: "button", className: "shadow-button" },
  { name: "button-primary", className: "shadow-button-primary bg-[image:var(--kiln-button-primary-fill)]" },
];

function TokensSection({ themeId }: { themeId: string }) {
  return (
    <section id="tokens" aria-labelledby="tokens-title" className="pt-14">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="tokens-title" className="text-heading font-semibold leading-8 tracking-[-0.015em] text-ink">
          Tokens
        </h2>
        <p className="text-label leading-5 text-ink-muted">packages/kiln/src/themes/{themeId}/tokens.css</p>
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <TokenCard title="Colour" note="Raw values are --kiln-*; Tailwind utilities drop the prefix: bg-panel, text-ink-muted, ring-signal." className="xl:col-span-2">
          <div className="grid gap-5 sm:grid-cols-2 2xl:grid-cols-3">
            {COLOR_GROUPS.map((group) => (
              <div key={group.title}>
                <h4 className="text-label font-medium leading-5 text-ink">{group.title}</h4>
                <ul className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(88px,1fr))] gap-2">
                  {group.tokens.map((token) => (
                    <li key={token} className="min-w-0">
                      <span aria-hidden className="block h-11 rounded-control shadow-[inset_0_0_0_1px_var(--kiln-line-soft)]" style={{ background: `var(--kiln-${token})` }} />
                      <code className="mt-1 block truncate font-mono text-caption leading-4 text-ink-muted">{token}</code>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </TokenCard>

        <TokenCard title="Radius" note="Every radius is a multiple of --kiln-roundness; try the Roundness dial.">
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(76px,1fr))] gap-3">
            {RADII.map((name) => (
              <li key={name} className="min-w-0">
                <span aria-hidden className="block h-14 border border-line bg-inset" style={{ borderRadius: `var(--kiln-radius-${name})` }} />
                <code className="mt-1 block truncate font-mono text-caption leading-4 text-ink-muted">{name}</code>
              </li>
            ))}
          </ul>
        </TokenCard>

        <TokenCard title="Shadow" note="Two elevations for surfaces, four edges for controls.">
          <ul className="grid grid-cols-2 gap-4 p-1 sm:grid-cols-3">
            {SHADOWS.map((shadow) => (
              <li key={shadow.name} className="min-w-0">
                <span aria-hidden className={`block h-14 rounded-control bg-panel ${shadow.className}`} />
                <code className="mt-2 block truncate font-mono text-caption leading-4 text-ink-muted">{shadow.name}</code>
              </li>
            ))}
          </ul>
        </TokenCard>

        <TokenCard title="Type" note="Sizes only; components set their own line height.">
          <ul className="flex flex-col gap-2">
            {TYPE_SCALE.map((step) => (
              <li key={step.name} className="flex min-w-0 items-baseline gap-4">
                <code className="w-20 shrink-0 font-mono text-caption text-ink-faint">{step.name}</code>
                <span className={`min-w-0 truncate leading-tight text-ink ${step.className}`}>Fired at 1,240°</span>
              </li>
            ))}
          </ul>
        </TokenCard>

        <TokenCard title="Motion" note="Three springs in src/core/motion.ts, shared by every theme. Reduce motion makes them jump.">
          <SpringDemo />
        </TokenCard>
      </div>
    </section>
  );
}

function TokenCard({ title, note, className = "", children }: { title: string; note: string; className?: string; children: ReactNode }) {
  return (
    <div className={`min-w-0 rounded-panel bg-panel p-5 shadow-resting ${className}`}>
      <h3 className="text-body font-medium leading-5 text-ink">{title}</h3>
      <p className="mt-0.5 mb-4 text-label leading-5 text-ink-muted">{note}</p>
      {children}
    </div>
  );
}

function SpringDemo() {
  const [moved, setMoved] = useState(false);
  const names = Object.keys(springs) as SpringName[];
  return (
    <div className="flex flex-col gap-3">
      {names.map((name) => (
        <div key={name} className="flex items-center gap-3">
          <code className="w-14 shrink-0 font-mono text-caption text-ink-muted">{name}</code>
          <div className={`flex h-7 flex-1 items-center rounded-full bg-inset px-1 ${moved ? "justify-end" : "justify-start"}`}>
            {/* A layout animation: the dot's place changes with the track's alignment, and the spring carries it there. */}
            <motion.span layout aria-hidden className="size-5 rounded-full bg-signal shadow-button" transition={springs[name]} />
          </div>
        </div>
      ))}
      <Button size="sm" variant="secondary" className="self-start" onClick={() => setMoved((m) => !m)}>
        {moved ? "Send them back" : "Play the springs"}
      </Button>
    </div>
  );
}

/* Footer ------------------------------------------------------------------------------------------- */

function Footer({ meta }: { meta: ThemeMeta }) {
  return (
    <footer className="mt-20 border-t border-line-faint pt-6 text-label leading-5 text-ink-muted">
      <p>
        {meta.sources.map((source) => (
          <span key={source.url}>
            Tiles marked “{source.license} port” in {meta.name} are adapted from {source.name} ({source.url.replace(/^https:\/\//, "")}),{" "}
            {source.copyright}, under the {source.license} License.{" "}
          </span>
        ))}
        The notices ship in packages/kiln/THIRD_PARTY_NOTICES.md. {meta.originals} Everything else is original Kiln work, MIT licensed.
      </p>
    </footer>
  );
}

/* Demo tile ---------------------------------------------------------------------------------------- */

function DemoTile({ demo, portLabel }: { demo: Demo; portLabel: string }) {
  const span = demo.span === "full" ? "md:col-span-2 2xl:col-span-3" : demo.span === "wide" ? "md:col-span-2" : "";
  const block = demo.category === "blocks";
  const titleId = `${demo.category}-${demo.slug}-title`;
  return (
    <article id={`${demo.category}-${demo.slug}`} aria-labelledby={titleId} className={`flex min-w-0 flex-col rounded-panel bg-panel p-1.5 shadow-resting ${span}`}>
      <header className="flex items-start justify-between gap-3 px-3.5 pt-3 pb-3.5">
        <div className="min-w-0">
          <h3 id={titleId} className="text-body font-medium leading-5 text-ink">
            {demo.name}
          </h3>
          <p className="mt-0.5 text-label leading-5 text-ink-muted">{demo.summary}</p>
        </div>
        <Badge size="sm" tone={demo.origin === "original" ? "accent" : "neutral"} className="shrink-0">
          {demo.origin === "original" ? "Original" : portLabel}
        </Badge>
      </header>
      <div className={`@container relative flex min-h-48 flex-1 rounded-nested bg-backdrop ${block ? "p-2 sm:p-4" : "items-center justify-center p-4 sm:p-8"}`}>
        <div className={`w-full min-w-0 ${block ? "" : "flex justify-center"}`}>{demo.render()}</div>
      </div>
    </article>
  );
}
