import { describe, it, expect } from "vitest";
import { sanitizeText } from "../src/lib/sanitizer";

describe("sanitizeText", () => {
  it("menyensor API_KEY, PASSWORD, dan Bearer token", () => {
    const raw = `
      API_KEY=rahasia123
      PASSWORD="passwordku"
      Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9
    `;
    const result = sanitizeText(raw);

    expect(result).toContain("API_KEY=[REDACTED]");
    expect(result).toContain("PASSWORD=[REDACTED]");
    expect(result).toContain("Bearer [REDACTED]");
    expect(result).not.toContain("rahasia123");
    expect(result).not.toContain("passwordku");
  });

  it("menyensor password di dalam URL database", () => {
    const raw = "Error connecting to postgres://admin:supersecret@localhost:5432/mydb";
    const result = sanitizeText(raw);

    expect(result).toBe("Error connecting to postgres://admin:[REDACTED]@localhost:5432/mydb");
  });
});