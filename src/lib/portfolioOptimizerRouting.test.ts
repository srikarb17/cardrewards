import { describe, it, expect } from "vitest";
import type { CreditCard } from "@/data/cards";
import { optimizePortfolio, scoreCombo } from "./portfolioOptimizer";

// Minimal synthetic card factory (mirrors portfolioOptimizer.test.ts helper).
function card(
  overrides: Partial<CreditCard> &
    Pick<CreditCard, "id" | "name" | "issuer" | "type" | "defaultRate">,
): CreditCard {
  return {
    annualFee: 0,
    categoryRates: {},
    pointConversion: 0.25,
    ...overrides,
  } as CreditCard;
}

// ── FEATURE 1: per-category routing (produced by scoreCombo.routing) ──
describe("scoreCombo routing (per-category swipe guidance)", () => {
  const grocer = card({
    id: "grocer",
    name: "Grocer",
    issuer: "T",
    type: "cashback",
    defaultRate: 1,
    categoryRates: { groceries: 5 },
  });
  const diner = card({
    id: "diner",
    name: "Diner",
    issuer: "T",
    type: "cashback",
    defaultRate: 1,
    categoryRates: { dining: 10 },
  });

  it("routes each category to the card that earns the most there", () => {
    const s = scoreCombo([grocer, diner], { groceries: 10000, dining: 5000 });
    const byCat = Object.fromEntries(s.routing.map((r) => [r.category, r]));
    expect(byCat.groceries.cardId).toBe("grocer");
    expect(byCat.dining.cardId).toBe("diner");
    // Values > 0 for both.
    expect(byCat.groceries.monthlyReward).toBeGreaterThan(0);
    expect(byCat.dining.monthlyReward).toBeGreaterThan(0);
  });

  it("excludes zero-spend categories from routing entirely", () => {
    const s = scoreCombo([grocer, diner], { groceries: 10000, dining: 0, fuel: 0 });
    const cats = s.routing.map((r) => r.category);
    expect(cats).toEqual(["groceries"]);
  });

  it("ties are deterministic (identical repeated calls produce identical routing)", () => {
    const twinA = card({
      id: "twin-a",
      name: "Twin A",
      issuer: "T",
      type: "cashback",
      defaultRate: 2,
    });
    const twinB = card({
      id: "twin-b",
      name: "Twin B",
      issuer: "T",
      type: "cashback",
      defaultRate: 2,
    });
    const r1 = scoreCombo([twinA, twinB], { other: 5000 }).routing[0];
    const r2 = scoreCombo([twinA, twinB], { other: 5000 }).routing[0];
    expect(r1.monthlyReward).toBe(r2.monthlyReward);
    expect(r1.cardId).toBe(r2.cardId);
    expect(r1.cardId).not.toBeNull();
  });

  it("category with no card earning anything gets cardId=null and reward=0", () => {
    const excluded = card({
      id: "excluded",
      name: "Excluded",
      issuer: "T",
      type: "cashback",
      defaultRate: 0,
      excludedCategories: ["rent"],
    });
    const s = scoreCombo([excluded], { rent: 10000 });
    expect(s.routing[0].cardId).toBeNull();
    expect(s.routing[0].monthlyReward).toBe(0);
  });
});

