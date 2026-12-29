// The site's addresses (gallery/route.ts): what each path means, the links that lead to it, where the old "#/" addresses
// went, what a click on a link does, and where Back lands (gallery/navigate.ts, page-change.ts).
import { act, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CATEGORIES, THEMES } from "../src/demos";
import { followLinks, keepScroll, navigate } from "../src/gallery/navigate";
import { addressOf, hrefOf, movedTo, type Route } from "../src/gallery/route";
import { go, open } from "./site";

const [porcelain, ...others] = THEMES as [(typeof THEMES)[number], ...typeof THEMES];

describe("addresses", () => {
  const routes: Route[] = [
    { page: "home" },
    { page: "components" },
    { page: "tokens" },
    { page: "all" },
    ...CATEGORIES.map((c) => ({ page: "category", category: c.id }) as const),
    ...porcelain.demos.map((d) => ({ page: "component", category: d.category, slug: d.slug }) as const),
  ];

  it("reads back every address it writes, in every theme", () => {
    for (const theme of THEMES) for (const route of routes) expect(addressOf(hrefOf(route, theme)), hrefOf(route, theme)).toEqual({ theme, route });
  });

  it("keeps the first theme at the root and the others under their id, each address used once", () => {
    expect(hrefOf({ page: "home" }, porcelain)).toBe("/sdk");
    expect(addressOf("/").route).toEqual({ page: "start" });
    expect(hrefOf({ page: "component", category: "charts", slug: "line-chart" }, porcelain)).toBe("/charts/line-chart");
    for (const theme of others) expect(hrefOf({ page: "category", category: "charts" }, theme)).toBe(`/${theme.id}/charts`);
    const all = THEMES.flatMap((theme) => routes.map((route) => hrefOf(route, theme)));
    expect(new Set(all).size).toBe(all.length);
  });

  it("takes a trailing slash, and calls everything else not found", () => {
    expect(addressOf("/charts/line-chart/").route).toEqual({ page: "component", category: "charts", slug: "line-chart" });
    for (const path of ["/nope", "/charts/nope", "/overlays/line-chart", "/charts/line-chart/more", "/glass/nope", "/unknown-theme/charts", "/%E0%A4%A"])
      expect(addressOf(path).route, path).toEqual({ page: "not-found" });
  });
});

describe("addresses from before the site had pages", () => {
  const moved = (address: string) => {
    const { pathname, search, hash } = new URL(address, "https://kiln.test");
    return movedTo({ pathname, search, hash });
  };
  it.each([
    ["/#/", "/"],
    ["/#/charts", "/charts"],
    ["/#/charts/line-chart", "/charts/line-chart"],
    ["/?theme=glass#/charts/line-chart", "/glass/charts/line-chart"],
    ["/?theme=glass", "/glass"],
    ["/?theme=porcelain#/tokens", "/tokens"],
    ["/?theme=stoneware#/charts", "/charts"],
    ["/stoneware", "/sdk"],
    ["/terracotta/", "/sdk"],
    ["/raku/actions/button", "/actions/button"],
    ["/celadon/blocks?group=login&block=sign-in", "/blocks?group=login&block=sign-in"],
    ["/enamel/tokens#colours", "/tokens#colours"],
    ["/?theme=unknown-theme#/charts", "/charts"],
    ["/?theme=glass&group=login&block=sign-in#/blocks", "/glass/blocks?group=login&block=sign-in"],
    ["/#overlays-popover", "/overlays/popover"],
    ["/#tokens", "/tokens"],
  ])("%s goes to %s", (from, to) => expect(moved(from)).toBe(to));

  it.each(["/", "/charts/line-chart", "/glass/blocks?block=sign-in", "/#inbox", "/charts#inbox"])("leaves %s alone", (address) => {
    // "/#inbox" is a demo's placeholder link, which names no page.
    expect(moved(address)).toBeNull();
  });
});

describe("following links", () => {
  let stop = () => {};
  afterEach(() => {
    stop();
    document.body.innerHTML = "";
    history.replaceState(null, "", "/");
  });
  /** Clicks a link, and says whether the browser would have loaded it, and where the page is now. */
  function click(html: string, init: MouseEventInit = {}) {
    stop();
    stop = followLinks();
    document.body.innerHTML = html;
    const event = new MouseEvent("click", { bubbles: true, cancelable: true, ...init });
    const loads = { yes: true };
    // jsdom can't load a page: note that it would have, and stop there.
    const catchLoad = (e: Event) => {
      loads.yes = !e.defaultPrevented;
      e.preventDefault();
    };
    window.addEventListener("click", catchLoad, { once: true });
    document.querySelector("a")!.dispatchEvent(event);
    return { loads: loads.yes, at: `${location.pathname}${location.search}${location.hash}` };
  }

  it("moves within the page for a plain click on one of the site's own pages", () => {
    expect(click(`<a href="/charts/line-chart">Line chart</a>`)).toEqual({ loads: false, at: "/charts/line-chart" });
    expect(click(`<a href="/glass/blocks?block=sign-in">Sign in</a>`)).toEqual({ loads: false, at: "/glass/blocks?block=sign-in" });
  });

  it.each([
    ["a new tab", `<a href="/charts">Charts</a>`, { metaKey: true }],
    ["another target", `<a href="/charts" target="_blank">Charts</a>`, {}],
    ["another site", `<a href="https://example.com/charts">Charts</a>`, {}],
    ["a file", `<a href="/third-party-notices.txt">Licences</a>`, {}],
  ])("leaves %s to the browser", (_, html, init) => {
    expect(click(html, init)).toEqual({ loads: true, at: "/" });
  });

  it("goes nowhere from a link inside a preview: it is an example", () => {
    navigate("/blocks/site-header");
    expect(click(`<div data-kiln-stage="porcelain"><a href="/pricing">Pricing</a></div>`)).toEqual({ loads: false, at: "/blocks/site-header" });
    expect(click(`<div data-kiln-stage-layer="glass"><a href="/charts">Charts</a></div>`)).toEqual({ loads: false, at: "/blocks/site-header" });
  });
});

describe("moving back and forward", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    history.replaceState(null, "", "/");
  });

  it("returns to where the page was scrolled, and starts a new page at the top", async () => {
    const stopScroll = keepScroll();
    const scrolls: number[] = [];
    vi.spyOn(window, "scrollTo").mockImplementation(((options: ScrollToOptions) => scrolls.push(options.top ?? 0)) as typeof window.scrollTo);
    await open("/charts");
    Object.defineProperty(window, "scrollY", { value: 1800, configurable: true });
    await go("/charts/line-chart");
    expect(scrolls.at(-1)).toBe(0);
    Object.defineProperty(window, "scrollY", { value: 0, configurable: true });
    await act(async () => {
      history.back();
      await new Promise((done) => window.addEventListener("popstate", done, { once: true }));
    });
    await waitFor(() => expect(location.pathname).toBe("/charts"));
    await waitFor(() => expect(scrolls.at(-1)).toBe(1800));
    stopScroll();
  });
});
