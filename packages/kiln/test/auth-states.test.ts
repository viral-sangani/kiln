// The pure helpers behind Porcelain's auth and empty-state blocks: the email checks, the greeting name, the countdown
// clock, rejection messages, and the empty scenes' frames and path data (src/core/auth-states.tsx).
import { describe, expect, it } from "vitest";
import {
  EMPTY_SCENE_DELAYS,
  EMPTY_SCENE_FRAMES,
  EMPTY_SCENE_KINDS,
  EMPTY_SCENE_VIEW,
  authClock,
  authEmailError,
  authEmailFix,
  authErrorMessage,
  authFirstName,
  authNameFromEmail,
  emptyScenePath,
  type EmptySceneId,
  type EmptyScenePhase,
} from "../src/core/auth-states.js";

describe("authEmailError", () => {
  it("asks for an address, then for a whole one, then is happy", () => {
    expect(authEmailError("")).toBe("Enter your email address.");
    expect(authEmailError("   ")).toBe("Enter your email address.");
    expect(authEmailError("mira@harbor")).toBe("Enter a full address, like name@example.com.");
    expect(authEmailError("mira.chen@harbor.dev")).toBe("");
    expect(authEmailError("  mira.chen@harbor.dev ")).toBe("");
  });
});

describe("authEmailFix", () => {
  it("suggests the common domain for a known typo, keeping the name", () => {
    expect(authEmailFix("mira@gmial.com")).toBe("mira@gmail.com");
    expect(authEmailFix(" Mira.Chen@Hotmial.com ")).toBe("mira.chen@hotmail.com");
    expect(authEmailFix("mira@outlook.co")).toBe("mira@outlook.com");
  });

  it("stays quiet for correct, unknown or malformed addresses", () => {
    expect(authEmailFix("mira@gmail.com")).toBe("");
    expect(authEmailFix("mira@harbor.dev")).toBe("");
    expect(authEmailFix("@gmial.com")).toBe("");
    expect(authEmailFix("mira@gmial.com@x")).toBe("");
    expect(authEmailFix("")).toBe("");
  });
});

describe("authNameFromEmail and authFirstName", () => {
  it("guesses a display name from the part before the @", () => {
    expect(authNameFromEmail("mira.chen@harbor.dev")).toBe("Mira Chen");
    expect(authNameFromEmail("jonah_weiss+news@harbor.dev")).toBe("Jonah Weiss");
    expect(authNameFromEmail("ops@harbor.dev")).toBe("Ops");
  });

  it("skips parts without letters and never returns more than two words", () => {
    expect(authNameFromEmail("2026.mira@harbor.dev")).toBe("Mira");
    expect(authNameFromEmail("a.b.c@harbor.dev")).toBe("A B");
    expect(authNameFromEmail("1234@harbor.dev")).toBe("");
  });

  it("takes the first word of a name", () => {
    expect(authFirstName("  Mira Chen ")).toBe("Mira");
    expect(authFirstName("")).toBe("");
  });
});

describe("authClock", () => {
  it("shows minutes and two-digit seconds, never below zero", () => {
    expect(authClock(75)).toBe("1:15");
    expect(authClock(9)).toBe("0:09");
    expect(authClock(0)).toBe("0:00");
    expect(authClock(-4)).toBe("0:00");
    expect(authClock(29.6)).toBe("0:30");
  });
});

describe("authErrorMessage", () => {
  it("uses an Error's message or a string, and the fallback otherwise", () => {
    expect(authErrorMessage(new Error("That code has expired."))).toBe("That code has expired.");
    expect(authErrorMessage("Too many tries.")).toBe("Too many tries.");
    expect(authErrorMessage(new Error(""), "Try again.")).toBe("Try again.");
    expect(authErrorMessage(undefined)).toBe("Something went wrong. Try again.");
    expect(authErrorMessage({ code: 500 }, "Try again.")).toBe("Try again.");
  });
});

const SCENES = Object.keys(EMPTY_SCENE_FRAMES) as EmptySceneId[];
const PHASES: EmptyScenePhase[] = ["idle", "loading", "done"];

