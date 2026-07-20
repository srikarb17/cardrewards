/// <reference lib="webworker" />
// Runs optimizePortfolio off the main thread. Pure data in, pure data out.
//
// Coalescing: incoming requests are NOT computed synchronously. The newest
// payload overwrites any pending payload, and a single microtask/macrotask is
// scheduled to compute whatever is latest at that moment. A burst of N rapid
// messages therefore triggers 1 (occasionally 2) actual compute passes instead
// of N. Only the last runId is echoed back, so the hook's staleness check
// naturally accepts it and drops nothing important on the floor.
import { optimizePortfolio, type OptimizerInput, type OptimizerOutput } from "@/lib/portfolioOptimizer";

export interface OptimizerRequest {
  runId: number;
  input: OptimizerInput;
}

export interface OptimizerResponse {
  runId: number;
  result: OptimizerOutput;
}

const ctx = self as unknown as DedicatedWorkerGlobalScope;

let latest: OptimizerRequest | null = null;
let scheduled = false;

function flush() {
  scheduled = false;
  const req = latest;
  latest = null;
  if (!req) return;
  const result = optimizePortfolio(req.input);
  // If newer input arrived while we were computing, schedule another pass.
  if (latest !== null && !scheduled) {
    scheduled = true;
    setTimeout(flush, 0);
  }
  const msg: OptimizerResponse = { runId: req.runId, result };
  ctx.postMessage(msg);
}

ctx.onmessage = (e: MessageEvent<OptimizerRequest>) => {
  latest = e.data;
  if (!scheduled) {
    scheduled = true;
    setTimeout(flush, 0);
  }
};
