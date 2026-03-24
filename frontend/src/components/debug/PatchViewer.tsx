// src/components/debug/PatchViewer.tsx
"use client";

// Renders a unified diff patch with line-level syntax highlighting.
// No external diff library needed — we parse the format ourselves.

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
      // Parse hunk header: @@ -start,count +start,count @@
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
      <p className="text-sm text-muted-foreground italic">
        No patch generated for this analysis.
      </p>
    );
  }

  return (
    <div className="rounded-md border border-border overflow-hidden font-code text-xs">
      {/* File headers */}
      {lines
        .filter((l) => l.type === "header")
        .map((l, i) => (
          <div key={i} className="px-3 py-1.5 bg-secondary text-muted-foreground border-b border-border">
            {l.content}
          </div>
        ))}

      {/* Diff lines */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <tbody>
            {lines
              .filter((l) => l.type !== "header")
              .map((line, i) => {
                if (line.type === "hunk") {
                  return (
                    <tr key={i} className="bg-blue-500/10">
                      <td colSpan={3} className="px-3 py-1 text-blue-400 select-none">
                        {line.content}
                      </td>
                    </tr>
                  );
                }

                const bgClass =
                  line.type === "add"
                    ? "bg-green-500/10"
                    : line.type === "remove"
                    ? "bg-red-500/10"
                    : "";

                const prefixClass =
                  line.type === "add"
                    ? "text-green-400"
                    : line.type === "remove"
                    ? "text-red-400"
                    : "text-muted-foreground/30";

                const textClass =
                  line.type === "add"
                    ? "text-green-300"
                    : line.type === "remove"
                    ? "text-red-300"
                    : "text-foreground/80";

                const prefix =
                  line.type === "add" ? "+" : line.type === "remove" ? "-" : " ";

                return (
                  <tr key={i} className={`${bgClass} hover:brightness-110 transition-all`}>
                    {/* Line number */}
                    <td className="w-10 px-2 py-0.5 text-right text-muted-foreground/40
                                   select-none border-r border-border/30 shrink-0">
                      {line.lineNum ?? ""}
                    </td>
                    {/* +/- prefix */}
                    <td className={`w-5 px-1 py-0.5 text-center select-none ${prefixClass}`}>
                      {prefix}
                    </td>
                    {/* Code content */}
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