// ── FEATURE 2: current-portfolio value + delta ──
describe("optimizePortfolio current portfolio & delta", () => {
  const grocer = card({
    id: "grocer",
    name: "Grocer",
    issuer: "T",
    type: "cashback",
    defaultRate: 1,
    categoryRates: { groceries: 5 },
  });
  const diner = card({
    id: "diner",
    name: "Diner",
    issuer: "T",
    type: "cashback",
    defaultRate: 1,
    categoryRates: { dining: 10 },
  });
  const meh = card({
    id: "meh",
    name: "Meh",
    issuer: "T",
    type: "cashback",
    defaultRate: 1,
  });

  it("single owned card sets currentPortfolio to that card's score", () => {
    const out = optimizePortfolio({
      spends: { groceries: 10000 },
      ownedCardIds: ["meh"],
      comboSize: 1,
      feeFilter: "any",
      cards: [grocer, diner, meh],
    });
    expect(out.currentPortfolio).not.toBeNull();
    expect(out.currentPortfolio!.cardIds).toEqual(["meh"]);
  });

  it("multiple owned cards route each category to its best owned card", () => {
    const out = optimizePortfolio({
      spends: { groceries: 10000, dining: 5000 },
      ownedCardIds: ["grocer", "diner"],
      comboSize: 1,
      feeFilter: "any",
      cards: [grocer, diner, meh],
    });
    const routing = out.currentPortfolio!.routing;
    const byCat = Object.fromEntries(routing.map((r) => [r.category, r.cardId]));
    expect(byCat.groceries).toBe("grocer");
    expect(byCat.dining).toBe("diner");
  });

  it("delta is positive when owned setup is suboptimal", () => {
    const out = optimizePortfolio({
      spends: { groceries: 10000 },
      ownedCardIds: ["meh"],
      comboSize: 1,
      feeFilter: "any",
      cards: [grocer, diner, meh],
    });
    expect(out.delta).toBeGreaterThan(0);
    expect(out.bestCombo.annualNet).toBeGreaterThan(out.currentPortfolio!.annualNet);
  });

  it("delta is 0 when owned cards already match the best combo", () => {
    const out = optimizePortfolio({
      spends: { groceries: 10000 },
      ownedCardIds: ["grocer"],
      comboSize: 1,
      feeFilter: "any",
      cards: [grocer, diner, meh],
    });
    expect(out.delta).toBe(0);
  });

  it("owned cards that fail the fee filter still count in currentPortfolio", () => {
    // grocerPaid has an annual fee; feeFilter=free would exclude it from the search pool,
    // but the user still holds it → currentPortfolio must include it.
    const grocerPaid = card({
      id: "grocer-paid",
      name: "Grocer Paid",
      issuer: "T",
      type: "cashback",
      defaultRate: 1,
      categoryRates: { groceries: 5 },
      annualFee: 500,
    });
    const out = optimizePortfolio({
      spends: { groceries: 10000 },
      ownedCardIds: ["grocer-paid"],
      comboSize: 1,
      feeFilter: "free",
      cards: [grocerPaid, meh],
    });
    expect(out.currentPortfolio).not.toBeNull();
    expect(out.currentPortfolio!.cardIds).toEqual(["grocer-paid"]);
    // Best combo must respect feeFilter=free (grocer-paid excluded).
    expect(out.bestCombo.cardIds).not.toContain("grocer-paid");
  });

  it("currentPortfolio.annualNet subtracts owned-card annual fees (identical fee treatment to bestCombo)", () => {
    const grocerPaid = card({
      id: "grocer-paid",
      name: "Grocer Paid",
      issuer: "T",
      type: "cashback",
      defaultRate: 1,
      categoryRates: { groceries: 5 },
      annualFee: 500,
    });
    const out = optimizePortfolio({
      spends: { groceries: 10000 },
      ownedCardIds: ["grocer-paid"],
      comboSize: 1,
      feeFilter: "any",
      cards: [grocerPaid],
    });
    expect(out.currentPortfolio!.annualFees).toBe(500);
    expect(out.currentPortfolio!.annualNet).toBe(
      out.currentPortfolio!.annualGross - 500,
    );
  });

  it("no owned cards ⇒ currentPortfolio is null; delta reflects bestCombo net (no baseline to subtract)", () => {
    const out = optimizePortfolio({
      spends: { groceries: 10000 },
      ownedCardIds: [],
      comboSize: 1,
      feeFilter: "any",
      cards: [grocer, meh],
    });
    expect(out.currentPortfolio).toBeNull();
    // With no baseline, delta = max(0, bestNet - 0) = bestNet.
    // The UI gates the "leaving on the table" banner on currentPortfolio !== null.
    expect(out.delta).toBe(out.bestCombo.annualNet);
  });
});
