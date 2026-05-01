import { describe, it, expect } from "vitest";
import {
  bucketFor,
  filterCards,
  topCategoriesFor,
  uniqueIssuers,
  formatAnnualFee,
  formatRate,
  DEFAULT_FILTERS,
} from "./cardDiscovery";
import type { CreditCard } from "@/data/cards";

const sample: CreditCard[] = [
  {
    id: "a", name: "Free Cashback", issuer: "Bank A", type: "cashback",
    annualFee: 0, defaultRate: 1, categoryRates: { online: 5, groceries: 3 } as Record<string, number>,
  },
  {
    id: "b", name: "Premium Travel", issuer: "Bank B", type: "travel",
    annualFee: 12500, defaultRate: 50, categoryRates: { travel: 25, dining: 50 } as Record<string, number>,
  },
  {
    id: "c", name: "Mid Rewards", issuer: "Bank A", type: "rewards",
    annualFee: 1500, defaultRate: 100, categoryRates: { online: 50 } as Record<string, number>,
    discontinued: true,
  },
];

describe("cardDiscovery", () => {
  it("buckets fees correctly", () => {
    expect(bucketFor(0)).toBe("free");
    expect(bucketFor(499)).toBe("low");
    expect(bucketFor(2500)).toBe("mid");
    expect(bucketFor(12500)).toBe("premium");
  });

  it("filters by issuer + reward style", () => {
    const out = filterCards(sample, { ...DEFAULT_FILTERS, issuer: "Bank A", reward: "cashback" });
    expect(out.map((c) => c.id)).toEqual(["a"]);
  });

  it("hides discontinued by default", () => {
    const out = filterCards(sample, DEFAULT_FILTERS);
    expect(out.find((c) => c.id === "c")).toBeUndefined();
  });

  it("filters by fee bucket", () => {
    const out = filterCards(sample, { ...DEFAULT_FILTERS, fee: "premium", hideDiscontinued: false });
    expect(out.map((c) => c.id)).toEqual(["b"]);
  });

  it("searches by name", () => {
    const out = filterCards(sample, { ...DEFAULT_FILTERS, search: "travel" });
    expect(out.map((c) => c.id)).toEqual(["b"]);
  });

  it("ranks top categories by reward style", () => {
    const cashTop = topCategoriesFor(sample[0]);
    expect(cashTop[0].category).toBe("online"); // higher % first
    const travelTop = topCategoriesFor(sample[1]);
    expect(travelTop[0].category).toBe("travel"); // lower spend-per-point first
  });

  it("formats fees and rates", () => {
    expect(formatAnnualFee(0)).toBe("Free / LTF");
    expect(formatAnnualFee(2500)).toContain("2,500");
    expect(formatRate(sample[0], 5)).toBe("5% back");
    expect(formatRate(sample[1], 25)).toContain("pts");
  });

  it("returns sorted unique issuers", () => {
    expect(uniqueIssuers(sample)).toEqual(["Bank A", "Bank B"]);
  });
});
