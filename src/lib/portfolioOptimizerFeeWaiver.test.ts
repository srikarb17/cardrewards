import { describe, it, expect } from "vitest";
import type { CreditCard } from "@/data/cards";
import { scoreCombo, optimizePortfolio } from "./portfolioOptimizer";

function card(o: Partial<CreditCard> & Pick<CreditCard, "id" | "name" | "issuer" | "type" | "defaultRate">): CreditCard {
  return { annualFee: 0, categoryRates: {}, pointConversion: 0.25, ...o } as CreditCard;
}

describe("scoreCombo — fee waiver on routed annual spend", () => {
  const feeCard = card({
    id: "fee-card", name: "Fee Card", issuer: "T", type: "cashback",
    defaultRate: 1, annualFee: 5000,
    feeWaiver: { spendRequired: 120000, period: "yearly" },
  });

  it("waives the fee exactly at the threshold", () => {
    const s = scoreCombo([feeCard], { other: 10000 }); // 120,000/yr routed
    expect(s.annualFees).toBe(5000);
    expect(s.feesWaived).toBe(5000);
    expect(s.annualNet).toBe(s.annualGross - 5000 + 5000);
  });

  it("does not waive just below the threshold", () => {
    const s = scoreCombo([feeCard], { other: 9999 }); // 119,988/yr
    expect(s.annualFees).toBe(5000);
    expect(s.feesWaived).toBe(0);
    expect(s.annualNet).toBe(s.annualGross - 5000);
  });

  it("does not affect cards without feeWaiver", () => {
    const plain = card({ id: "plain", name: "Plain", issuer: "T", type: "cashback", defaultRate: 1, annualFee: 2000 });
    const s = scoreCombo([plain], { other: 500000 });
    expect(s.feesWaived).toBe(0);
    expect(s.annualNet).toBe(s.annualGross - 2000);
  });

  it("waives only the card whose routed spend crosses its threshold", () => {
    const groceryFee = card({
      id: "grocery-fee", name: "Grocery Fee", issuer: "T", type: "cashback",
      defaultRate: 1, categoryRates: { groceries: 5 }, annualFee: 3000,
      feeWaiver: { spendRequired: 60000, period: "yearly" },
    });
    const diningFee = card({
      id: "dining-fee", name: "Dining Fee", issuer: "T", type: "cashback",
      defaultRate: 1, categoryRates: { dining: 5 }, annualFee: 3000,
      feeWaiver: { spendRequired: 600000, period: "yearly" },
    });
    // routes groceries 10k/mo → grocery-fee (120k/yr, waives), dining 2k/mo → dining-fee (24k/yr, no waiver)
    const s = scoreCombo([groceryFee, diningFee], { groceries: 10000, dining: 2000 });
    expect(s.annualFees).toBe(6000);
    expect(s.feesWaived).toBe(3000);
  });

  it("currentPortfolio flips from negative to positive when waiver applies", () => {
    // Card earns 1% on other, big fee. Without waiver: net = 12*10000*0.01 - 5000 = 1200 - 5000 = -3800.
    // At threshold: waiver kicks in, net becomes +1200.
    const feeCardLow = card({
      id: "low", name: "Low", issuer: "T", type: "cashback",
      defaultRate: 1, annualFee: 5000,
      feeWaiver: { spendRequired: 120000, period: "yearly" },
    });
    const filler = card({ id: "filler", name: "Filler", issuer: "T", type: "cashback", defaultRate: 0.5 });
    const out = optimizePortfolio({
      spends: { other: 10000 },
      ownedCardIds: ["low", "filler"],
      comboSize: 1,
      feeFilter: "any",
      cards: [feeCardLow, filler],
    });
    expect(out.currentPortfolio).not.toBeNull();
    expect(out.currentPortfolio!.annualNet).toBeGreaterThan(0);
    expect(out.currentPortfolio!.feesWaived).toBe(5000);
  });
});
