/// <reference lib="webworker" />
/**
 * The Python tracer's Web Worker. Loads Pyodide from the CDN (no server cost, keeps the main
 * thread responsive), writes python_tracer.py into its virtual filesystem, and runs it against
 * whatever source + stdin the editor sends. Mirrors python_tracer.py's run_trace() return value,
 * which already matches /trace.schema.json.
 */
import type { Trace } from "../lib/trace";

declare function importScripts(...urls: string[]): void;
declare const loadPyodide: (opts?: { indexURL?: string }) => Promise<PyodideInterface>;

interface PyodideInterface {
  runPythonAsync: (code: string) => Promise<unknown>;
  globals: { set: (name: string, value: unknown) => void };
  FS: { writeFile: (path: string, data: string) => void };
}

const PYODIDE_VERSION = "0.26.1";
const PYODIDE_CDN = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;

let pyodideReady: Promise<PyodideInterface> | null = null;

async function getPyodide(): Promise<PyodideInterface> {
  if (!pyodideReady) {
    pyodideReady = (async () => {
      importScripts(`${PYODIDE_CDN}pyodide.js`);
      const pyodide = await loadPyodide({ indexURL: PYODIDE_CDN });
      const tracerSource = await (await fetch("/python_tracer.py")).text();
      pyodide.FS.writeFile("/python_tracer.py", tracerSource);
      await pyodide.runPythonAsync("import sys\nif '/' not in sys.path: sys.path.insert(0, '/')");
      return pyodide;
    })();
  }
  return pyodideReady;
}

export interface RunRequest {
  id: number;
  source: string;
  input: string;
}

export interface RunResponse {
  id: number;
  trace?: Trace;
  error?: string;
}

self.onmessage = async (event: MessageEvent<RunRequest>) => {
  const { id, source, input } = event.data;
  try {
    const pyodide = await getPyodide();
    pyodide.globals.set("__dryrun_source", source);
    pyodide.globals.set("__dryrun_input", input);
    const traceJson = (await pyodide.runPythonAsync(
      [
        "import json, importlib",
        "import python_tracer",
        "importlib.reload(python_tracer)  # pick up re-runs cleanly within one worker lifetime",
        "json.dumps(python_tracer.run_trace(__dryrun_source, __dryrun_input))",
      ].join("\n")
    )) as string;
    const trace = JSON.parse(traceJson) as Trace;
    const response: RunResponse = { id, trace };
    (self as unknown as Worker).postMessage(response);
  } catch (err) {
    const response: RunResponse = { id, error: err instanceof Error ? err.message : String(err) };
    (self as unknown as Worker).postMessage(response);
  }
};

export {};
