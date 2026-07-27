import { describe, it, expect } from "vitest";
import type { CreditCard } from "@/data/cards";
import { calculateReward } from "./rewardEngine";
import { allCards } from "@/data/cards";

const verified: CreditCard = {
  id: "test-verified",
  name: "Test Verified",
  issuer: "Test",
  type: "cashback",
  annualFee: 0,
  categoryRates: {},
  defaultRate: 1,
  wholesaleVerified: true,
};

const unverified: CreditCard = {
  id: "test-unverified",
  name: "Test Unverified",
  issuer: "Test",
  type: "cashback",
  annualFee: 0,
  categoryRates: {},
  defaultRate: 1,
};

describe("wholesaleVerified flag", () => {
  it("verified card evaluates wholesale at its default rate (fallback path)", () => {
    const r = calculateReward(verified, 10000, "wholesale");
    expect(r.rewardValue).toBeGreaterThan(0);
    // 1% of 10,000 = 100
    expect(r.rewardValue).toBe(100);
    expect(r.excluded).toBe(false);
  });

  it("unverified card also uses the fallback path in the engine (UI adds the warning)", () => {
    const r = calculateReward(unverified, 10000, "wholesale");
    expect(r.rewardValue).toBe(100);
    expect(r.excluded).toBe(false);
  });

  it("known verified cards are present in the catalog with the flag set", () => {
    const ids = ["hdfc-infinia", "axis-atlas", "sbi-cashback", "icici-amazon-pay", "amex-platinum-charge"];
    for (const id of ids) {
      const card = allCards.find((c) => c.id === id);
      expect(card, `${id} exists`).toBeTruthy();
      expect(card!.wholesaleVerified, `${id} wholesaleVerified`).toBe(true);
    }
  });

  it("Amex Platinum Charge has explicit wholesale category rate at 1 MR per ₹100", () => {
    const amex = allCards.find((c) => c.id === "amex-platinum-charge")!;
    expect(amex.categoryRates.wholesale).toBe(100);
  });

  it("Amex MRCC and Platinum Travel do NOT carry the wholesaleVerified flag", () => {
    const mrcc = allCards.find((c) => c.id === "amex-mrcc");
    const plt = allCards.find((c) => c.id === "amex-platinum-travel");
    expect(mrcc?.wholesaleVerified).toBeFalsy();
    expect(plt?.wholesaleVerified).toBeFalsy();
  });
});
