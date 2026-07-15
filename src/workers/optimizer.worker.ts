/// <reference lib="webworker" />
// Runs optimizePortfolio off the main thread. Pure data in, pure data out.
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

ctx.onmessage = (e: MessageEvent<OptimizerRequest>) => {
  const { runId, input } = e.data;
  const result = optimizePortfolio(input);
  const msg: OptimizerResponse = { runId, result };
  ctx.postMessage(msg);
};
