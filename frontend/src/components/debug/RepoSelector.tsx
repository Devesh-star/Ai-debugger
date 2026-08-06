// src/components/debug/RepoSelector.tsx
"use client";

import React, { useState } from "react";
import { GitBranch, CheckCircle2, Loader2, AlertCircle, Search, Sparkles } from "lucide-react";
import { type Repository } from "@/lib/api";

interface RepoSelectorProps {
  repos: Repository[];
  selected: Repository | null;
  onSelect: (repo: Repository) => void;
  loading?: boolean;
}

export const RepoSelector: React.FC<RepoSelectorProps> = ({
  repos,
  selected,
  onSelect,
  loading,
}) => {
  const [filter, setFilter] = useState("");

  const indexedRepos = repos.filter((r) => r.indexed);
  const filtered = indexedRepos.filter((r) =>
    r.name.toLowerCase().includes(filter.toLowerCase()) ||
    r.fullName.toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <div className="glass-card rounded-xl p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
            <GitBranch className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs font-semibold text-slate-200 uppercase tracking-wider">
              Indexed Repositories
            </h3>
            <p className="text-[11px] text-slate-400">
              {indexedRepos.length} ready for debugging
            </p>
          </div>
        </div>
      </div>

      {/* Filter search */}
      {indexedRepos.length > 3 && (
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Search indexed repos..."
            className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-900/90 border border-white/10 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500/50"
          />
        </div>
      )}

      {/* List */}
      <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
        {loading ? (
          <div className="flex items-center justify-center py-6 text-slate-500 text-xs gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
            Loading repositories...
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-6 px-3 text-xs text-slate-500 bg-slate-900/40 rounded-lg border border-dashed border-slate-800">
            {indexedRepos.length === 0
              ? "No repositories indexed yet. Connect a repo to start."
              : "No matching repository found."}
          </div>
        ) : (
          filtered.map((repo) => {
            const isSelected = selected?.id === repo.id;
            return (
              <button
                key={repo.id}
                onClick={() => onSelect(repo)}
                className={`w-full text-left p-2.5 rounded-lg text-xs transition-all flex items-center justify-between border ${
                  isSelected
                    ? "bg-indigo-600/15 text-indigo-200 border-indigo-500/40 shadow-sm"
                    : "bg-slate-900/40 hover:bg-slate-800/60 text-slate-300 border-white/5 hover:border-white/10"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className={`w-2 h-2 rounded-full ${isSelected ? "bg-indigo-400 shadow-[0_0_8px_#818cf8]" : "bg-emerald-400"}`} />
                  <div className="truncate">
                    <div className="font-semibold truncate">{repo.name}</div>
                    <div className="text-[10px] text-slate-400 truncate font-mono">
                      {repo.owner}
                    </div>
                  </div>
                </div>

                <CheckCircle2 className={`w-4 h-4 ${isSelected ? "text-indigo-400" : "text-slate-600 opacity-0 group-hover:opacity-100"}`} />
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};
