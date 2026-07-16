import { describe, it, expect } from "vitest";
import { findComparePairSlug } from "./findComparePairSlug";
import { popularComparisons } from "@/data/comparisons";

describe("findComparePairSlug", () => {
  it("returns slug for an existing curated pair (canonical order input)", () => {
    const [a, b] = popularComparisons[0];
    expect(findComparePairSlug(a, b)).toBe(`${a}-vs-${b}`);
  });

  it("returns same slug regardless of argument order", () => {
    const [a, b] = popularComparisons[0];
    expect(findComparePairSlug(b, a)).toBe(findComparePairSlug(a, b));
  });

  it("returns null for a pair not in the curated list", () => {
    expect(findComparePairSlug("nonexistent-card-x", "nonexistent-card-y")).toBeNull();
  });

  it("returns null when the two ids are identical", () => {
    const [a] = popularComparisons[0];
    expect(findComparePairSlug(a, a)).toBeNull();
  });

  it("returns null when either id is empty", () => {
    expect(findComparePairSlug("", "hdfc-infinia")).toBeNull();
    expect(findComparePairSlug("hdfc-infinia", "")).toBeNull();
  });
});
