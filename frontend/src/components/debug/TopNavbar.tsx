// src/components/debug/TopNavbar.tsx
"use client";

import React, { useState } from "react";
import {
  Search,
  Bell,
  Sparkles,
  Command,
  CheckCircle2,
  SlidersHorizontal,
  ChevronRight,
  User as UserIcon,
  Zap,
} from "lucide-react";
import { type User } from "@/lib/api";

interface TopNavbarProps {
  user?: User;
  activeView: string;
  onSearchChange?: (query: string) => void;
  onOpenConnectModal?: () => void;
}

export const TopNavbar: React.FC<TopNavbarProps> = ({
  user,
  activeView,
  onSearchChange,
  onOpenConnectModal,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [hasNotifications, setHasNotifications] = useState(true);

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    if (onSearchChange) onSearchChange(e.target.value);
  };

  const viewTitles: Record<string, { title: string; subtitle: string }> = {
    overview: {
      title: "Dashboard Overview",
      subtitle: "Real-time AI indexing, repository health & automated PR metrics",
    },
    repos: {
      title: "Connected Repositories",
      subtitle: "Manage index status, ChromaDB vector store embeddings & GitHub sync",
    },
    sessions: {
      title: "AI Debug Sessions",
      subtitle: "Conversational RAG bug analysis & automated patch generation",
    },
  };

  const current = viewTitles[activeView] || viewTitles.overview;

  return (
    <header className="sticky top-0 z-30 h-16 glass-panel border-b border-white/10 px-6 flex items-center justify-between">
      {/* Breadcrumb & Title */}
      <div className="flex items-center gap-3">
        <div className="flex items-center text-xs text-slate-400 gap-1.5 font-medium">
          <span>AI Debugger</span>
          <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
          <span className="text-slate-200 capitalize">{activeView}</span>
        </div>
      </div>

      {/* Center Search / Command Palette Bar */}
      <div className="hidden md:flex items-center relative max-w-md w-full mx-4">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={handleSearch}
          placeholder="Search repositories, error logs, or sessions..."
          className="w-full pl-10 pr-12 py-1.5 rounded-xl bg-slate-900/80 border border-white/10 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/30 transition-all"
        />
        <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-0.5 text-[10px] font-mono text-slate-500 bg-slate-800/80 px-1.5 py-0.5 rounded border border-white/5">
          <Command className="w-2.5 h-2.5" /> K
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-3">
        {/* Quick Connect Action */}
        {onOpenConnectModal && (
          <button
            onClick={onOpenConnectModal}
            className="btn-primary-glow px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white flex items-center gap-2 shadow-sm"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Connect Repo</span>
          </button>
        )}

        {/* System Status Pill */}
        <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-medium">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span>System Healthy</span>
        </div>

        {/* Notifications */}
        <button
          onClick={() => setHasNotifications(false)}
          className="relative p-2 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-white/5 transition-colors"
          title="Notifications"
        >
          <Bell className="w-4 h-4" />
          {hasNotifications && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-indigo-500 ring-2 ring-slate-950 animate-pulse" />
          )}
        </button>

        {/* User Profile Avatar */}
        {user && (
          <div className="flex items-center gap-2 pl-2 border-l border-white/10">
            <img
              src={user.avatarUrl || `https://github.com/${user.login}.png`}
              alt={user.login}
              className="w-7 h-7 rounded-full border border-indigo-500/40 ring-2 ring-indigo-500/10"
            />
          </div>
        )}
      </div>
    </header>
  );
};