describe("EMPTY_SCENE_FRAMES", () => {
  it("draws every scene and phase from the same ten primitives, so any frame can morph into any other", () => {
    expect(SCENES.sort()).toEqual(["inbox", "map", "offline", "search"]);
    expect(EMPTY_SCENE_DELAYS).toHaveLength(EMPTY_SCENE_KINDS.length);
    const lengths = EMPTY_SCENE_FRAMES.search.idle.prims.map((prim) => prim.geo.length);
    for (const scene of SCENES)
      for (const phase of PHASES) {
        const frame = EMPTY_SCENE_FRAMES[scene][phase];
        expect(frame.prims).toHaveLength(EMPTY_SCENE_KINDS.length);
        expect(frame.prims.map((prim) => prim.kind)).toEqual(EMPTY_SCENE_KINDS);
        expect(frame.prims.map((prim) => prim.geo.length)).toEqual(lengths);
        expect(frame.label.length).toBeGreaterThan(10);
        for (const prim of frame.prims) {
          expect(prim.geo.every(Number.isFinite)).toBe(true);
          expect(prim.fx.every((v) => v >= 0 && v <= 1)).toBe(true);
        }
      }
  });

  it("gives each phase that looks different its own description", () => {
    const differs = (a: EmptyScenePhase, b: EmptyScenePhase, scene: EmptySceneId) => {
      const [x, y] = [EMPTY_SCENE_FRAMES[scene][a], EMPTY_SCENE_FRAMES[scene][b]];
      return JSON.stringify(x.prims) !== JSON.stringify(y.prims);
    };
    for (const scene of SCENES)
      for (const [a, b] of [
        ["idle", "done"],
        ["idle", "loading"],
        ["loading", "done"],
      ] as const)
        if (differs(a, b, scene)) expect(EMPTY_SCENE_FRAMES[scene][a].label).not.toBe(EMPTY_SCENE_FRAMES[scene][b].label);
    // Only the inbox looks the same once done: the check was already there ("Still all caught up").
    expect(SCENES.filter((scene) => differs("idle", "done", scene)).sort()).toEqual(["map", "offline", "search"]);
    expect(SCENES.every((scene) => scene === "search" || differs("idle", "loading", scene))).toBe(true);
  });

  it("keeps every idle drawing inside the view box", () => {
    for (const scene of SCENES) {
      const tiles = EMPTY_SCENE_FRAMES[scene].idle.prims.filter((prim) => prim.kind === "tile" && prim.geo[2]! > 0);
      for (const prim of tiles) {
        expect(prim.geo[0]).toBeGreaterThan(0);
        expect(prim.geo[0]).toBeLessThan(EMPTY_SCENE_VIEW.width);
        expect(prim.geo[1]).toBeGreaterThan(0);
        expect(prim.geo[1]).toBeLessThan(EMPTY_SCENE_VIEW.height);
      }
    }
  });
});

describe("emptyScenePath", () => {
  const frame = EMPTY_SCENE_FRAMES.search.idle;
  const at = (kind: string) => frame.prims.findIndex((prim) => prim.kind === kind);

  it("closes tiles and the body, and draws nothing for a tile with no size", () => {
    const tile = frame.prims[at("tile")]!;
    expect(emptyScenePath("tile", tile.geo, 1)).toEqual({ d: expect.stringMatching(/^M[\d.\s-]+(L[\d.\s-]+)+Z$/), dash: "none" });
    const flat = [...tile.geo];
    flat[2] = 0;
    expect(emptyScenePath("tile", flat, 1).d).toBe("");
    const body = frame.prims[at("body")]!;
    expect(emptyScenePath("body", body.geo, 1).d).toMatch(/^M.+Z$/);
  });

  it("draws only as much of a stroke as `drawn` asks for, and moves with the pointer drift", () => {
    const stroke = frame.prims[at("stroke")]!;
    expect(emptyScenePath("stroke", stroke.geo, 0).d).toBe("");
    const half = emptyScenePath("stroke", stroke.geo, 0.5).d;
    const whole = emptyScenePath("stroke", stroke.geo, 1).d;
    expect(half).toMatch(/^M/);
    expect(half).not.toBe(whole);
    expect(emptyScenePath("stroke", stroke.geo, 1, 2, 2).d).not.toBe(whole);
  });
});
