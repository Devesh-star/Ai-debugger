// src/components/debug/AnalysisPanel.tsx
"use client";

import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Brain,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  GitPullRequest,
  ExternalLink,
  Copy,
  Check,
  FileCode,
  ShieldAlert,
} from "lucide-react";
import { StatusBadge } from "./StatusBadge";
import { PatchViewer } from "./PatchViewer";
import { prApi, type DebugSession } from "@/lib/api";

interface AnalysisPanelProps {
  session: DebugSession | null;
  onPRCreated?: () => void;
}

export const AnalysisPanel: React.FC<AnalysisPanelProps> = ({
  session,
  onPRCreated,
}) => {
  const [copied, setCopied] = useState(false);
  const qc = useQueryClient();

  const prMutation = useMutation({
    mutationFn: () => prApi.create(session!.id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sessions"] });
      if (onPRCreated) onPRCreated();
    },
  });

  if (!session) {
    return (
      <div className="glass-card rounded-xl p-10 text-center flex flex-col items-center justify-center min-h-[380px] border border-dashed border-slate-800">
        <div className="w-12 h-12 rounded-full bg-slate-900 border border-white/5 flex items-center justify-center mb-3 text-slate-500">
          <Brain className="w-6 h-6 opacity-60" />
        </div>
        <h3 className="text-xs font-semibold text-slate-200">
          No Active Analysis Selected
        </h3>
        <p className="text-xs text-slate-400 max-w-xs mt-1">
          Submit an error trace or pick an existing debug session from the list.
        </p>
      </div>
    );
  }

  const isAnalyzing = session.status === "ANALYZING" || session.status === "PENDING";
  const isFailed = session.status === "FAILED";

  const handleCopyPatch = () => {
    if (session.patch) {
      navigator.clipboard.writeText(session.patch);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="glass-card rounded-xl overflow-hidden border border-white/10 flex flex-col h-full">
      {/* Header */}
      <div className="p-4 bg-slate-900/80 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 flex-shrink-0">
            <Brain className="w-4 h-4" />
          </div>
          <div className="truncate">
            <h2 className="text-xs font-bold text-slate-100 truncate">
              {session.errorMessage?.slice(0, 55) || "AI Debug Analysis"}
            </h2>
            <span className="text-[10px] text-slate-400 font-mono">
              {session.repository?.fullName}
            </span>
          </div>
        </div>

        <StatusBadge status={session.status} />
      </div>

      {/* Body */}
      <div className="p-5 space-y-4 overflow-y-auto max-h-[600px]">
        {isAnalyzing ? (
          <div className="py-12 text-center flex flex-col items-center justify-center space-y-3">
            <div className="relative">
              <Brain className="w-10 h-10 text-indigo-400 animate-pulse" />
              <Loader2 className="w-4 h-4 text-indigo-300 animate-spin absolute -bottom-1 -right-1" />
            </div>
            <div>
              <h4 className="text-xs font-semibold text-slate-200">
                Analyzing Codebase & Vectors
              </h4>
              <p className="text-[11px] text-slate-400 mt-1">
                Searching index · Generating AST patch
              </p>
            </div>
          </div>
        ) : isFailed ? (
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-start gap-3">
            <ShieldAlert className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="text-xs font-bold text-rose-400">Analysis Failed</h4>
              <p className="text-xs text-slate-300 mt-1">
                Could not isolate the bug for this input. Verify the repository is indexed properly.
              </p>
            </div>
          </div>
        ) : (
          <>
            {/* Root Cause */}
            {session.rootCause && (
              <div className="p-4 rounded-xl bg-slate-900/60 border border-white/5 space-y-1.5">
                <div className="flex items-center gap-2 text-amber-400 text-xs font-semibold">
                  <AlertTriangle className="w-4 h-4" />
                  <span>Root Cause</span>
                </div>
                <p className="text-xs text-slate-200 leading-relaxed font-sans">
                  {session.rootCause}
                </p>
              </div>
            )}

            {/* Explanation */}
            {session.explanation && (
              <div className="p-4 rounded-xl bg-slate-900/40 border border-white/5 space-y-1.5">
                <div className="flex items-center gap-2 text-indigo-400 text-xs font-semibold">
                  <Brain className="w-4 h-4" />
                  <span>Explanation</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed font-sans">
                  {session.explanation}
                </p>
              </div>
            )}

            {/* Suggested Fix */}
            {session.suggestedFix && (
              <div className="p-4 rounded-xl bg-slate-900/40 border border-white/5 space-y-1.5">
                <div className="flex items-center gap-2 text-emerald-400 text-xs font-semibold">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Suggested Fix</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {session.suggestedFix}
                </p>
              </div>
            )}

            {/* Patch Viewer */}
            {session.patch && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
                  <span className="flex items-center gap-1.5">
                    <FileCode className="w-4 h-4 text-purple-400" />
                    Git Diff Patch
                  </span>
                  <button
                    onClick={handleCopyPatch}
                    className="text-[11px] text-slate-400 hover:text-slate-200 flex items-center gap-1 bg-slate-800 px-2 py-1 rounded border border-white/5 transition-colors"
                  >
                    {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copied ? "Copied" : "Copy Diff"}</span>
                  </button>
                </div>
                <PatchViewer patch={session.patch} />
              </div>
            )}

            {/* PR Action */}
            <div className="pt-2">
              {session.status === "PR_CREATED" && session.prUrl ? (
                <a
                  href={session.prUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-bold flex items-center justify-center gap-2 hover:bg-emerald-500/25 transition-colors"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>View Pull Request #{session.prNumber}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              ) : (
                <button
                  onClick={() => prMutation.mutate()}
                  disabled={prMutation.isPending || !session.patch}
                  className="w-full btn-primary-glow py-2.5 rounded-xl text-xs font-bold text-white flex items-center justify-center gap-2"
                >
                  {prMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Creating Pull Request...</span>
                    </>
                  ) : (
                    <>
                      <GitPullRequest className="w-4 h-4" />
                      <span>Create Pull Request</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
