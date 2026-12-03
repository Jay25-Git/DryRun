import type { Trace, Value } from "./trace";
import { isContainer } from "./trace";

/** One id per row of the build plan's Views table. Only "array-pointers" ships in Week 1. */
export type ViewId = "array-pointers" | "sliding-window" | "recursion-tree" | "dp-grid" | "graph-tree";

export const IMPLEMENTED_VIEWS: ViewId[] = ["array-pointers"];

const POINTER_NAMES = new Set(["i", "j", "l", "r", "lo", "hi", "mid", "left", "right", "p", "q"]);

/**
 * Picks a view automatically from the trace, the way the build plan describes: "The detector
 * picks one automatically from the trace; the user can switch." Week 1 only ships one view, so
 * this always returns it, but the scoring below is the real rule future views plug into —
 * each one adds its own score function and the highest score wins.
 */
export function detectView(trace: Trace): ViewId {
  const scores: Partial<Record<ViewId, number>> = {
    "array-pointers": scoreArrayPointers(trace),
  };
  let best: ViewId = "array-pointers";
  let bestScore = -Infinity;
  for (const [view, score] of Object.entries(scores) as [ViewId, number][]) {
    if (IMPLEMENTED_VIEWS.includes(view) && score > bestScore) {
      best = view;
      bestScore = score;
    }
  }
  return best;
}

function scoreArrayPointers(trace: Trace): number {
  let score = 0;
  for (const step of trace.steps) {
    if (step.event !== "line") continue;
    let hasArray = false;
    let pointerCount = 0;
    for (const [name, value] of Object.entries(step.locals)) {
      if (isContainer(value as Value) && (value as { type: string }).type === "array") hasArray = true;
      if (POINTER_NAMES.has(name) && typeof value === "number") pointerCount += 1;
    }
    if (hasArray) score += 1;
    if (hasArray && pointerCount > 0) score += pointerCount;
  }
  return score;
}
