"use client";

import { useEffect, useState } from "react";
import { Editor } from "../components/Editor";
import { Timeline } from "../components/Timeline";
import { VariablesPanel } from "../components/VariablesPanel";
import { ArrayPointersView } from "../components/views/ArrayPointersView";
import { detectView } from "../lib/detect";
import { DEFAULT_DEMO, DEMOS } from "../lib/demos";
import type { Trace } from "../lib/trace";
import { lineAtStep } from "../lib/trace";
import { useTraceWorker } from "../lib/useTraceWorker";

const STEP_DELAY_MS = 180;

export default function Page() {
  const [demoId, setDemoId] = useState(DEFAULT_DEMO.id);
  const demo = DEMOS.find((d) => d.id === demoId) ?? DEFAULT_DEMO;
  const [source, setSource] = useState(demo.source);
  const [input, setInput] = useState(demo.input);
  const [trace, setTrace] = useState<Trace | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { run } = useTraceWorker();

  function loadDemo(id: string) {
    const next = DEMOS.find((d) => d.id === id) ?? DEFAULT_DEMO;
    setDemoId(id);
    setSource(next.source);
    setInput(next.input);
    setTrace(null);
    setStepIndex(0);
    setPlaying(false);
    setError(null);
  }

  async function handleRun() {
    setRunning(true);
    setError(null);
    setPlaying(false);
    const res = await run(source, input);
    setRunning(false);
    if (res.error) {
      setError(res.error);
      setTrace(null);
      return;
    }
    if (res.trace) {
      setTrace(res.trace);
      setStepIndex(0);
      if (res.trace.result.status === "error") {
        setError(res.trace.result.error ?? "The program crashed.");
      }
    }
  }

  const maxIndex = trace ? Math.max(0, trace.steps.length - 1) : 0;

  // Play just steps the timeline forward on an interval; the timeline itself stays a dumb slider.
  useEffect(() => {
    if (!playing || !trace) return;
    if (stepIndex >= maxIndex) {
      setPlaying(false);
      return;
    }
    const timer = setTimeout(() => setStepIndex((i) => Math.min(maxIndex, i + 1)), STEP_DELAY_MS);
    return () => clearTimeout(timer);
  }, [playing, stepIndex, maxIndex, trace]);

  const currentLine = trace ? lineAtStep(trace, stepIndex) : null;
  const view = trace ? detectView(trace) : null;

  return (
    <main className="flex h-screen flex-col bg-neutral-950 text-neutral-100">
      <header className="flex items-center justify-between border-b border-neutral-800 px-4 py-3">
        <h1 className="text-lg font-semibold tracking-tight">Dry Run</h1>
        <div className="flex items-center gap-2">
          <select
            value={demoId}
            onChange={(e) => loadDemo(e.target.value)}
            className="rounded border border-neutral-700 bg-neutral-900 px-2 py-1.5 text-sm"
          >
            {DEMOS.map((d) => (
              <option key={d.id} value={d.id}>
                {d.title}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleRun}
            disabled={running}
            className="rounded bg-amber-400 px-4 py-1.5 text-sm font-medium text-neutral-900 hover:bg-amber-300 disabled:opacity-50"
          >
            {running ? "Running…" : "Run"}
          </button>
        </div>
      </header>

      <div className="grid flex-1 grid-cols-2 gap-px overflow-hidden bg-neutral-800">
        <div className="flex flex-col bg-neutral-950">
          <div className="flex-1 overflow-hidden">
            <Editor value={source} onChange={setSource} language={demo.language} currentLine={currentLine} />
          </div>
          <div className="border-t border-neutral-800 p-2">
            <label className="mb-1 block text-xs text-neutral-500">stdin</label>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              rows={2}
              className="w-full resize-none rounded border border-neutral-700 bg-neutral-900 p-2 font-mono text-sm text-neutral-100"
            />
          </div>
        </div>

        <div className="flex flex-col gap-2 overflow-hidden bg-neutral-950 p-3">
          {error && (
            <div className="rounded border border-red-900 bg-red-950/50 px-3 py-2 text-sm text-red-300">{error}</div>
          )}
          <div className="h-64 shrink-0 rounded-lg border border-neutral-800 bg-neutral-900">
            {trace && view === "array-pointers" ? (
              <ArrayPointersView trace={trace} stepIndex={stepIndex} />
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-neutral-500">
                {trace ? "No view for this trace yet." : "Press Run to trace the program."}
              </div>
            )}
          </div>
          <div className="flex-1 overflow-hidden">
            <VariablesPanel trace={trace} stepIndex={stepIndex} />
          </div>
          <Timeline
            stepIndex={stepIndex}
            maxIndex={maxIndex}
            playing={playing}
            onStepChange={setStepIndex}
            onTogglePlay={() => setPlaying((p) => !p)}
          />
        </div>
      </div>
    </main>
  );
}
