// @vitest-environment jsdom
// The pure helpers behind the guidance pieces: wrapping and clamping, remembered choices (src/core/guidance.tsx), the
// countdown's arithmetic, the saved cookie choice, the popover's reveal clip, the checklist's next step, the usage
// meter's status and where the timeline scrubber puts its cards and years.
import { afterEach, describe, expect, it, vi } from "vitest";
import { guidanceClamp, guidanceStorageGet, guidanceStorageSet, guidanceWrap } from "../src/core/guidance.js";
import { timelineScrubberGeometry, timelineScrubberScale, timelineScrubberX, timelineScrubberYears } from "../src/themes/porcelain/components/data-display/timeline-scrubber.js";
import { usageMeterStatus } from "../src/themes/porcelain/components/data-display/usage-meter.js";
import { cookieConsentClear, cookieConsentRead } from "../src/themes/porcelain/components/feedback/cookie-consent.js";
import { onboardingChecklistNext } from "../src/themes/porcelain/components/feedback/onboarding-checklist.js";
import { announcementBarClearDismissal } from "../src/themes/porcelain/components/marketing/announcement-bar.js";
import { countdownParts, countdownSpoken, countdownToEpoch } from "../src/themes/porcelain/components/marketing/countdown.js";
import { morphPopoverClip } from "../src/themes/porcelain/components/overlays/morph-popover.js";

afterEach(() => {
  window.localStorage.clear();
  vi.restoreAllMocks();
});

describe("guidanceWrap and guidanceClamp", () => {
  it("wraps past either end", () => {
    expect(guidanceWrap(-1, 4)).toBe(3);
    expect(guidanceWrap(4, 4)).toBe(0);
    expect(guidanceWrap(9, 4)).toBe(1);
    expect(guidanceWrap(2, 0)).toBe(0);
  });

  it("clamps into the range", () => {
    expect(guidanceClamp(-3, 0, 10)).toBe(0);
    expect(guidanceClamp(14, 0, 10)).toBe(10);
    expect(guidanceClamp(4.5, 0, 10)).toBe(4.5);
  });
});

describe("guidanceStorageGet and guidanceStorageSet", () => {
  it("writes, reads and removes a key", () => {
    expect(guidanceStorageGet("kiln-test")).toBeNull();
    guidanceStorageSet("kiln-test", "on");
    expect(guidanceStorageGet("kiln-test")).toBe("on");
    guidanceStorageSet("kiln-test", null);
    expect(guidanceStorageGet("kiln-test")).toBeNull();
  });

  it("reads null and writes nothing when storage is blocked, without throwing", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(guidanceStorageGet("kiln-test")).toBeNull();
    expect(() => guidanceStorageSet("kiln-test", "on")).not.toThrow();
  });
});

describe("countdownToEpoch", () => {
  it("takes numbers, Dates and strings with an offset as they are", () => {
    expect(countdownToEpoch(1_800_000_000_000)).toBe(1_800_000_000_000);
    expect(countdownToEpoch(new Date(Date.UTC(2026, 9, 6, 17)))).toBe(Date.UTC(2026, 9, 6, 17));
    expect(countdownToEpoch("2026-10-06T10:00:00-07:00")).toBe(Date.UTC(2026, 9, 6, 17));
    expect(countdownToEpoch("2026-10-06T17:00:00Z")).toBe(Date.UTC(2026, 9, 6, 17));
  });

  it("reads a wall time without an offset as UTC, never the device's zone", () => {
    expect(countdownToEpoch("2026-10-06T10:00")).toBe(Date.UTC(2026, 9, 6, 10));
    expect(countdownToEpoch("2026-10-06")).toBe(Date.UTC(2026, 9, 6));
    expect(countdownToEpoch(" 2026-10-06 10:00:30 ")).toBe(Date.UTC(2026, 9, 6, 10, 0, 30));
  });

  it("reads a wall time in the given zone, with daylight saving for that date", () => {
    expect(countdownToEpoch("2026-10-06T10:00", "America/Los_Angeles")).toBe(Date.UTC(2026, 9, 6, 17));
    expect(countdownToEpoch("2026-01-15T10:00", "America/Los_Angeles")).toBe(Date.UTC(2026, 0, 15, 18));
    // The day the clocks go forward, after the change, and the night they go back, before it.
    expect(countdownToEpoch("2026-03-08T12:00", "America/Los_Angeles")).toBe(Date.UTC(2026, 2, 8, 19));
    expect(countdownToEpoch("2026-11-01T00:30", "America/Los_Angeles")).toBe(Date.UTC(2026, 10, 1, 7, 30));
    expect(countdownToEpoch("2026-06-01T09:00", "Asia/Kolkata")).toBe(Date.UTC(2026, 5, 1, 3, 30));
  });
});

