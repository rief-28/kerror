import { describe, it, expect } from "vitest";
import { extractCodeContext } from "../src/lib/context-extractor";

describe("extractCodeContext", () => {
  it("mengekstrak potongan kode jika file ada di dalam proyek", () => {
    const fakeError = "TypeError: Cannot read properties at src/index.ts:10:5";
    const context = extractCodeContext(fakeError);

    expect(context).not.toBeNull();
    expect(context).toContain("File: src");
    expect(context).toContain(">> 10 |");
  });

  it("mengabaikan file sensitif seperti .env", () => {
    const fakeError = "Error parsing .env:3";
    const context = extractCodeContext(fakeError);

    expect(context).toBeNull();
  });
});