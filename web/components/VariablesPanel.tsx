import type { Step, Trace, Value } from "../lib/trace";
import { formatValue } from "../lib/trace";

interface Props {
  trace: Trace | null;
  stepIndex: number;
}

function describeStep(step: Step | undefined): { title: string; locals: Record<string, Value> } {
  if (!step) return { title: "—", locals: {} };
  switch (step.event) {
    case "line":
      return { title: `line ${step.line}`, locals: step.locals };
    case "call":
      return { title: `call ${step.func}() · line ${step.line}`, locals: step.args ?? {} };
    case "return":
      return { title: `return ${step.func}() · line ${step.line}`, locals: step.value !== undefined ? { "→": step.value } : {} };
    case "stdout":
      return { title: "stdout", locals: { printed: step.text } };
    case "error":
      return { title: `error · line ${step.line}`, locals: { message: step.message } };
  }
}

/** The variables panel: whatever the current step's locals/args/return value are, as a flat list. */
export function VariablesPanel({ trace, stepIndex }: Props) {
  const step = trace?.steps[stepIndex];
  const { title, locals } = describeStep(step);
  const entries = Object.entries(locals);

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-lg border border-neutral-800 bg-neutral-900">
      <div className="border-b border-neutral-800 px-3 py-2 text-xs font-mono text-neutral-400">{title}</div>
      <div className="flex-1 overflow-y-auto">
        {entries.length === 0 ? (
          <div className="px-3 py-4 text-sm text-neutral-500">No variables at this step.</div>
        ) : (
          <table className="w-full text-sm">
            <tbody>
              {entries.map(([name, value]) => (
                <tr key={name} className="border-b border-neutral-800/60 last:border-0">
                  <td className="whitespace-nowrap px-3 py-1.5 font-mono text-neutral-300">{name}</td>
                  <td className="w-full px-3 py-1.5 font-mono text-neutral-100">
                    {typeof value === "string" ? JSON.stringify(value) : formatValue(value)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