describe("countdownParts and countdownSpoken", () => {
  const dayAndABit = 86_400 + 2 * 3_600 + 3 * 60 + 4;

  it("splits seconds across the units, largest first", () => {
    expect(countdownParts(dayAndABit).map((p) => [p.unit, p.value])).toEqual([
      ["days", 1],
      ["hours", 2],
      ["minutes", 3],
      ["seconds", 4],
    ]);
  });

  it("lets the largest unit shown absorb the rest, whatever order the units come in", () => {
    expect(countdownParts(dayAndABit, ["minutes", "hours"]).map((p) => [p.unit, p.value])).toEqual([
      ["hours", 26],
      ["minutes", 3],
    ]);
  });

  it("never counts below zero, and falls back to every unit for an empty list", () => {
    expect(countdownParts(-30, []).map((p) => p.value)).toEqual([0, 0, 0, 0]);
  });

  it("speaks the units that are left, and seconds only in the last minute", () => {
    expect(countdownSpoken(countdownParts(dayAndABit), dayAndABit)).toBe("1 day, 2 hours, 3 minutes");
    expect(countdownSpoken(countdownParts(3_600), 3_600)).toBe("1 hour");
    expect(countdownSpoken(countdownParts(45), 45)).toBe("45 seconds");
    expect(countdownSpoken(countdownParts(0), 0)).toBe("0 seconds");
  });
});

describe("cookieConsentRead and cookieConsentClear", () => {
  const key = "kiln-test-consent";

  it("reads a saved choice for the same version only", () => {
    expect(cookieConsentRead(key)).toBeNull();
    window.localStorage.setItem(key, JSON.stringify({ value: { analytics: true }, version: "2", updatedAt: "2026-12-01T10:00:00.000Z" }));
    expect(cookieConsentRead(key)).toBeNull();
    expect(cookieConsentRead(key, "2")).toEqual({ value: { analytics: true }, version: "2", updatedAt: "2026-12-01T10:00:00.000Z" });
  });

  it("reads null for broken or empty entries", () => {
    window.localStorage.setItem(key, "{not json");
    expect(cookieConsentRead(key)).toBeNull();
    window.localStorage.setItem(key, JSON.stringify({ value: null, version: "1" }));
    expect(cookieConsentRead(key)).toBeNull();
  });

  it("forgets the choice and tells mounted bars with that key", () => {
    window.localStorage.setItem(key, JSON.stringify({ value: {}, version: "1", updatedAt: "" }));
    const heard = vi.fn();
    const listener = (event: Event) => heard((event as CustomEvent<string>).detail);
    window.addEventListener("kiln-cookie-consent-clear", listener);
    cookieConsentClear(key);
    window.removeEventListener("kiln-cookie-consent-clear", listener);
    expect(window.localStorage.getItem(key)).toBeNull();
    expect(heard).toHaveBeenCalledWith(key);
  });
});

describe("announcementBarClearDismissal", () => {
  it("removes the remembered dismissal for that key only", () => {
    window.localStorage.setItem("kiln-announcement:launch", "1");
    window.localStorage.setItem("kiln-announcement:sale", "1");
    announcementBarClearDismissal("launch");
    expect(window.localStorage.getItem("kiln-announcement:launch")).toBeNull();
    expect(window.localStorage.getItem("kiln-announcement:sale")).toBe("1");
  });
});

describe("morphPopoverClip", () => {
  it("hides the sides away from the trigger's corner", () => {
    expect(morphPopoverClip("bottom-start", "46%")).toBe("inset(0% 46% 46% 0% round var(--radius-menu))");
    expect(morphPopoverClip("bottom-end", "46%")).toBe("inset(0% 0% 46% 46% round var(--radius-menu))");
    expect(morphPopoverClip("top-start", "46%")).toBe("inset(46% 46% 0% 0% round var(--radius-menu))");
    expect(morphPopoverClip("top-end", "46%", "12px")).toBe("inset(46% 0% 0% 46% round 12px)");
  });

  it("treats a bare side as start-aligned and shows everything at 0%", () => {
    expect(morphPopoverClip("bottom", "20%")).toBe(morphPopoverClip("bottom-start", "20%"));
    expect(morphPopoverClip("top-end", "0%")).toBe("inset(0% 0% 0% 0% round var(--radius-menu))");
  });
});

