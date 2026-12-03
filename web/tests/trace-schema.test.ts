import { readFileSync } from "node:fs";
import path from "node:path";
import Ajv from "ajv";
import { describe, expect, it } from "vitest";
import { DEMOS } from "../lib/demos";

/**
 * The contract test the build plan calls for: "One JSON schema file (trace.schema.json)
 * validates every tracer's output in tests, so a C++ trace and a Python trace of the same
 * algorithm can be compared step for step." Every fixture here was produced by actually running
 * python_tracer.py (see scripts/gen-fixtures.ts) — not hand-written — so this also catches the
 * tracer drifting from its own schema.
 */
const schema = JSON.parse(readFileSync(path.join(__dirname, "..", "..", "trace.schema.json"), "utf8"));
const ajv = new Ajv({ allErrors: true, strict: false });
const validate = ajv.compile(schema);

describe("trace.schema.json", () => {
  it("is itself a valid JSON Schema document", () => {
    expect(() => ajv.compile(schema)).not.toThrow();
  });

  for (const demo of DEMOS.filter((d) => d.language === "python")) {
    it(`accepts the recorded ${demo.id} trace`, () => {
      const fixture = JSON.parse(readFileSync(path.join(__dirname, "fixtures", `${demo.id}.trace.json`), "utf8"));
      const ok = validate(fixture);
      expect(validate.errors, JSON.stringify(validate.errors, null, 2)).toBeNull();
      expect(ok).toBe(true);
    });
  }

  it("rejects a trace missing a required field", () => {
    const bad = { language: "python", source: "", steps: [], result: { status: "ok", stdout: "", truncated: false } };
    expect(validate(bad)).toBe(false);
  });
});
