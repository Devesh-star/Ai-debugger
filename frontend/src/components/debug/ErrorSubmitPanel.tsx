// src/components/debug/ErrorSubmitPanel.tsx
"use client";

import React, { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Bug, Zap, Loader2, Sparkles, AlertCircle, Link, FileText } from "lucide-react";
import { debugApi, type Repository } from "@/lib/api";

interface ErrorSubmitPanelProps {
  selectedRepo: Repository | null;
  onSessionCreated: (sessionId: string) => void;
}

export const ErrorSubmitPanel: React.FC<ErrorSubmitPanelProps> = ({
  selectedRepo,
  onSessionCreated,
}) => {
  const [errorMessage, setErrorMessage] = useState("");
  const [githubIssueUrl, setGithubIssueUrl] = useState("");
  const [showAdvanced, setShowAdvanced] = useState(false);

  const submitMutation = useMutation({
    mutationFn: debugApi.submit,
    onSuccess: (data) => {
      onSessionCreated(data.sessionId);
      setErrorMessage("");
      setGithubIssueUrl("");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRepo) return;

    submitMutation.mutate({
      repositoryId: selectedRepo.id,
      errorMessage: errorMessage.trim() || `Analyze repository ${selectedRepo.fullName} for bug detection.`,
      githubIssueUrl: githubIssueUrl.trim() || undefined,
    });
  };

  return (
    <div className="glass-card rounded-2xl p-6 border border-white/10 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-white/10">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
            <Bug className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-100">
              Submit Bug / Error Log
            </h2>
            <p className="text-[11px] text-slate-400">
              Pass stack traces or error logs for RAG + LLM analysis
            </p>
          </div>
        </div>

        {selectedRepo && (
          <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
            {selectedRepo.name}
          </span>
        )}
      </div>

      {!selectedRepo ? (
        <div className="p-4 rounded-xl bg-slate-900/60 border border-dashed border-slate-800 text-center space-y-2">
          <AlertCircle className="w-5 h-5 text-amber-400 mx-auto opacity-80" />
          <p className="text-xs text-slate-300 font-medium">
            No repository selected
          </p>
          <p className="text-[11px] text-slate-500 max-w-xs mx-auto">
            Please pick an indexed repository from the left panel to submit an analysis request.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-indigo-400" />
              Stack Trace / Error Description
            </label>
            <textarea
              value={errorMessage}
              onChange={(e) => setErrorMessage(e.target.value)}
              placeholder="Paste exception trace, console error, or bug details here..."
              rows={5}
              className="w-full p-3 rounded-xl bg-slate-950/80 border border-white/10 text-xs text-slate-200 placeholder-slate-500 font-mono focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/30 transition-all resize-none"
            />
          </div>

          {/* Optional GitHub Issue URL */}
          <div>
            <button
              type="button"
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="text-[11px] text-indigo-400 hover:text-indigo-300 font-medium flex items-center gap-1"
            >
              <Link className="w-3 h-3" />
              {showAdvanced ? "Hide GitHub Issue link" : "+ Attach GitHub Issue URL (Optional)"}
            </button>

            {showAdvanced && (
              <input
                type="url"
                value={githubIssueUrl}
                onChange={(e) => setGithubIssueUrl(e.target.value)}
                placeholder="https://github.com/owner/repo/issues/42"
                className="mt-2 w-full px-3 py-2 rounded-lg bg-slate-950/80 border border-white/10 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500/50"
              />
            )}
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={submitMutation.isPending}
            className="w-full btn-primary-glow py-3 rounded-xl text-xs font-bold text-white flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/20"
          >
            {submitMutation.isPending ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Running RAG Analysis...</span>
              </>
            ) : (
              <>
                <Zap className="w-4 h-4" />
                <span>Analyze with AI Agent</span>
              </>
            )}
          </button>
        </form>
      )}
    </div>
  );
};
