"use client";

interface Props {
  stepIndex: number;
  maxIndex: number;
  playing: boolean;
  onStepChange: (index: number) => void;
  onTogglePlay: () => void;
}

/** The timeline slider: scrub through steps, step one at a time, or press play to auto-advance. */
export function Timeline({ stepIndex, maxIndex, playing, onStepChange, onTogglePlay }: Props) {
  const atStart = stepIndex <= 0;
  const atEnd = stepIndex >= maxIndex;

  return (
    <div className="flex items-center gap-3 rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2">
      <button
        type="button"
        onClick={() => onStepChange(Math.max(0, stepIndex - 1))}
        disabled={atStart}
        className="rounded px-2 py-1 text-sm text-neutral-300 hover:bg-neutral-800 disabled:opacity-30"
        aria-label="Step back"
      >
        ◀
      </button>
      <button
        type="button"
        onClick={onTogglePlay}
        disabled={maxIndex === 0}
        className="rounded bg-neutral-800 px-3 py-1 text-sm text-neutral-100 hover:bg-neutral-700 disabled:opacity-30"
      >
        {playing ? "Pause" : "Play"}
      </button>
      <button
        type="button"
        onClick={() => onStepChange(Math.min(maxIndex, stepIndex + 1))}
        disabled={atEnd}
        className="rounded px-2 py-1 text-sm text-neutral-300 hover:bg-neutral-800 disabled:opacity-30"
        aria-label="Step forward"
      >
        ▶
      </button>
      <input
        type="range"
        min={0}
        max={Math.max(0, maxIndex)}
        value={Math.min(stepIndex, maxIndex)}
        onChange={(e) => onStepChange(Number(e.target.value))}
        className="flex-1 accent-amber-400"
      />
      <span className="w-20 shrink-0 text-right font-mono text-xs text-neutral-400">
        {maxIndex === 0 ? "0 / 0" : `${stepIndex + 1} / ${maxIndex + 1}`}
      </span>
    </div>
  );
}
