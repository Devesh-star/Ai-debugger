// src/components/debug/ErrorSubmitPanel.tsx
"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Send, Loader2, Link, MessageSquare } from "lucide-react";
import { debugApi, type Repository } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

interface Props {
  selectedRepo: Repository | null;
  onSessionCreated: (sessionId: string) => void;
}

export function ErrorSubmitPanel({ selectedRepo, onSessionCreated }: Props) {
  const [errorMessage, setErrorMessage] = useState("");
  const [githubIssueUrl, setGithubIssueUrl] = useState("");
  const [additionalContext, setAdditionalContext] = useState("");
  const { toast } = useToast();

  const submitMutation = useMutation({
    mutationFn: debugApi.submit,
    onSuccess: (data) => {
      onSessionCreated(data.sessionId);
      setErrorMessage("");
      setGithubIssueUrl("");
      setAdditionalContext("");
      toast({
        title: "Analysis started",
        description: "AI is analyzing your bug. Results will appear shortly.",
      });
    },
    onError: (err: Error) => {
      toast({
        title: "Submission failed",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRepo) {
      toast({ title: "Select a repository first", variant: "destructive" });
      return;
    }
    if (!selectedRepo.indexed) {
      toast({
        title: "Repository not indexed yet",
        description: "Please wait for indexing to complete before submitting bugs.",
        variant: "destructive",
      });
      return;
    }

    submitMutation.mutate({
      repositoryId: selectedRepo.id,
      errorMessage: errorMessage.trim(),
      githubIssueUrl: githubIssueUrl.trim() || undefined,
      additionalContext: additionalContext.trim() || undefined,
    });
  };

  const isLoading = submitMutation.isPending;

  return (
    <div className="bg-card border border-border rounded-lg overflow-hidden">
      <div className="px-4 py-3 border-b border-border">
        <h2 className="text-sm font-semibold flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-muted-foreground" />
          Submit Bug / Error
        </h2>
        {selectedRepo ? (
          <p className="text-xs text-muted-foreground mt-0.5">
            Analyzing: <span className="text-foreground">{selectedRepo.fullName}</span>
          </p>
        ) : (
          <p className="text-xs text-muted-foreground mt-0.5">
            Select a repository from the left panel
          </p>
        )}
      </div>

      <form onSubmit={handleSubmit} className="p-4 space-y-4">
        {/* Error message textarea */}
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1.5">
            Error Message / Stack Trace *
          </label>
          <textarea
            value={errorMessage}
            onChange={(e) => setErrorMessage(e.target.value)}
            placeholder="Paste your error message, stack trace, or describe the bug..."
            required
            rows={8}
            className="w-full px-3 py-2 bg-secondary border border-border rounded-md
                       text-sm font-code resize-none focus:outline-none focus:ring-1
                       focus:ring-primary placeholder:text-muted-foreground/50
                       transition-colors"
          />
        </div>

        {/* GitHub issue URL (optional) */}
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1.5 flex items-center gap-1">
            <Link className="w-3 h-3" />
            GitHub Issue URL (optional)
          </label>
          <input
            type="url"
            value={githubIssueUrl}
            onChange={(e) => setGithubIssueUrl(e.target.value)}
            placeholder="https://github.com/owner/repo/issues/123"
            className="w-full px-3 py-2 bg-secondary border border-border rounded-md
                       text-sm focus:outline-none focus:ring-1 focus:ring-primary
                       placeholder:text-muted-foreground/50 transition-colors"
          />
        </div>

        {/* Additional context */}
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1.5">
            Additional Context (optional)
          </label>
          <textarea
            value={additionalContext}
            onChange={(e) => setAdditionalContext(e.target.value)}
            placeholder="Any additional info: steps to reproduce, affected version, related files..."
            rows={3}
            className="w-full px-3 py-2 bg-secondary border border-border rounded-md
                       text-sm resize-none focus:outline-none focus:ring-1 focus:ring-primary
                       placeholder:text-muted-foreground/50 transition-colors"
          />
        </div>

        {/* Submit button */}
        <button
          type="submit"
          disabled={isLoading || !selectedRepo || !errorMessage.trim()}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5
                     bg-primary hover:bg-primary/90 disabled:bg-primary/40
                     text-primary-foreground rounded-md font-medium text-sm
                     transition-all disabled:cursor-not-allowed"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Submitting...
            </>
          ) : (
            <>
              <Send className="w-4 h-4" />
              Analyze Bug with AI
            </>
          )}
        </button>
      </form>
    </div>
  );
}
