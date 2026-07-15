import { describe, it, expect } from "vitest";
import type { CreditCard } from "@/data/cards";
import {
  effectivePctFor,
  travelPctFor,
  buildEffectiveRateTable,
} from "./cardEffectiveRates";

const cashback: CreditCard = {
  id: "t-cb",
  name: "T Cashback",
  issuer: "T",
  type: "cashback",
  annualFee: 0,
  categoryRates: { online: 5, groceries: 2 },
  defaultRate: 1,
};

const rewards: CreditCard = {
  id: "t-rw",
  name: "T Rewards",
  issuer: "T",
  type: "rewards",
  annualFee: 0,
  categoryRates: { dining: 30 },
  defaultRate: 150,
  pointConversion: 0.5,
};

const travel: CreditCard = {
  id: "t-tv",
  name: "T Travel",
  issuer: "T",
  type: "travel",
  annualFee: 0,
  categoryRates: { travel: 50 },
  defaultRate: 200,
  pointConversion: 0.25,
  travelConversion: 1.0,
};

describe("effectivePctFor", () => {
  it("returns raw percent for cashback cards", () => {
    expect(effectivePctFor(cashback, 5)).toBe(5);
    expect(effectivePctFor(cashback, 1)).toBe(1);
  });

  it("converts ₹-per-point to % using pointConversion for rewards cards", () => {
    // 0.5 / 30 * 100 = 1.6667%
    expect(effectivePctFor(rewards, 30)).toBeCloseTo(1.6667, 3);
    // default 150 → 0.5/150 = 0.333%
    expect(effectivePctFor(rewards, 150)).toBeCloseTo(0.3333, 3);
  });

  it("uses travelConversion for travel value on travel cards", () => {
    // travel: 1.0/50 * 100 = 2%
    expect(travelPctFor(travel, 50)).toBeCloseTo(2, 3);
    // cash floor: 0.25/50 * 100 = 0.5%
    expect(effectivePctFor(travel, 50)).toBeCloseTo(0.5, 3);
  });

  it("guards zero / invalid rates", () => {
    expect(effectivePctFor(rewards, 0)).toBe(0);
    expect(effectivePctFor(rewards, -5)).toBe(0);
  });
});

describe("buildEffectiveRateTable", () => {
  it("sorts by effective % desc and appends a default row", () => {
    const rows = buildEffectiveRateTable(cashback);
    expect(rows[0].key).toBe("online");
    expect(rows[rows.length - 1].isDefault).toBe(true);
    expect(rows[rows.length - 1].effectivePct).toBe(1);
  });

  it("omits excluded categories", () => {
    const c: CreditCard = { ...cashback, excludedCategories: ["online"] };
    const rows = buildEffectiveRateTable(c);
    expect(rows.find((r) => r.key === "online")).toBeUndefined();
  });
});
