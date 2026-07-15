import { describe, it, expect } from "vitest";
import { isFreshRun } from "./useOptimizerWorker";

describe("useOptimizerWorker.isFreshRun", () => {
  it("accepts replies whose runId matches the latest", () => {
    expect(isFreshRun(5, 5)).toBe(true);
  });
  it("rejects stale replies", () => {
    expect(isFreshRun(4, 5)).toBe(false);
    expect(isFreshRun(0, 1)).toBe(false);
  });
});
