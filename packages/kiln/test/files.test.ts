// File sizes, image types and accept lists, shared by File dropzone, Prompt input and Message (src/core/files.ts).
import { describe, expect, it } from "vitest";
import { acceptsFile, formatBytes, isImageType } from "../src/core/files.js";

describe("formatBytes", () => {
  it("reads like a file manager", () => {
    expect(formatBytes(812)).toBe("812 B");
    expect(formatBytes(1024)).toBe("1 KB");
    expect(formatBytes(1536)).toBe("1.5 KB");
    expect(formatBytes(48 * 1024)).toBe("48 KB");
    expect(formatBytes(248_000)).toBe("242 KB");
    expect(formatBytes(2 * 1024 * 1024)).toBe("2 MB");
    expect(formatBytes(2_400_000)).toBe("2.3 MB");
    expect(formatBytes(3.4 * 1024 * 1024)).toBe("3.4 MB");
    expect(formatBytes(12.4 * 1024 * 1024)).toBe("12 MB");
    expect(formatBytes(1.2 * 1024 ** 3)).toBe("1.2 GB");
    expect(formatBytes(5 * 1024 ** 3)).toBe("5 GB");
  });

  it("never prints 1000 or more of a unit", () => {
    expect(formatBytes(999)).toBe("999 B");
    expect(formatBytes(1000)).toBe("1 KB");
    expect(formatBytes(1_023_500)).toBe("1 MB");
    expect(formatBytes(1024 * 1024 - 100)).toBe("1 MB");
    expect(formatBytes(1024 ** 3 - 1000)).toBe("1 GB");
  });

  it("gives nothing for a size it can't read", () => {
    expect(formatBytes(Number.NaN)).toBe("");
    expect(formatBytes(-1)).toBe("");
  });
});

describe("isImageType", () => {
  it("knows images by MIME type", () => {
    expect(isImageType("image/png")).toBe(true);
    expect(isImageType("application/pdf")).toBe(false);
    expect(isImageType(undefined)).toBe(false);
  });
});

describe("acceptsFile", () => {
  const pdf = { name: "Invoice March.PDF", type: "application/pdf" };
  const png = { name: "scan.png", type: "image/png" };
  const csv = { name: "export.csv", type: "" };
  const untyped = { name: "notes" };

  it("accepts everything without a list", () => {
    expect(acceptsFile(untyped, undefined)).toBe(true);
    expect(acceptsFile(pdf, "")).toBe(true);
    expect(acceptsFile(pdf, " ")).toBe(true);
  });

  it("matches extensions without case, exact types and wildcards, like the file input", () => {
    expect(acceptsFile(pdf, ".pdf")).toBe(true);
    expect(acceptsFile(pdf, "application/pdf")).toBe(true);
    expect(acceptsFile(png, "image/png")).toBe(true);
    expect(acceptsFile(png, "image/*")).toBe(true);
    expect(acceptsFile(png, "image/*,.pdf")).toBe(true);
    expect(acceptsFile(csv, "image/*, .csv")).toBe(true);
    expect(acceptsFile(csv, "image/*,.pdf")).toBe(false);
    expect(acceptsFile(pdf, "image/*, .docx")).toBe(false);
    expect(acceptsFile(untyped, "image/*")).toBe(false);
  });
});