describe("onboardingChecklistNext", () => {
  const order = ["profile", "team", "calendar", "billing"];

  it("opens the next unfinished step after the one just done", () => {
    expect(onboardingChecklistNext(order, ["profile"], "profile")).toBe("team");
    expect(onboardingChecklistNext(order, ["profile", "team"], "profile")).toBe("calendar");
  });

  it("wraps to the top, and returns null once everything is done", () => {
    expect(onboardingChecklistNext(order, ["team", "billing"], "billing")).toBe("profile");
    expect(onboardingChecklistNext(order, order, "calendar")).toBeNull();
  });

  it("starts from the top for an id it does not know", () => {
    expect(onboardingChecklistNext(order, [], "gone")).toBe("profile");
  });
});

describe("usageMeterStatus", () => {
  it("is ok below the warning line, near from it up to the limit, and over past it", () => {
    expect(usageMeterStatus(50, 100)).toBe("ok");
    expect(usageMeterStatus(90, 100)).toBe("near");
    expect(usageMeterStatus(100, 100)).toBe("near");
    expect(usageMeterStatus(101, 100)).toBe("over");
    expect(usageMeterStatus(50, 100, 0.5)).toBe("near");
  });
});

describe("timeline scrubber layout", () => {
  it("gives a desktop stage about a third per card, capped at the item width", () => {
    const g = timelineScrubberGeometry(1200);
    expect(g.cardWidth).toBe(340);
    expect(g.gap).toBe(72);
    expect(g.halfWidth).toBe(600);
  });

  it("gives a phone stage a wider share, and a gap no smaller than 40", () => {
    const g = timelineScrubberGeometry(390);
    expect(g.cardWidth).toBeCloseTo(390 * 0.58);
    expect(g.gap).toBeGreaterThanOrEqual(40);
    expect(timelineScrubberGeometry(200).gap).toBe(40);
  });

  it("leaves the same gap beside the centred card as between the smaller ones", () => {
    for (const width of [390, 768, 1280]) {
      const g = timelineScrubberGeometry(width);
      const side = g.cardWidth * timelineScrubberScale(1);
      expect(timelineScrubberX(1, g) - g.cardWidth / 2 - side / 2).toBeCloseTo(g.gap);
      expect(timelineScrubberX(2, g) - timelineScrubberX(1, g) - side).toBeCloseTo(g.gap);
    }
  });

  it("places cards symmetrically and moves smoothly between events", () => {
    const g = timelineScrubberGeometry(1280);
    expect(timelineScrubberX(0, g)).toBe(0);
    expect(timelineScrubberX(-1, g)).toBe(-g.near);
    expect(timelineScrubberX(0.5, g)).toBeCloseTo(g.near / 2);
    expect(timelineScrubberX(2.5, g)).toBeCloseTo(g.near + 1.5 * g.step);
  });

  it("shrinks cards toward the side scale over the first event, then holds", () => {
    expect(timelineScrubberScale(0)).toBe(1);
    expect(timelineScrubberScale(-0.5)).toBeCloseTo(0.86);
    expect(timelineScrubberScale(1)).toBeCloseTo(0.72);
    expect(timelineScrubberScale(4)).toBeCloseTo(0.72);
  });

  it("marks each year once, on the boundary where it begins", () => {
    const dates = ["2024-03-02", "2024-07-19", "2025-01-08", "2025-05-30", "2026-02-11"].map((d) => new Date(`${d}T12:00:00Z`));
    expect(timelineScrubberYears(dates)).toEqual([
      { key: "2024", label: "’24", position: 0 },
      { key: "2025", label: "’25", position: 1.5 },
      { key: "2026", label: "’26", position: 3.5 },
    ]);
    expect(timelineScrubberYears(dates.slice(0, 1), (d) => String(d.getUTCFullYear()))).toEqual([{ key: "2024", label: "2024", position: 0 }]);
  });
});
