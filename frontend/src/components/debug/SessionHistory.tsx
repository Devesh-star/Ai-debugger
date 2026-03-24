// src/components/debug/SessionHistory.tsx
"use client";

import { History, Trash2, GitPullRequest, Loader2, CheckCircle2, AlertCircle, Clock } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { debugApi, type DebugSession } from "@/lib/api";

interface Props {
  sessions: DebugSession[];
  activeId: string | null;
  onSelect: (session: DebugSession) => void;
}

export function SessionHistory({ sessions, activeId, onSelect }: Props) {
  const qc = useQueryClient();

  const deleteMutation = useMutation({
    mutationFn: debugApi.deleteSession,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["sessions"] }),
  });

  return (
    <div className="bg-card border border-border rounded-lg overflow-hidden">
      <div className="px-4 py-3 border-b border-border">
        <h2 className="text-sm font-semibold flex items-center gap-2">
          <History className="w-4 h-4 text-muted-foreground" />
          Recent Sessions
        </h2>
      </div>

      <div className="max-h-72 overflow-y-auto divide-y divide-border/50">
        {sessions.length === 0 ? (
          <div className="p-4 text-sm text-muted-foreground text-center">
            No sessions yet.
          </div>
        ) : (
          sessions.map((s) => (
            <button
              key={s.id}
              onClick={() => onSelect(s)}
              className={`w-full text-left px-4 py-3 transition-colors group
                          ${activeId === s.id
                            ? "bg-primary/10 border-l-2 border-l-primary"
                            : "hover:bg-accent/40"}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 mb-1">
                    <SessionStatusIcon status={s.status} />
                    <span className="text-xs text-muted-foreground">
                      {s.repository?.name || "unknown"}
                    </span>
                  </div>
                  <p className="text-xs truncate leading-snug">
                    {s.errorMessage.slice(0, 60)}
                    {s.errorMessage.length > 60 ? "…" : ""}
                  </p>
                  <p className="text-xs text-muted-foreground/60 mt-1">
                    {new Date(s.createdAt).toLocaleString()}
                  </p>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteMutation.mutate(s.id);
                  }}
                  className="opacity-0 group-hover:opacity-100 transition-opacity
                             text-muted-foreground hover:text-red-400 p-1 rounded"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
}

function SessionStatusIcon({ status }: { status: DebugSession["status"] }) {
  switch (status) {
    case "ANALYZING":
    case "PENDING":
      return <Loader2 className="w-3 h-3 text-yellow-400 animate-spin flex-shrink-0" />;
    case "COMPLETED":
      return <CheckCircle2 className="w-3 h-3 text-blue-400 flex-shrink-0" />;
    case "PR_CREATED":
      return <GitPullRequest className="w-3 h-3 text-green-400 flex-shrink-0" />;
    case "FAILED":
      return <AlertCircle className="w-3 h-3 text-red-400 flex-shrink-0" />;
    default:
      return <Clock className="w-3 h-3 text-muted-foreground flex-shrink-0" />;
  }
}
