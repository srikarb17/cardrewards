import { useCallback, useEffect, useRef, useState } from "react";
import {
  optimizePortfolio,
  type OptimizerInput,
  type OptimizerOutput,
} from "@/lib/portfolioOptimizer";

interface WorkerRequest {
  runId: number;
  input: OptimizerInput;
}
interface WorkerResponse {
  runId: number;
  result: OptimizerOutput;
}

/**
 * Runs the portfolio optimizer in a Web Worker so heavy combo search never
 * blocks the main thread. Stale runs are ignored via a monotonic runId.
 *
 * Fallback: if Worker isn't available (SSR, prerender, very old browsers),
 * runs synchronously via setTimeout(0) so the API stays uniform.
 */
export function useOptimizerWorker() {
  const workerRef = useRef<Worker | null>(null);
  const runIdRef = useRef(0);
  const [result, setResult] = useState<OptimizerOutput | null>(null);
  const [isComputing, setIsComputing] = useState(false);

  useEffect(() => {
    if (typeof Worker === "undefined") return;
    try {
      const w = new Worker(new URL("../workers/optimizer.worker.ts", import.meta.url), {
        type: "module",
      });
      w.onmessage = (e: MessageEvent<WorkerResponse>) => {
        const { runId, result: out } = e.data;
        // Ignore stale replies.
        if (runId !== runIdRef.current) return;
        setResult(out);
        setIsComputing(false);
      };
      w.onerror = () => {
        // Give up on the worker; runOptimize will fall back synchronously.
        workerRef.current = null;
      };
      workerRef.current = w;
    } catch {
      workerRef.current = null;
    }
    return () => {
      workerRef.current?.terminate();
      workerRef.current = null;
    };
  }, []);

  const runOptimize = useCallback((input: OptimizerInput | null) => {
    // Null input clears the result (e.g. zero total spend).
    if (input === null) {
      runIdRef.current += 1; // invalidate any in-flight run
      setResult(null);
      setIsComputing(false);
      return;
    }
    const nextId = runIdRef.current + 1;
    runIdRef.current = nextId;
    setIsComputing(true);

    if (workerRef.current) {
      const msg: WorkerRequest = { runId: nextId, input };
      workerRef.current.postMessage(msg);
      return;
    }

    // Fallback: yield once then compute synchronously.
    setTimeout(() => {
      if (nextId !== runIdRef.current) return; // superseded
      const out = optimizePortfolio(input);
      if (nextId !== runIdRef.current) return;
      setResult(out);
      setIsComputing(false);
    }, 0);
  }, []);

  return { result, isComputing, runOptimize };
}

// Pure helper — exported for unit testing the staleness rule.
export function isFreshRun(replyRunId: number, latestRunId: number): boolean {
  return replyRunId === latestRunId;
}
