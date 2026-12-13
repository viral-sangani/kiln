// The containers track's shared helpers: how rolling text splits a status into parts that can re-enter one by one.
import { describe, expect, it } from "vitest";
import { rollingParts } from "../src/core/containers.js";

describe("rollingParts", () => {
  it("keeps words and the whitespace between them as separate parts", () => {
    expect(rollingParts("Updated 2 min ago")).toEqual(["Updated", " ", "2", " ", "min", " ", "ago"]);
  });

  it("keeps runs of whitespace whole and drops empty edges", () => {
    expect(rollingParts("  34.2 of  50 GB ")).toEqual(["  ", "34.2", " ", "of", "  ", "50", " ", "GB", " "]);
  });

  it("joins back to the same text, so the hidden copy and the parts always agree", () => {
    for (const text of ["", "Deployed", "Synced\tjust now", "a  b   c"]) {
      expect(rollingParts(text).join("")).toBe(text);
    }
  });

  it("returns nothing for empty text", () => {
    expect(rollingParts("")).toEqual([]);
  });
});
