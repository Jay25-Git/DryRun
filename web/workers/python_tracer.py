"""
The Python tracer — runs *inside* Pyodide, inside a Web Worker (see python.worker.ts).

Uses sys.settrace to record every line, call and return in the user's program, and turns the
result into one JSON trace that matches /trace.schema.json. This is the "1st" tracer in the
build plan's Tech stack table: Python, in the browser, via sys.settrace.

Depth convention: the module frame itself is depth 0 and emits no call/return step (there is
nothing to call it); the first real function call is depth 0, a call made from inside that
function is depth 1, and so on. This matches the trace.schema.json example, where a top-level
`solve` call and a nested `dfs` call differ by exactly one depth level.
"""

import sys
import io
import collections

MAX_STEPS = 5000
MAX_ARRAY_ITEMS = 200
USER_CODE_FILENAME = "<user_code>"


class StepLimitExceeded(Exception):
    """Raised internally once the 5,000-step cap is hit; never surfaced to the user as an error."""


def _typed_value(v, _seen=None):
    """Convert a live Python value into a typed Value, per trace.schema.json's `value` definition."""
    if _seen is None:
        _seen = frozenset()

    if v is None or isinstance(v, bool) or isinstance(v, (int, float, str)):
        return v

    vid = id(v)
    if vid in _seen:
        return {"type": "array", "value": []}  # cycle guard; shows as empty rather than hanging
    seen_next = _seen | {vid}

    if isinstance(v, (list, tuple)):
        items = list(v)[:MAX_ARRAY_ITEMS]
        if items and all(isinstance(x, (list, tuple)) for x in items):
            return {
                "type": "matrix",
                "value": [
                    [_typed_value(c, seen_next) for c in list(row)[:MAX_ARRAY_ITEMS]]
                    for row in items
                ],
            }
        return {"type": "array", "value": [_typed_value(x, seen_next) for x in items]}

    if isinstance(v, collections.deque):
        return {"type": "queue", "value": [_typed_value(x, seen_next) for x in list(v)[:MAX_ARRAY_ITEMS]]}

    if isinstance(v, dict):
        items = list(v.items())[:MAX_ARRAY_ITEMS]
        return {"type": "map", "value": {str(k): _typed_value(val, seen_next) for k, val in items}}

    if isinstance(v, (set, frozenset)):
        return {"type": "set", "value": [_typed_value(x, seen_next) for x in list(v)[:MAX_ARRAY_ITEMS]]}

    if hasattr(v, "__dict__"):
        fields = vars(v)
        lower = {k.lower(): k for k in fields}
        val_key = lower.get("val") or lower.get("value")
        if val_key is not None:
            node = {"type": "node", "id": str(vid), "val": _typed_value(fields[val_key], seen_next)}
            for link_name in ("next", "left", "right"):
                if link_name in lower:
                    link = fields[lower[link_name]]
                    node[link_name] = str(id(link)) if link is not None else None
            return node
        items = list(fields.items())[:MAX_ARRAY_ITEMS]
        return {"type": "map", "value": {k: _typed_value(val, seen_next) for k, val in items}}

    return str(v)


class _StdoutCapture(io.TextIOBase):
    """Mirrors every write() to the accumulated buffer and emits a 'stdout' step immediately,
    so prints land at the right point on the timeline instead of all at the end."""

    def __init__(self, add_step):
        self._parts = []
        self._add_step = add_step

    def write(self, s):
        if s:
            self._parts.append(s)
            self._add_step({"event": "stdout", "text": s})
        return len(s)

    def getvalue(self):
        return "".join(self._parts)


def run_trace(source: str, stdin_data: str) -> dict:
    steps = []
    state = {"truncated": False}
    func_frames = []  # active function frames, outermost call first; module frame excluded

    def add_step(step):
        if len(steps) >= MAX_STEPS:
            state["truncated"] = True
            raise StepLimitExceeded()
        step["i"] = len(steps)
        steps.append(step)

    def tracer(frame, event, arg):
        if frame.f_code.co_filename != USER_CODE_FILENAME:
            return None

        if event == "call":
            if frame.f_code.co_name == "<module>":
                return tracer  # module frame: no call step, but keep tracing its lines
            depth = len(func_frames)
            func_frames.append(frame)
            code = frame.f_code
            args = {}
            for name in code.co_varnames[: code.co_argcount]:
                if name in frame.f_locals and not callable(frame.f_locals[name]):
                    args[name] = _typed_value(frame.f_locals[name])
            add_step({"event": "call", "line": frame.f_lineno, "func": code.co_name, "depth": depth, "args": args})
            return tracer

        if event == "line":
            depth = len(func_frames) - 1 if frame in func_frames else 0
            locals_ = {
                k: _typed_value(v)
                for k, v in frame.f_locals.items()
                if not k.startswith("__") and not callable(v)
            }
            add_step({"event": "line", "line": frame.f_lineno, "depth": depth, "locals": locals_})
            return tracer

        if event == "return":
            if frame.f_code.co_name == "<module>":
                return tracer
            depth = len(func_frames) - 1
            if func_frames and func_frames[-1] is frame:
                func_frames.pop()
            elif frame in func_frames:
                func_frames.remove(frame)
            add_step({
                "event": "return",
                "line": frame.f_lineno,
                "func": frame.f_code.co_name,
                "depth": depth,
                "value": _typed_value(arg),
            })
            return tracer

        return tracer

    old_stdin, old_stdout = sys.stdin, sys.stdout
    sys.stdin = io.StringIO(stdin_data)
    stdout_capture = _StdoutCapture(add_step)
    sys.stdout = stdout_capture

    status = "ok"
    error_message = None
    try:
        code_obj = compile(source, USER_CODE_FILENAME, "exec")
        sys.settrace(tracer)
        try:
            exec(code_obj, {"__name__": "__main__"})
        finally:
            sys.settrace(None)
    except StepLimitExceeded:
        state["truncated"] = True
    except Exception as e:
        status = "error"
        tb = e.__traceback__
        while tb and tb.tb_next:
            tb = tb.tb_next
        line = tb.tb_lineno if tb else 0
        error_message = f"{type(e).__name__}: {e}"
        try:
            if not steps or steps[-1].get("event") != "error":
                add_step({"event": "error", "line": line, "message": error_message})
        except StepLimitExceeded:
            state["truncated"] = True
    finally:
        sys.stdin, sys.stdout = old_stdin, old_stdout

    result = {"status": status, "stdout": stdout_capture.getvalue(), "truncated": state["truncated"]}
    if error_message:
        result["error"] = error_message

    return {
        "language": "python",
        "source": source,
        "input": stdin_data,
        "steps": steps,
        "result": result,
    }
