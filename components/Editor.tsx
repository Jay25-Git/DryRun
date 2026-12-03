"use client";

import MonacoEditor, { type OnMount } from "@monaco-editor/react";
import { useEffect, useRef } from "react";

type EditorInstance = Parameters<OnMount>[0];

interface Props {
  value: string;
  onChange: (value: string) => void;
  language: string;
  /** The source line the current step is on, 1-indexed, or null to clear the highlight. */
  currentLine: number | null;
}

/** Monaco on the left: syntax highlighting for Python/C++/Java/JS, with the current step's line lit up. */
export function Editor({ value, onChange, language, currentLine }: Props) {
  const editorRef = useRef<EditorInstance | null>(null);
  const decorationIdsRef = useRef<string[]>([]);

  const handleMount: OnMount = (editor) => {
    editorRef.current = editor;
  };

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    const model = editor.getModel();
    if (!model) return;

    if (currentLine === null || currentLine < 1 || currentLine > model.getLineCount()) {
      decorationIdsRef.current = editor.deltaDecorations(decorationIdsRef.current, []);
      return;
    }
    decorationIdsRef.current = editor.deltaDecorations(decorationIdsRef.current, [
      {
        range: { startLineNumber: currentLine, startColumn: 1, endLineNumber: currentLine, endColumn: 1 },
        options: {
          isWholeLine: true,
          className: "dryrun-current-line",
          linesDecorationsClassName: "dryrun-current-line-gutter",
        },
      },
    ]);
    editor.revealLineInCenterIfOutsideViewport(currentLine);
  }, [currentLine]);

  return (
    <MonacoEditor
      height="100%"
      theme="vs-dark"
      language={language}
      value={value}
      onChange={(v) => onChange(v ?? "")}
      onMount={handleMount}
      options={{ fontSize: 14, minimap: { enabled: false }, scrollBeyondLastLine: false }}
    />
  );
}
