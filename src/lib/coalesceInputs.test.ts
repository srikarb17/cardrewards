import { describe, it, expect } from "vitest";
import { pickLatestInput } from "./coalesceInputs";

describe("pickLatestInput", () => {
  it("returns null for an empty queue", () => {
    expect(pickLatestInput([])).toBeNull();
  });

  it("returns the only element when a single input is queued", () => {
    expect(pickLatestInput([{ runId: 1 }])).toEqual({ runId: 1 });
  });

  it("returns only the latest when many rapid inputs are queued", () => {
    const queue = [
      { runId: 1, spend: 100 },
      { runId: 2, spend: 200 },
      { runId: 3, spend: 300 },
      { runId: 4, spend: 400 },
    ];
    expect(pickLatestInput(queue)).toEqual({ runId: 4, spend: 400 });
  });

  it("collapses a 10-message burst to exactly one compute target", () => {
    const burst = Array.from({ length: 10 }, (_, i) => ({ runId: i + 1 }));
    const picked = pickLatestInput(burst);
    expect(picked).toEqual({ runId: 10 });
  });
});
