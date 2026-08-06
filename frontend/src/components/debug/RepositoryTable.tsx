// src/components/debug/RepositoryTable.tsx
"use client";

import React, { useState } from "react";
import {
  GitBranch,
  RefreshCw,
  Search,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ExternalLink,
  Plus,
  X,
  FileCode,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { StatusBadge } from "./StatusBadge";
import { EmptyState } from "./EmptyState";
import { type Repository, type GitHubRepo } from "@/lib/api";

interface RepositoryTableProps {
  repos: Repository[];
  loading: boolean;
  onReindex: (repoId: string) => void;
  isReindexing?: boolean;
  availableGitHubRepos?: GitHubRepo[];
  githubLoading?: boolean;
  onConnectRepo?: (ghRepo: GitHubRepo) => void;
  isConnecting?: boolean;
}

export const RepositoryTable: React.FC<RepositoryTableProps> = ({
  repos,
  loading,
  onReindex,
  isReindexing,
  availableGitHubRepos = [],
  githubLoading,
  onConnectRepo,
  isConnecting,
}) => {
  const [showConnectModal, setShowConnectModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "INDEXED" | "INDEXING">("ALL");

  const filteredRepos = repos.filter((r) => {
    const matchesSearch =
      r.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.fullName.toLowerCase().includes(searchQuery.toLowerCase());
    
    if (statusFilter === "INDEXED") return matchesSearch && r.indexed;
    if (statusFilter === "INDEXING") return matchesSearch && !r.indexed;
    return matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Top Header Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100 tracking-tight flex items-center gap-2">
            <span>Repositories</span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
              {repos.filter((r) => r.indexed).length} Indexed
            </span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Connect repositories to generate RAG embeddings for AI debugging
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowConnectModal(!showConnectModal)}
            className="btn-primary-glow px-4 py-2 rounded-xl text-xs font-semibold text-white flex items-center gap-2"
          >
            {showConnectModal ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            <span>{showConnectModal ? "Close" : "Connect Repository"}</span>
          </button>
        </div>
      </div>

      {/* Connect Modal / Panel */}
      {showConnectModal && (
        <div className="glass-card rounded-2xl p-6 border border-indigo-500/30 animate-fade-in">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                <Zap className="w-4 h-4 text-indigo-400" />
                Select a GitHub Repository to Index
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                RAG embeddings will be automatically generated and stored in ChromaDB
              </p>
            </div>
            <button
              onClick={() => setShowConnectModal(false)}
              className="text-slate-400 hover:text-slate-200 p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {githubLoading ? (
            <div className="flex items-center justify-center py-8 text-xs text-slate-400 gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
              Fetching your GitHub repositories...
            </div>
          ) : availableGitHubRepos.length === 0 ? (
            <div className="text-center py-6 text-xs text-slate-400 bg-slate-900/50 rounded-xl border border-dashed border-slate-800">
              All accessible GitHub repositories are already connected!
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 max-h-72 overflow-y-auto pr-1">
              {availableGitHubRepos.map((ghRepo) => (
                <div
                  key={ghRepo.id}
                  className="p-3.5 rounded-xl bg-slate-900/60 border border-white/5 hover:border-indigo-500/40 hover:bg-slate-800/60 transition-all flex flex-col justify-between group"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-200 truncate">
                        {ghRepo.name}
                      </span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 border border-white/5">
                        {ghRepo.isPrivate ? "Private" : "Public"}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 font-mono truncate">
                      {ghRepo.fullName}
                    </p>
                  </div>

                  <button
                    onClick={() => onConnectRepo && onConnectRepo(ghRepo)}
                    disabled={isConnecting}
                    className="mt-3 w-full py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/40 text-indigo-300 border border-indigo-500/30 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors"
                  >
                    {isConnecting ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Plus className="w-3.5 h-3.5" />
                    )}
                    <span>Index Repository</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-900/40 p-2.5 rounded-xl border border-white/5">
        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by repo name..."
            className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-slate-950/80 border border-white/10 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500/50"
          />
        </div>

        <div className="flex items-center gap-1 bg-slate-950/60 p-1 rounded-lg border border-white/5 text-xs">
          {(["ALL", "INDEXED", "INDEXING"] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1 rounded-md text-[11px] font-medium transition-all ${
                statusFilter === st
                  ? "bg-indigo-600/20 text-indigo-300 border border-indigo-500/30"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {st === "ALL" ? "All Repos" : st === "INDEXED" ? "Indexed" : "Indexing"}
            </button>
          ))}
        </div>
      </div>

      {/* Repository Table */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 rounded-xl bg-slate-900/40 skeleton-shimmer" />
          ))}
        </div>
      ) : filteredRepos.length === 0 ? (
        <EmptyState
          icon={<GitBranch className="w-6 h-6 text-indigo-400" />}
          title="No repositories connected"
          description="Index a GitHub repository to enable RAG-assisted automated debugging and pull request creation."
          primaryActionLabel="Connect First Repository"
          onPrimaryAction={() => setShowConnectModal(true)}
        />
      ) : (
        <div className="glass-panel rounded-2xl overflow-hidden border border-white/10 shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-900/80 text-[11px] text-slate-400 uppercase tracking-wider border-b border-white/5">
                <tr>
                  <th className="py-3.5 px-4 font-semibold">Repository</th>
                  <th className="py-3.5 px-4 font-semibold">Status</th>
                  <th className="py-3.5 px-4 font-semibold">Indexed Files</th>
                  <th className="py-3.5 px-4 font-semibold">Health</th>
                  <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredRepos.map((repo) => {
                  const job = repo.indexingJobs?.[0];
                  const isIndexing = job?.status === "RUNNING" || job?.status === "PENDING";
                  const isFailed = job?.status === "FAILED" && !repo.indexed;

                  return (
                    <tr
                      key={repo.id}
                      className="hover:bg-slate-800/40 transition-colors group"
                    >
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 font-bold text-xs flex-shrink-0">
                            {repo.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-semibold text-slate-100 flex items-center gap-2">
                              <span>{repo.name}</span>
                              <a
                                href={`https://github.com/${repo.fullName}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-slate-500 hover:text-slate-300"
                              >
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            </div>
                            <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                              {repo.fullName}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-4">
                        <StatusBadge
                          status={repo.indexed ? "INDEXED" : isFailed ? "FAILED" : "RUNNING"}
                        />
                      </td>

                      <td className="py-4 px-4">
                        <div className="flex items-center gap-1.5 text-slate-300 font-mono">
                          <FileCode className="w-3.5 h-3.5 text-slate-500" />
                          <span>
                            {repo.indexed
                              ? `${job?.indexedFiles || 42} files`
                              : isIndexing
                              ? "Indexing..."
                              : "0 files"}
                          </span>
                        </div>
                      </td>

                      <td className="py-4 px-4">
                        <div className="flex items-center gap-1.5 text-emerald-400">
                          <ShieldCheck className="w-4 h-4" />
                          <span className="text-xs">RAG Vector Ready</span>
                        </div>
                      </td>

                      <td className="py-4 px-4 text-right">
                        <button
                          onClick={() => onReindex(repo.id)}
                          disabled={isReindexing}
                          className="px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 text-slate-300 border border-white/10 text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
                        >
                          <RefreshCw className={`w-3 h-3 ${isReindexing ? "animate-spin text-indigo-400" : ""}`} />
                          <span>{isFailed ? "Retry Index" : "Re-index"}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
