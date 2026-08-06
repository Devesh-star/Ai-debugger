// src/components/debug/PatchViewer.tsx
"use client";

import React from "react";

interface Props {
  patch: string;
}

type DiffLine = {
  type: "hunk" | "add" | "remove" | "context" | "header";
  content: string;
  lineNum?: number;
};

function parsePatch(patch: string): DiffLine[] {
  const lines = patch.split("\n");
  const result: DiffLine[] = [];
  let oldLine = 0;
  let newLine = 0;

  for (const line of lines) {
    if (line.startsWith("--- ") || line.startsWith("+++ ")) {
      result.push({ type: "header", content: line });
    } else if (line.startsWith("@@")) {
      const match = line.match(/@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/);
      if (match) {
        oldLine = parseInt(match[1], 10);
        newLine = parseInt(match[2], 10);
      }
      result.push({ type: "hunk", content: line });
    } else if (line.startsWith("+")) {
      result.push({ type: "add", content: line.slice(1), lineNum: newLine++ });
    } else if (line.startsWith("-")) {
      result.push({ type: "remove", content: line.slice(1), lineNum: oldLine++ });
    } else if (line.startsWith(" ") || line === "") {
      result.push({ type: "context", content: line.slice(1), lineNum: newLine++ });
      oldLine++;
    }
  }

  return result;
}

export function PatchViewer({ patch }: Props) {
  const lines = parsePatch(patch);

  if (!patch.trim()) {
    return (
      <p className="text-xs text-slate-500 italic">
        No git diff patch generated for this session.
      </p>
    );
  }

  return (
    <div className="rounded-xl border border-white/10 overflow-hidden font-mono text-xs bg-slate-950/90 shadow-inner">
      {/* File headers */}
      {lines
        .filter((l) => l.type === "header")
        .map((l, i) => (
          <div key={i} className="px-3.5 py-1.5 bg-slate-900 text-slate-400 border-b border-white/5 font-mono text-[11px]">
            {l.content}
          </div>
        ))}

      {/* Diff lines */}
      <div className="overflow-x-auto max-h-72">
        <table className="w-full border-collapse">
          <tbody>
            {lines
              .filter((l) => l.type !== "header")
              .map((line, i) => {
                if (line.type === "hunk") {
                  return (
                    <tr key={i} className="bg-indigo-500/10">
                      <td colSpan={3} className="px-3.5 py-1 text-indigo-300 select-none font-mono text-[11px]">
                        {line.content}
                      </td>
                    </tr>
                  );
                }

                const bgClass =
                  line.type === "add"
                    ? "bg-emerald-500/10"
                    : line.type === "remove"
                    ? "bg-rose-500/10"
                    : "";

                const prefixClass =
                  line.type === "add"
                    ? "text-emerald-400 font-bold"
                    : line.type === "remove"
                    ? "text-rose-400 font-bold"
                    : "text-slate-600";

                const textClass =
                  line.type === "add"
                    ? "text-emerald-300"
                    : line.type === "remove"
                    ? "text-rose-300"
                    : "text-slate-300";

                const prefix =
                  line.type === "add" ? "+" : line.type === "remove" ? "-" : " ";

                return (
                  <tr key={i} className={`${bgClass} hover:bg-white/5 transition-colors`}>
                    <td className="w-10 px-2 py-0.5 text-right text-slate-600 select-none border-r border-white/5 shrink-0 font-mono text-[10px]">
                      {line.lineNum ?? ""}
                    </td>
                    <td className={`w-5 px-1 py-0.5 text-center select-none ${prefixClass}`}>
                      {prefix}
                    </td>
                    <td className={`px-3 py-0.5 whitespace-pre ${textClass}`}>
                      {line.content}
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
