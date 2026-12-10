// The pure helpers behind Data table, Tree table and the Records table block: comparing and sorting cells, the sort
// cycle, and CSV text.
import { describe, expect, it } from "vitest";
import { compareCells, csvField, isEmptyCell, nextSort, sortRowsBy, sortWord, toCsv } from "../src/core/tables.js";

describe("compareCells", () => {
  it("compares numbers, dates, booleans and bigints by size", () => {
    expect(compareCells(2, 10)).toBeLessThan(0);
    expect(compareCells(new Date("2026-12-01"), new Date("2026-11-01"))).toBeGreaterThan(0);
    expect(compareCells(false, true)).toBeLessThan(0);
    expect(compareCells(10n, 9n)).toBeGreaterThan(0);
  });

  it("compares text the way people read it: numbers inside text by value, case ignored", () => {
    expect(compareCells("INV-9", "INV-10")).toBeLessThan(0);
    expect(compareCells("alder", "Birch")).toBeLessThan(0);
    expect(compareCells("Cedar", "cedar")).toBe(0);
  });
});

describe("sortRowsBy", () => {
  const rows = [
    { id: "a", n: 3 },
    { id: "b", n: null },
    { id: "c", n: 1 },
    { id: "d", n: 3 },
    { id: "e", n: "" },
  ];
  const ids = (list: typeof rows) => list.map((r) => r.id);

  it("sorts both ways, keeps ties in their order, and leaves empty cells last either way", () => {
    expect(ids(sortRowsBy(rows, (r) => r.n, "asc"))).toEqual(["c", "a", "d", "b", "e"]);
    expect(ids(sortRowsBy(rows, (r) => r.n, "desc"))).toEqual(["a", "d", "c", "b", "e"]);
  });

  it("returns a new array", () => {
    const sorted = sortRowsBy(rows, (r) => r.n, "asc");
    expect(sorted).not.toBe(rows);
    expect(ids(rows)).toEqual(["a", "b", "c", "d", "e"]);
  });

  it("treats null, undefined, empty text and NaN as empty", () => {
    expect([null, undefined, "", Number.NaN].every(isEmptyCell)).toBe(true);
    expect([0, false, "0", " "].some(isEmptyCell)).toBe(false);
  });
});

describe("nextSort", () => {
  it("goes ascending, descending, then off, and starts again on another column", () => {
    const asc = nextSort(null, "amount");
    expect(asc).toEqual({ key: "amount", direction: "asc" });
    const desc = nextSort(asc, "amount");
    expect(desc).toEqual({ key: "amount", direction: "desc" });
    expect(nextSort(desc, "amount")).toBeNull();
    expect(nextSort(desc, "name")).toEqual({ key: "name", direction: "asc" });
    expect(sortWord("asc")).toBe("ascending");
    expect(sortWord("desc")).toBe("descending");
  });
});

describe("CSV", () => {
  it("quotes fields with commas, quotes, line breaks or edge spaces, and doubles quotes", () => {
    expect(csvField("plain")).toBe("plain");
    expect(csvField("Pilot, phase 2")).toBe('"Pilot, phase 2"');
    expect(csvField('The "big" one')).toBe('"The ""big"" one"');
    expect(csvField("two\nlines")).toBe('"two\nlines"');
    expect(csvField(" padded")).toBe('" padded"');
  });

  it("defuses text a spreadsheet would run as a formula, but leaves signed numbers alone", () => {
    expect(csvField("=SUM(A1:A9)")).toBe("'=SUM(A1:A9)");
    expect(csvField("@cmd")).toBe("'@cmd");
    expect(csvField("+1-555-0100 x")).toBe("'+1-555-0100 x");
    expect(csvField("-12.5")).toBe("-12.5");
    expect(csvField("+1,200")).toBe('"+1,200"');
  });

  it("joins rows with CRLF", () => {
    expect(
      toCsv([
        ["Deal", "Value"],
        ["Renewal", "2000"],
      ]),
    ).toBe("Deal,Value\r\nRenewal,2000");
  });
});
