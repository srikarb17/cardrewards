import { describe, it, expect } from "vitest";
import { auditCardData, STALE_DAYS } from "./dataAudit";
import type { CreditCard } from "@/data/cards";
import type { CardRedemption } from "@/data/redemptions";

const NOW = new Date("2026-05-01T00:00:00Z");

const baseCard = (overrides: Partial<CreditCard> = {}): CreditCard => ({
  id: "x",
  name: "X",
  issuer: "Bank",
  type: "rewards",
  annualFee: 0,
  categoryRates: { online: 1 },
  defaultRate: 1,
  lastVerified: "2026-04-15",
  ...overrides,
});

describe("auditCardData", () => {
  it("flags missing lastVerified", () => {
    const r = auditCardData([baseCard({ lastVerified: undefined })], [], NOW);
    expect(r.missingLastVerified).toHaveLength(1);
  });

  it("flags stale verification beyond threshold", () => {
    const oldDate = new Date(NOW.getTime() - (STALE_DAYS + 10) * 86_400_000)
      .toISOString()
      .slice(0, 10);
    const r = auditCardData([baseCard({ lastVerified: oldDate })], [], NOW);
    expect(r.staleVerification).toHaveLength(1);
  });

  it("does not flag discontinued cards as missing verification", () => {
    const r = auditCardData(
      [baseCard({ lastVerified: undefined, discontinued: true })],
      [],
      NOW,
    );
    expect(r.missingLastVerified).toHaveLength(0);
  });

  it("flags missing categoryRates", () => {
    const r = auditCardData([baseCard({ categoryRates: {} })], [], NOW);
    expect(r.missingCategoryRates).toHaveLength(1);
  });

  it("flags duplicate ids", () => {
    const r = auditCardData([baseCard({ id: "dup" }), baseCard({ id: "dup" })], [], NOW);
    expect(r.duplicateIds).toEqual(["dup"]);
  });

  it("flags non-cashback cards missing redemption mapping", () => {
    const r = auditCardData([baseCard({ id: "a", type: "rewards" })], [], NOW);
    expect(r.missingRedemption.map((c) => c.id)).toContain("a");
  });

  it("does not require redemption for cashback cards", () => {
    const r = auditCardData([baseCard({ id: "cb", type: "cashback" })], [], NOW);
    expect(r.missingRedemption).toHaveLength(0);
  });

  it("flags cashback cards with no caps", () => {
    const r = auditCardData([baseCard({ id: "cb", type: "cashback" })], [], NOW);
    expect(r.capLikelyMissing.map((c) => c.id)).toContain("cb");
  });

  it("flags orphan redemption entries", () => {
    const reds: CardRedemption[] = [{ cardId: "ghost", options: [] }];
    const r = auditCardData([baseCard({ id: "a", type: "cashback" })], reds, NOW);
    expect(r.orphanRedemptions).toEqual(["ghost"]);
  });

  it("flags malformed cards missing required fields", () => {
    const broken = baseCard({ id: "" });
    const r = auditCardData([broken], [], NOW);
    expect(r.malformedCards).toHaveLength(1);
  });
});

describe("auditCardData - category key hygiene", () => {
  it("flags categoryRates keys that are not spend categories", () => {
    const r = auditCardData([baseCard({ id: "a", categoryRates: { online: 1, airlines: 2 } })], [], NOW);
    expect(r.unmappedCategoryKeys).toEqual([
      { cardId: "a", key: "airlines", field: "categoryRates" },
    ]);
  });

  it("does not flag excludedCategories that are outside the spend categories", () => {
    const r = auditCardData([baseCard({ id: "a", excludedCategories: ["wallet", "emi"] })], [], NOW);
    expect(r.unmappedCategoryKeys).toHaveLength(0);
  });

  it("flags a category cap on a category the card excludes", () => {
    const r = auditCardData(
      [
        baseCard({
          id: "a",
          excludedCategories: ["insurance"],
          categoryCaps: [{ category: "insurance", cap: 1000, period: "monthly", unit: "points" }],
        }),
      ],
      [],
      NOW,
    );
    expect(r.deadCategoryCaps).toEqual([{ cardId: "a", category: "insurance" }]);
  });

  it("flags cards that set both milestone and milestones", () => {
    const r = auditCardData(
      [
        baseCard({
          id: "a",
          milestone: { spendRequired: 100, benefit: 10, period: "monthly" },
          milestones: [{ spendRequired: 100, benefit: 10, period: "monthly" }],
        }),
      ],
      [],
      NOW,
    );
    expect(r.milestoneConflicts).toEqual(["a"]);
  });
});
