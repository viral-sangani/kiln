/*
 * Panelo UI's own free items (MIT, https://github.com/raycanvas-ai/paneloui @ e619cf0, Base UI edition), for
 * comparing Kiln's ports with what they were ported from. panelo/build.mjs compiles upstream's source into
 * panelo/bundle, whose licences are in bundle/LICENSES.txt. Left out: logos and photos (lettered tiles and drawings
 * stand in) and the Transitions.dev snippet.
 *
 * Each preview is a sandboxed frame with an opaque origin and no network, so upstream's styles and scripts
 * cannot reach the playground.
 */
import { Button } from "@kilnui/react/porcelain";
import { useEffect, useRef, useState, type ComponentType } from "react";

type Preview = ComponentType<{ dark: boolean }>;

/*
 * The bundle (about 1.8 MB) is its own chunk: this module is only the list of slugs and the frame, so a component page
 * learns that Panelo has a preview without downloading it. It loads once, when the first Panelo preview is shown, and
 * a failed load is forgotten so "Try again" (or the next preview) fetches it afresh.
 */
let bundle: Promise<[string, string]> | undefined;
const loadBundle = () =>
  (bundle ??= Promise.all([
    import("./panelo/bundle/app.js?raw").then((m) => m.default),
    import("./panelo/bundle/app.css?raw").then((m) => m.default),
  ]).catch((error: unknown) => {
    bundle = undefined;
    throw error;
  }));

const CSP = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:";

const frameDocument = (slug: string, dark: boolean, [js, css]: [string, string]) =>
  `<!doctype html><html lang="en-US" dir="ltr" data-slug="${slug}" class="h-full antialiased${dark ? " dark" : ""}">` +
  `<head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${CSP}">` +
  `<meta name="viewport" content="width=device-width, initial-scale=1"><style>${css}</style></head>` +
  `<body class="flex min-h-full flex-col font-sans"><div id="root"></div><script>${js}</script></body></html>`;

function Frame({ slug, height, dark }: { slug: string; height: number; dark: boolean }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [html, setHtml] = useState<string>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const darkNow = useRef(dark);
  darkNow.current = dark;

  useEffect(() => {
    let live = true;
    setFailed(false);
    loadBundle().then(
      (files) => live && setHtml(frameDocument(slug, darkNow.current, files)),
      (error: unknown) => {
        console.warn("Kiln playground: the Panelo bundle failed to load.", error);
        if (live) setFailed(true);
      },
    );
    return () => {
      live = false;
    };
  }, [slug, attempt]);

  // A mode change is a message, not a new document, so what was typed or opened in the preview stays.
  const sendMode = () => frame.current?.contentWindow?.postMessage({ paneloDark: darkNow.current }, "*");
  useEffect(sendMode, [dark]);

  const title = `Panelo original: ${slug.replaceAll("-", " ")}`;
  if (failed)
    return (
      <div role="alert" style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <p>The Panelo preview could not load.</p>
        <Button size="sm" variant="secondary" onClick={() => setAttempt((n) => n + 1)}>
          Try again
        </Button>
      </div>
    );
  if (!html)
    return (
      <div role="status" style={{ height, display: "grid", placeItems: "center" }}>
        Loading the Panelo original…
      </div>
    );
  return (
    <iframe
      ref={frame}
      title={title}
      srcDoc={html}
      onLoad={sendMode}
      loading="lazy"
      sandbox="allow-scripts allow-forms allow-downloads"
      allow="clipboard-write"
      style={{ display: "block", width: "100%", height, border: 0 }}
    />
  );
}

/** Upstream's pages fill the window; charts are one card. */
const HEIGHTS: Record<string, number> = {
  "appearance-settings": 760,
  "appointment-calendar": 760,
  "company-record": 760,
  "contact-record": 760,
  "designer-profile": 760,
  "dispatch-board": 760,
  "planner-calendar": 760,
  "records-table": 720,
  "dual-sidebar": 720,
  "sign-in": 720,
  "workspace-sign-up": 760,
  "social-dashboard": 760,
  "task-table": 720,
  "week-dashboard": 760,
  "command-hero": 720,
  "workspace-sidebar": 720,
  "balance-card": 620,
  "contribution-chart": 620,
  "hour-heatmap": 660,
  "link-graph": 720,
  "pie-chart": 620,
  "pixel-chart": 620,
  "revenue-card": 620,
  "trends-card": 620,
};

/** Blocks renamed since the bundle was built: the Kiln slug, and the name the bundle (panelo/build.mjs) knows the page by. */
export const BUNDLE_SLUGS: Record<string, string> = {
  "dual-sidebar": "resource-sidebar",
  "workspace-sign-up": "sign-up",
  "command-hero": "workforce-command",
};

export const previews: Record<string, Preview> = Object.fromEntries(
  Object.entries(HEIGHTS).map(([slug, height]) => {
    const page = BUNDLE_SLUGS[slug] ?? slug;
    const Original: Preview = ({ dark }) => <Frame key={slug} slug={page} height={height} dark={dark} />;
    return [slug, Original];
  }),
);
