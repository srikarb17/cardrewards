import { describe, it, expect } from "vitest";
import { validateForPromotion, getVerificationQueue, ADMIN_INGESTION_NOTE } from "./ingestionWorkflow";

describe("ingestionWorkflow", () => {
  it("rejects an empty card", () => {
    const r = validateForPromotion({});
    expect(r.ok).toBe(false);
    expect(r.problems.length).toBeGreaterThan(0);
  });

  it("rejects a card missing lastVerified or sourceUrl", () => {
    const r = validateForPromotion({
      id: "x", name: "X", issuer: "Y", type: "cashback",
      annualFee: 0, defaultRate: 1, categoryRates: { online: 5 },
    });
    expect(r.ok).toBe(false);
    expect(r.problems).toContain("missing lastVerified date");
    expect(r.problems).toContain("missing sourceUrl (official issuer URL)");
  });

  it("accepts a fully populated card", () => {
    const r = validateForPromotion({
      id: "x", name: "X", issuer: "Y", type: "cashback",
      annualFee: 0, defaultRate: 1, categoryRates: { online: 5 },
      lastVerified: "2026-05-03",
      sourceUrl: "https://issuer.example/mitc.pdf",
    });
    expect(r.ok).toBe(true);
    expect(r.problems).toEqual([]);
  });

  it("returns a non-empty verification queue", () => {
    const q = getVerificationQueue();
    expect(Array.isArray(q)).toBe(true);
    expect(q.length).toBeGreaterThan(0);
  });

  it("exposes an admin ingestion note", () => {
    expect(ADMIN_INGESTION_NOTE).toMatch(/official issuer verification/i);
  });
});
