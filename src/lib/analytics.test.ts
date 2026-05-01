import { describe, it, expect } from "vitest";
import { sanitizeProperties } from "./analytics";

describe("sanitizeProperties", () => {
  it("strips forbidden keys", () => {
    const out = sanitizeProperties({
      email: "a@b.com",
      amount: 1000,
      card_number: "4111111111111111",
      ok_field: "ok",
    });
    expect(out).toEqual({ ok_field: "ok" });
  });
  it("drops values that look like card numbers", () => {
    const out = sanitizeProperties({ ref: "4111 1111 1111 1111" });
    expect(out.ref).toBeUndefined();
  });
  it("truncates long strings to 120 chars", () => {
    const long = "x".repeat(500);
    const out = sanitizeProperties({ note_field: long });
    expect((out.note_field as string).length).toBe(120);
  });
  it("keeps numbers, booleans, and null", () => {
    const out = sanitizeProperties({ a: 1, b: true, c: null });
    expect(out).toEqual({ a: 1, b: true, c: null });
  });
});
