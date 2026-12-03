# Dry Run

Paste a DSA solution and an input in Python, C++, Java or JavaScript, and watch it run step by
step on a whiteboard: every value, pointer or node becomes a tile, and arrows between tiles show
how they move, point or connect. Give it a failing test and it shows the first step where things
go wrong and explains why.

Full build plan: see the project doc (architecture, trace format, views, tech stack, week-by-week
plan, risks, resume entry).

## Status

**Week 1, in progress** — Python tracer + editor + Array/pointers view.

- [x] `trace.schema.json` — the one trace format every tracer must produce.
- [x] Python tracer (`web/workers/python_tracer.py`), via `sys.settrace` — typed values, the
      5,000-step cap, errors as events. Tested directly against CPython (see
      `web/scripts/gen-fixtures.ts` and `web/tests/trace-schema.test.ts`).
- [x] Pyodide Web Worker wrapper (`web/workers/python.worker.ts`) to run that same tracer in the
      browser.
- [x] Editor page: Monaco on the left, timeline slider, current line highlighted, variables
      panel (`web/app/page.tsx`).
- [x] Array + pointers view, with the two demos: two-sum on a sorted array, and binary search.
- [ ] Run it in an actual browser and fix whatever Pyodide/Monaco integration issues only show up
      there (this was built and schema/tracer-tested without a browser or `npm install` — see
      below).

## Running it

```sh
cd web
npm install
npm run dev
```

Then open http://localhost:3000, pick a demo, press **Run**, and scrub the timeline.

`npm run dev` and `npm run build` both run `scripts/sync-tracer.js`-equivalent (`npm run
sync-tracer`) first, which copies `workers/python_tracer.py` into `public/` so the browser can
fetch it. If you edit the tracer, that copy stays in sync automatically — no need to touch it by
hand.

## Tests

```sh
cd web
npm test
```

Validates every tracer's recorded output against `/trace.schema.json` with `ajv` — the same
contract test the build plan calls for, so a Python trace and a future C++ trace of the same
algorithm can be compared step for step. The fixtures in `web/tests/fixtures/` aren't hand-written;
they were produced by actually running `python_tracer.py` against each demo in `web/lib/demos.ts`
(`npx tsx scripts/gen-fixtures.ts` regenerates them).

## Layout

```
dryrun/
  trace.schema.json        the contract every tracer must meet
  web/                     Next.js app
    app/page.tsx            the editor page
    components/              Editor, Timeline, VariablesPanel
    components/views/        ArrayPointersView (the only view Week 1 ships)
    lib/trace.ts             TS types generated from trace.schema.json
    lib/detect.ts            rules that pick a view from a trace
    lib/demos.ts             two-sum + binary search demo sources
    workers/python_tracer.py the tracer itself (sys.settrace)
    workers/python.worker.ts Pyodide Web Worker that runs it in the browser
    scripts/gen-fixtures.ts  regenerates tests/fixtures/ from lib/demos.ts
    tests/                   trace.schema.json contract test (ajv)
```

C++ and Java tracers, the sandbox runner, the AI debugger and the benchmark are Weeks 3–5 — not
started yet.
