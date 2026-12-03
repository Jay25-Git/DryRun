/**
 * Dev-only helper: runs each Python demo through python_tracer.py with plain CPython (not
 * Pyodide — that only runs in a browser) and saves the resulting trace as a test fixture.
 * Run with: npx tsx scripts/gen-fixtures.ts
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { DEMOS } from "../lib/demos";

const FIXTURES_DIR = path.join(__dirname, "..", "tests", "fixtures");
mkdirSync(FIXTURES_DIR, { recursive: true });

for (const demo of DEMOS) {
  if (demo.language !== "python") continue;
  const dir = mkdtempSync(path.join(tmpdir(), "dryrun-"));
  const sourcePath = path.join(dir, "source.py");
  const inputPath = path.join(dir, "input.txt");
  writeFileSync(sourcePath, demo.source);
  writeFileSync(inputPath, demo.input);

  const cli = `
import sys, json
sys.path.insert(0, ${JSON.stringify(path.join(__dirname, "..", "workers"))})
from python_tracer import run_trace
source = open(${JSON.stringify(sourcePath)}).read()
stdin_data = open(${JSON.stringify(inputPath)}).read()
print(json.dumps(run_trace(source, stdin_data)))
`;
  const out = execFileSync("python3", ["-c", cli], { encoding: "utf8" });
  const fixturePath = path.join(FIXTURES_DIR, `${demo.id}.trace.json`);
  writeFileSync(fixturePath, JSON.stringify(JSON.parse(out), null, 2) + "\n");
  rmSync(dir, { recursive: true, force: true });
  console.log(`wrote ${fixturePath}`);
}
