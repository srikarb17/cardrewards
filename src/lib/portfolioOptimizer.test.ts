import { describe, it, expect } from "vitest";
import type { CreditCard } from "@/data/cards";
import { optimizePortfolio, scoreCombo, monthlyRewardFor } from "./portfolioOptimizer";

// Minimal synthetic card factory.
function card(overrides: Partial<CreditCard> & Pick<CreditCard, "id" | "name" | "issuer" | "type" | "defaultRate">): CreditCard {
  return {
    annualFee: 0,
    categoryRates: {},
    pointConversion: 0.25,
    ...overrides,
  } as CreditCard;
}

describe("portfolioOptimizer", () => {
  it("picks the obviously-better card for a matched profile", () => {
    const groceryKing = card({
      id: "grocery-king",
      name: "Grocery King",
      issuer: "Test",
      type: "cashback",
      defaultRate: 1,
      categoryRates: { groceries: 5 },
    });
    const boring = card({
      id: "boring",
      name: "Boring 1%",
      issuer: "Test",
      type: "cashback",
      defaultRate: 1,
    });
    const out = optimizePortfolio({
      spends: { groceries: 10000 },
      ownedCardIds: [],
      comboSize: 1,
      feeFilter: "any",
      cards: [groceryKing, boring],
    });
    expect(out.bestCombo.cardIds).toEqual(["grocery-king"]);
  });

  it("caps binding: a low-cap 5% card loses to an uncapped 2% card at high spend", () => {
    const capped = card({
      id: "capped5",
      name: "Capped 5%",
      issuer: "Test",
      type: "cashback",
      defaultRate: 5,
      cashbackCap: 500, // ₹500 / month
    });
    const flat2 = card({
      id: "flat2",
      name: "Flat 2%",
      issuer: "Test",
      type: "cashback",
      defaultRate: 2, // uncapped
    });
    // ₹100,000/mo other: capped = 500, flat2 = 2000
    const out = optimizePortfolio({
      spends: { other: 100000 },
      ownedCardIds: [],
      comboSize: 1,
      feeFilter: "any",
      cards: [capped, flat2],
    });
    expect(out.bestCombo.cardIds).toEqual(["flat2"]);
  });

  it("net-of-fee: a high-fee card loses when spends are tiny", () => {
    const premium = card({
      id: "premium",
      name: "Premium 3%",
      issuer: "Test",
      type: "cashback",
      defaultRate: 3,
      annualFee: 10000,
    });
    const free = card({
      id: "free1",
      name: "Free 1%",
      issuer: "Test",
      type: "cashback",
      defaultRate: 1,
    });
    const out = optimizePortfolio({
      spends: { other: 1000 }, // ₹1k/mo
      ownedCardIds: [],
      comboSize: 1,
      feeFilter: "any",
      cards: [premium, free],
    });
    expect(out.bestCombo.cardIds).toEqual(["free1"]);
  });

  it("excluded category contributes ₹0", () => {
    const rentExcluded = card({
      id: "no-rent",
      name: "No Rent",
      issuer: "Test",
      type: "cashback",
      defaultRate: 2,
      excludedCategories: ["rent"],
    });
    const reward = monthlyRewardFor(rentExcluded, "rent", 50000);
    expect(reward).toBe(0);
    const s = scoreCombo([rentExcluded], { rent: 50000 });
    expect(s.monthlyGross).toBe(0);
  });

  it("delta ≥ 0 when owned cards are inside the candidate pool", () => {
    const a = card({ id: "a", name: "A", issuer: "T", type: "cashback", defaultRate: 1.5 });
    const b = card({ id: "b", name: "B", issuer: "T", type: "cashback", defaultRate: 2 });
    const c = card({ id: "c", name: "C", issuer: "T", type: "cashback", defaultRate: 5, categoryRates: { online: 5 } });
    const out = optimizePortfolio({
      spends: { online: 5000, other: 3000 },
      ownedCardIds: ["a"],
      comboSize: 2,
      feeFilter: "any",
      cards: [a, b, c],
    });
    expect(out.delta).toBeGreaterThanOrEqual(0);
    expect(out.currentPortfolio).not.toBeNull();
  });

  it("feeFilter 'free' excludes paid cards from bestCombo but not currentPortfolio", () => {
    const paidOwned = card({
      id: "paid",
      name: "Paid",
      issuer: "T",
      type: "cashback",
      defaultRate: 3,
      annualFee: 5000,
    });
    const freeAlt = card({
      id: "freealt",
      name: "Free Alt",
      issuer: "T",
      type: "cashback",
      defaultRate: 2,
      annualFee: 0,
    });
    const out = optimizePortfolio({
      spends: { other: 5000 },
      ownedCardIds: ["paid"],
      comboSize: 1,
      feeFilter: "free",
      cards: [paidOwned, freeAlt],
    });
    expect(out.bestCombo.cardIds).toEqual(["freealt"]);
    expect(out.currentPortfolio?.cardIds).toEqual(["paid"]);
    // currentPortfolio still uses paid card (annualFee subtracted).
    expect(out.currentPortfolio!.annualFees).toBe(5000);
  });

  it("bestAddition proposes a card that improves net value for owners", () => {
    const owned = card({
      id: "owned",
      name: "Owned 1%",
      issuer: "T",
      type: "cashback",
      defaultRate: 1,
    });
    const upgrade = card({
      id: "upgrade",
      name: "Upgrade 5% online",
      issuer: "T",
      type: "cashback",
      defaultRate: 1,
      categoryRates: { online: 5 },
    });
    const out = optimizePortfolio({
      spends: { online: 10000 },
      ownedCardIds: ["owned"],
      comboSize: 2,
      feeFilter: "any",
      cards: [owned, upgrade],
    });
    expect(out.bestAddition?.cardId).toBe("upgrade");
    expect(out.bestAddition!.incrementalAnnualNet).toBeGreaterThan(0);
  });
});
