"use client";

import { useEffect, useRef } from "react";
import type { RunRequest, RunResponse } from "../workers/python.worker";

/**
 * Owns the Python tracer's Web Worker for the lifetime of the component that calls this hook,
 * and turns its id-correlated postMessage protocol into a plain async call.
 */
export function useTraceWorker() {
  const workerRef = useRef<Worker | null>(null);
  const pendingRef = useRef<Map<number, (res: RunResponse) => void>>(new Map());
  const nextIdRef = useRef(0);

  useEffect(() => {
    const worker = new Worker(new URL("../workers/python.worker.ts", import.meta.url));
    worker.onmessage = (event: MessageEvent<RunResponse>) => {
      const resolve = pendingRef.current.get(event.data.id);
      if (resolve) {
        pendingRef.current.delete(event.data.id);
        resolve(event.data);
      }
    };
    workerRef.current = worker;
    return () => {
      worker.terminate();
      workerRef.current = null;
    };
  }, []);

  function run(source: string, input: string): Promise<RunResponse> {
    return new Promise((resolve) => {
      const id = nextIdRef.current++;
      pendingRef.current.set(id, resolve);
      const request: RunRequest = { id, source, input };
      workerRef.current?.postMessage(request);
    });
  }

  return { run };
}
