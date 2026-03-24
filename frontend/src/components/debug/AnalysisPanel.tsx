// src/components/debug/AnalysisPanel.tsx
"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  Brain, GitPullRequest, Loader2, AlertTriangle,
  CheckCircle2, ChevronDown, ChevronUp, ExternalLink, Copy, Check,
} from "lucide-react";
import { prApi, type DebugSession } from "@/lib/api";
import { PatchViewer } from "./PatchViewer";
import { useToast } from "@/hooks/use-toast";

interface Props {
  session: DebugSession | null;
  onPRCreated: () => void;
}

export function AnalysisPanel({ session, onPRCreated }: Props) {
  const [expandedSection, setExpandedSection] = useState<string | null>("rootCause");
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  const prMutation = useMutation({
    mutationFn: () => prApi.create(session!.id),
    onSuccess: (data) => {
      onPRCreated();
      toast({
        title: "Pull Request Created! 🎉",
        description: (
          <a href={data.prUrl} target="_blank" rel="noopener noreferrer"
             className="underline text-primary">
            View PR #{data.prNumber}
          </a>
        ) as any,
      });
    },
    onError: (err: Error) => {
      toast({
        title: "Failed to create PR",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  const handleCopyPatch = () => {
    if (!session?.patch) return;
    navigator.clipboard.writeText(session.patch);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Empty state
  if (!session) {
    return (
      <div className="bg-card border border-border rounded-lg h-full min-h-96
                      flex items-center justify-center text-center p-8">
        <div>
          <Brain className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
          <p className="text-muted-foreground">
            Submit a bug report to see AI analysis here.
          </p>
        </div>
      </div>
    );
  }

  // Analyzing state
  if (session.status === "ANALYZING" || session.status === "PENDING") {
    return (
      <div className="bg-card border border-border rounded-lg h-full min-h-96
                      flex items-center justify-center text-center p-8">
        <div className="space-y-4">
          <div className="relative">
            <Brain className="w-12 h-12 text-primary mx-auto animate-pulse-slow" />
            <Loader2 className="w-5 h-5 text-primary absolute -bottom-1 -right-1 animate-spin" />
          </div>
          <div>
            <p className="font-medium">AI is analyzing your code...</p>
            <p className="text-sm text-muted-foreground mt-1">
              Retrieving relevant code, determining root cause, generating fix.
            </p>
          </div>
          <div className="flex justify-center gap-1">
            {["Embedding query", "Vector search", "LLM analysis", "Patch gen"].map(
              (step, i) => (
                <span key={step}
                  className="text-xs px-2 py-0.5 rounded-full bg-primary/20 text-primary/80
                             animate-pulse-slow"
                  style={{ animationDelay: `${i * 0.3}s` }}>
                  {step}
                </span>
              )
            )}
          </div>
        </div>
      </div>
    );
  }

  // Failed state
  if (session.status === "FAILED") {
    return (
      <div className="bg-card border border-border rounded-lg p-6">
        <div className="flex items-center gap-3 text-red-400 mb-3">
          <AlertTriangle className="w-5 h-5" />
          <span className="font-medium">Analysis Failed</span>
        </div>
        <p className="text-sm text-muted-foreground">
          The AI analysis failed. This may be due to the repository not being properly
          indexed, or the error not matching any code in the repository. Try re-indexing
          the repository and submitting again.
        </p>
      </div>
    );
  }

  // Completed state
  const hasPR = session.status === "PR_CREATED";

  return (
    <div className="bg-card border border-border rounded-lg overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-border flex items-center justify-between">
        <h2 className="text-sm font-semibold flex items-center gap-2">
          <Brain className="w-4 h-4 text-primary" />
          AI Analysis
        </h2>
        <div className="flex items-center gap-2">
          <span className={`text-xs px-2 py-0.5 rounded-full font-medium
            ${hasPR
              ? "bg-green-500/20 text-green-400"
              : "bg-blue-500/20 text-blue-400"}`}>
            {hasPR ? "PR Created" : "Complete"}
          </span>
        </div>
      </div>

      <div className="divide-y divide-border/50">
        {/* Root cause */}
        <ExpandableSection
          id="rootCause"
          title="Root Cause"
          expanded={expandedSection === "rootCause"}
          onToggle={(id) => setExpandedSection(expandedSection === id ? null : id)}
          badge="critical"
        >
          <p className="text-sm leading-relaxed">{session.rootCause}</p>
        </ExpandableSection>

        {/* Explanation */}
        <ExpandableSection
          id="explanation"
          title="Explanation"
          expanded={expandedSection === "explanation"}
          onToggle={(id) => setExpandedSection(expandedSection === id ? null : id)}
        >
          <p className="text-sm leading-relaxed text-muted-foreground">
            {session.explanation}
          </p>
        </ExpandableSection>

        {/* Suggested fix */}
        <ExpandableSection
          id="fix"
          title="Suggested Fix"
          expanded={expandedSection === "fix"}
          onToggle={(id) => setExpandedSection(expandedSection === id ? null : id)}
          badge="fix"
        >
          <p className="text-sm leading-relaxed">{session.suggestedFix}</p>
        </ExpandableSection>

        {/* Patch viewer */}
        {session.patch && (
          <ExpandableSection
            id="patch"
            title="Git Patch"
            expanded={expandedSection === "patch"}
            onToggle={(id) => setExpandedSection(expandedSection === id ? null : id)}
            headerRight={
              <button
                onClick={(e) => { e.stopPropagation(); handleCopyPatch(); }}
                className="text-xs text-muted-foreground hover:text-foreground
                           flex items-center gap-1 transition-colors"
              >
                {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                {copied ? "Copied" : "Copy"}
              </button>
            }
          >
            <PatchViewer patch={session.patch} />
          </ExpandableSection>
        )}
      </div>

      {/* PR Actions */}
      <div className="p-4 border-t border-border bg-secondary/30">
        {hasPR && session.prUrl ? (
          <a
            href={session.prUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5
                       bg-green-600/20 hover:bg-green-600/30 text-green-400 border
                       border-green-600/30 rounded-md font-medium text-sm transition-colors"
          >
            <CheckCircle2 className="w-4 h-4" />
            View Pull Request #{session.prNumber}
            <ExternalLink className="w-3.5 h-3.5 ml-1" />
          </a>
        ) : (
          <button
            onClick={() => prMutation.mutate()}
            disabled={prMutation.isPending || !session.patch}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5
                       bg-primary hover:bg-primary/90 disabled:bg-primary/40
                       text-primary-foreground rounded-md font-medium text-sm
                       transition-all disabled:cursor-not-allowed"
          >
            {prMutation.isPending ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Creating Pull Request...
              </>
            ) : (
              <>
                <GitPullRequest className="w-4 h-4" />
                Create Pull Request
              </>
            )}
          </button>
        )}
        {!session.patch && (
          <p className="text-xs text-muted-foreground text-center mt-2">
            No patch was generated. Manual fix required.
          </p>
        )}
      </div>
    </div>
  );
}

// ─── Expandable section ───────────────────────────────────────────
function ExpandableSection({
  id, title, expanded, onToggle, children, badge, headerRight,
}: {
  id: string;
  title: string;
  expanded: boolean;
  onToggle: (id: string) => void;
  children: React.ReactNode;
  badge?: "critical" | "fix";
  headerRight?: React.ReactNode;
}) {
  return (
    <div>
      <button
        onClick={() => onToggle(id)}
        className="w-full px-4 py-3 flex items-center justify-between
                   hover:bg-accent/30 transition-colors text-left"
      >
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">{title}</span>
          {badge === "critical" && (
            <span className="text-xs px-1.5 py-0.5 rounded bg-red-500/20 text-red-400">
              Root cause
            </span>
          )}
          {badge === "fix" && (
            <span className="text-xs px-1.5 py-0.5 rounded bg-green-500/20 text-green-400">
              Fix
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {headerRight}
          {expanded
            ? <ChevronUp className="w-4 h-4 text-muted-foreground" />
            : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
        </div>
      </button>
      {expanded && (
        <div className="px-4 pb-4 animate-fade-in">
          {children}
        </div>
      )}
    </div>
  );
}
