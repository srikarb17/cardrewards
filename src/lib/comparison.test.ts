import { describe, it, expect } from "vitest";
import { allCards } from "@/data/cards";
import {
  parseComparePair,
  canonicalComparePath,
  buildComparisonRows,
  summarizeComparison,
} from "./comparison";

const [c1, c2] = [allCards[0], allCards[1]];

describe("parseComparePair", () => {
  it("parses a valid pair", () => {
    const p = parseComparePair(`${c1.id}-vs-${c2.id}`);
    expect(p).toEqual({ a: c1.id, b: c2.id });
  });
  it("rejects identical ids and unknown ids", () => {
    expect(parseComparePair(`${c1.id}-vs-${c1.id}`)).toBeNull();
    expect(parseComparePair("nope-vs-nada")).toBeNull();
    expect(parseComparePair(undefined)).toBeNull();
    expect(parseComparePair("just-one")).toBeNull();
  });
});

describe("canonicalComparePath", () => {
  it("sorts ids alphabetically regardless of input order", () => {
    const p1 = canonicalComparePath("zeta-card", "alpha-card");
    const p2 = canonicalComparePath("alpha-card", "zeta-card");
    expect(p1).toBe(p2);
    expect(p1).toBe("/compare/alpha-card-vs-zeta-card");
  });
});

describe("buildComparisonRows + summarizeComparison", () => {
  it("returns one row per category plus a default row", () => {
    const rows = buildComparisonRows(c1, c2);
    expect(rows[rows.length - 1].isDefault).toBe(true);
    expect(rows.length).toBeGreaterThan(5);
  });

  it("marks excluded categories and never lets them win", () => {
    const excludedCat =
      c1.excludedCategories?.[0] ?? c2.excludedCategories?.[0];
    if (!excludedCat) return;
    const rows = buildComparisonRows(c1, c2);
    const row = rows.find((r) => r.key === excludedCat);
    if (!row) return;
    if ((c1.excludedCategories ?? []).includes(excludedCat)) {
      expect(row.a.excluded).toBe(true);
      expect(row.a.pct).toBe(0);
      expect(row.winner === "a").toBe(false);
    }
  });

  it("summary counts match row winners", () => {
    const rows = buildComparisonRows(c1, c2);
    const s = summarizeComparison(rows);
    expect(s.aWins + s.bWins + s.ties).toBe(rows.length);
  });

  it("both-zero on same category yields a tie", () => {
    const rows = buildComparisonRows(c1, c1);
    expect(rows.every((r) => r.winner === "tie")).toBe(true);
  });
});
