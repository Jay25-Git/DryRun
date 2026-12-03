import type { ContainerValue, Step, Trace, Value } from "../../lib/trace";
import { isContainer } from "../../lib/trace";

interface Props {
  trace: Trace;
  stepIndex: number;
}

const POINTER_NAMES = ["i", "j", "l", "r", "lo", "hi", "mid", "left", "right", "p", "q"];

const TILE = 56;
const GAP = 10;
const TOP_PAD = 70;

function localsForStep(step: Step | undefined): Record<string, Value> {
  if (!step) return {};
  if (step.event === "line") return step.locals;
  if (step.event === "call") return step.args ?? {};
  return {};
}

/**
 * The "Array + pointers" view: an `array` tile row plus labelled arrows under whichever
 * in-bounds integer locals look like indices (i, j, l, r, lo, hi, mid…). Tiles flash (via the
 * CSS animation below) whenever a value changes from the previous step.
 */
export function ArrayPointersView({ trace, stepIndex }: Props) {
  const locals = localsForStep(trace.steps[stepIndex]);
  const prevLocals = localsForStep(trace.steps[stepIndex - 1]);

  let arrayName: string | null = null;
  let array: unknown[] = [];
  let prevArray: unknown[] | null = null;
  for (const [name, value] of Object.entries(locals)) {
    if (isContainer(value) && (value as ContainerValue).type === "array") {
      arrayName = name;
      array = (value as ContainerValue).value as unknown[];
      const prevValue = prevLocals[name];
      if (prevValue && isContainer(prevValue) && (prevValue as ContainerValue).type === "array") {
        prevArray = (prevValue as ContainerValue).value as unknown[];
      }
      break;
    }
  }

  if (!arrayName) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-neutral-400">
        Run the program to see the array fill in here.
      </div>
    );
  }

  const pointers: { name: string; index: number }[] = [];
  for (const [name, value] of Object.entries(locals)) {
    if (POINTER_NAMES.includes(name) && typeof value === "number" && value >= 0 && value < array.length) {
      pointers.push({ name, index: value });
    }
  }
  const byIndex = new Map<number, string[]>();
  for (const p of pointers) {
    byIndex.set(p.index, [...(byIndex.get(p.index) ?? []), p.name]);
  }

  const width = Math.max(1, array.length) * (TILE + GAP) - GAP + 40;
  const height = TOP_PAD + TILE + 70;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-full w-full" role="img" aria-label={`Array ${arrayName}`}>
      {array.map((raw, idx) => {
        const x = 20 + idx * (TILE + GAP);
        const y = TOP_PAD;
        const changed = prevArray ? prevArray[idx] !== raw : false;
        return (
          <g key={idx}>
            <rect
              x={x}
              y={y}
              width={TILE}
              height={TILE}
              rx={8}
              className={`fill-neutral-800 stroke-neutral-600 ${changed ? "animate-pulse" : ""}`}
              strokeWidth={1.5}
            />
            <text x={x + TILE / 2} y={y + TILE / 2 + 6} textAnchor="middle" className="fill-neutral-50 text-lg font-mono">
              {String(raw)}
            </text>
            <text x={x + TILE / 2} y={y + TILE + 20} textAnchor="middle" className="fill-neutral-500 text-xs font-mono">
              {idx}
            </text>
          </g>
        );
      })}
      {Array.from(byIndex.entries()).map(([index, names]) => {
        const x = 20 + index * (TILE + GAP) + TILE / 2;
        const y = TOP_PAD - 14;
        return (
          <g key={index}>
            <polygon points={`${x - 6},${y - 12} ${x + 6},${y - 12} ${x},${y}`} className="fill-amber-400" />
            <text x={x} y={y - 18} textAnchor="middle" className="fill-amber-300 text-xs font-mono">
              {names.join(",")}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
