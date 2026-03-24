// src/components/debug/RepoSelector.tsx
"use client";

import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Loader2, GitBranch, CheckCircle2, AlertCircle, RefreshCw } from "lucide-react";
import { repoApi, type Repository, type GitHubRepo } from "@/lib/api";

interface Props {
  repos: Repository[];
  selected: Repository | null;
  onSelect: (repo: Repository) => void;
  loading: boolean;
}

export function RepoSelector({ repos, selected, onSelect, loading }: Props) {
  const [showConnect, setShowConnect] = useState(false);
  // SSR always renders the empty/settled state; the client may have `loading=true`
  // on its first paint (React Query fetching). We suppress the mismatch by
  // deferring any client-only UI until after hydration is complete.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const qc = useQueryClient();

  // Fetch GitHub repos when connecting
  const { data: githubRepos, isLoading: ghLoading } = useQuery({
    queryKey: ["github-repos"],
    queryFn: repoApi.listGitHub,
    enabled: showConnect,
  });

  const connectMutation = useMutation({
    mutationFn: (gh: GitHubRepo) =>
      repoApi.addRepo({
        githubId: gh.id,
        fullName: gh.fullName,
        name: gh.name,
        owner: gh.owner,
        defaultBranch: gh.defaultBranch,
        isPrivate: gh.isPrivate,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["repos"] });
      setShowConnect(false);
    },
  });

  const reindexMutation = useMutation({
    mutationFn: repoApi.reindex,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["repos"] }),
  });

  // Filter out already-connected repos
  const connectedIds = new Set(repos.map((r) => r.fullName));
  const availableGhRepos = (githubRepos || []).filter(
    (r) => !connectedIds.has(r.fullName)
  );

  return (
    <div className="bg-card border border-border rounded-lg overflow-hidden">
      <div className="px-4 py-3 border-b border-border flex items-center justify-between">
        <h2 className="text-sm font-semibold flex items-center gap-2">
          <GitBranch className="w-4 h-4 text-muted-foreground" />
          Repositories
        </h2>
        <button
          onClick={() => setShowConnect(!showConnect)}
          className="flex items-center gap-1 text-xs px-2 py-1 rounded-md
                     bg-primary/20 hover:bg-primary/30 text-primary transition-colors"
        >
          <Plus className="w-3 h-3" />
          Connect
        </button>
      </div>

      {/* Connect new repo panel — only rendered client-side after mount */}
      {mounted && showConnect && (
        <div className="border-b border-border p-3 bg-secondary/30 max-h-48 overflow-y-auto">
          {ghLoading ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Loading repositories...
            </div>
          ) : availableGhRepos.length === 0 ? (
            <p className="text-xs text-muted-foreground py-2">
              All repositories are already connected.
            </p>
          ) : (
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground mb-2">
                Select a repository to connect and index:
              </p>
              {availableGhRepos.slice(0, 20).map((gh) => (
                <button
                  key={gh.id}
                  onClick={() => connectMutation.mutate(gh)}
                  disabled={connectMutation.isPending}
                  className="w-full text-left px-2 py-1.5 rounded text-xs
                             hover:bg-accent transition-colors flex items-center justify-between group"
                >
                  <span className="truncate">{gh.fullName}</span>
                  <span className="text-muted-foreground ml-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    {gh.isPrivate ? "Private" : "Public"}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Indexed repos list */}
      <div className="max-h-64 overflow-y-auto">
        {mounted && loading ? (
          <div className="p-4 space-y-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="skeleton h-10 w-full" />
            ))}
          </div>
        ) : repos.length === 0 ? (
          <div className="p-6 text-center text-sm text-muted-foreground">
            No repositories connected yet.
            <br />
            Click &ldquo;Connect&rdquo; to get started.
          </div>
        ) : (
          repos.map((repo) => {
            const latestJob = repo.indexingJobs?.[0];
            const isIndexing = latestJob?.status === "RUNNING" || latestJob?.status === "PENDING";
            const isActive = selected?.id === repo.id;

            return (
              <button
                key={repo.id}
                onClick={() => onSelect(repo)}
                className={`w-full text-left px-4 py-3 border-b border-border/50
                            last:border-0 transition-colors
                            ${isActive ? "bg-primary/10 border-l-2 border-l-primary" : "hover:bg-accent/50"}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium truncate">{repo.name}</span>
                  <StatusBadge status={latestJob?.status} indexed={repo.indexed} />
                </div>
                <div className="flex items-center justify-between mt-1">
                  <span className="text-xs text-muted-foreground">{repo.fullName}</span>
                  {isIndexing && (
                    <span className="text-xs text-yellow-400 flex items-center gap-1">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      Indexing...
                    </span>
                  )}
                </div>
                {!isIndexing && latestJob?.status === "FAILED" && (
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-xs text-red-400/70">Indexing failed</span>
                    <button
                      onClick={(e) => { e.stopPropagation(); reindexMutation.mutate(repo.id); }}
                      disabled={reindexMutation.isPending}
                      className="flex items-center gap-1 text-xs px-2 py-0.5 rounded
                                 bg-red-500/20 hover:bg-red-500/30 text-red-400 hover:text-red-300
                                 transition-colors disabled:opacity-50"
                      title="Retry indexing"
                    >
                      <RefreshCw className={`w-3 h-3 ${reindexMutation.isPending ? "animate-spin" : ""}`} />
                      Retry
                    </button>
                  </div>
                )}
                {repo.indexed && !isIndexing && (
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-xs text-green-400/70">
                      {latestJob?.indexedFiles} files indexed
                    </span>
                    <button
                      onClick={(e) => { e.stopPropagation(); reindexMutation.mutate(repo.id); }}
                      className="text-xs text-muted-foreground hover:text-foreground"
                      title="Re-index"
                    >
                      <RefreshCw className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}

function StatusBadge({
  status,
  indexed,
}: {
  status?: string;
  indexed: boolean;
}) {
  if (status === "RUNNING" || status === "PENDING") {
    return <Loader2 className="w-3.5 h-3.5 text-yellow-400 animate-spin flex-shrink-0" />;
  }
  if (indexed) {
    return <CheckCircle2 className="w-3.5 h-3.5 text-green-400 flex-shrink-0" />;
  }
  if (status === "FAILED") {
    return <AlertCircle className="w-3.5 h-3.5 text-red-400 flex-shrink-0" />;
  }
  return <span className="w-3.5 h-3.5 rounded-full border border-muted-foreground flex-shrink-0" />;
}
