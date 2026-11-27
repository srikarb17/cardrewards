import { describe, it, expect } from "vitest";
import { allCards as cards } from "@/data/cards";
import { cardMatchesSearch } from "./cardSearch";

describe("card search former names", () => {
  it("finds Axis Bank Cashback when searching Citi Cashback", () => {
    const hits = cards.filter((c) => cardMatchesSearch(c, "citi cashback")).map((c) => c.id);
    expect(hits).toContain("axis-cashback");
  });
});
