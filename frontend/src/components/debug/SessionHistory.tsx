// src/components/debug/SessionHistory.tsx
"use client";

import React, { useState } from "react";
import { MessageSquare, Trash2, Clock, ChevronRight, Search } from "lucide-react";
import { StatusBadge } from "./StatusBadge";
import { type DebugSession } from "@/lib/api";

interface SessionHistoryProps {
  sessions: DebugSession[];
  activeId: string | null;
  onSelect: (session: DebugSession) => void;
  onDeleteSession?: (sessionId: string) => void;
}

export const SessionHistory: React.FC<SessionHistoryProps> = ({
  sessions,
  activeId,
  onSelect,
  onDeleteSession,
}) => {
  const [filter, setFilter] = useState("");

  const filtered = sessions.filter((s) =>
    (s.errorMessage || "").toLowerCase().includes(filter.toLowerCase()) ||
    (s.repository?.name || "").toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <div className="glass-card rounded-xl p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-purple-500/10 border border-purple-500/20 text-purple-400">
            <MessageSquare className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs font-semibold text-slate-200 uppercase tracking-wider">
              Debug History
            </h3>
            <p className="text-[11px] text-slate-400">
              {sessions.length} total sessions
            </p>
          </div>
        </div>
      </div>

      {sessions.length > 3 && (
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Search sessions..."
            className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-900/90 border border-white/10 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500/50"
          />
        </div>
      )}

      <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
        {filtered.length === 0 ? (
          <div className="text-center py-6 px-3 text-xs text-slate-500 bg-slate-900/40 rounded-lg border border-dashed border-slate-800">
            No debug sessions found.
          </div>
        ) : (
          filtered.map((s) => {
            const isSelected = activeId === s.id;
            return (
              <div
                key={s.id}
                onClick={() => onSelect(s)}
                className={`group w-full text-left p-2.5 rounded-lg text-xs transition-all flex items-center justify-between border cursor-pointer ${
                  isSelected
                    ? "bg-indigo-600/15 text-indigo-200 border-indigo-500/40 shadow-sm"
                    : "bg-slate-900/40 hover:bg-slate-800/60 text-slate-300 border-white/5 hover:border-white/10"
                }`}
              >
                <div className="min-w-0 flex-1 pr-2">
                  <div className="flex items-center gap-1.5 mb-1">
                    <StatusBadge status={s.status} size="sm" />
                    <span className="text-[10px] text-slate-400 font-mono truncate">
                      {s.repository?.name || "Repository"}
                    </span>
                  </div>

                  <div className="font-medium text-slate-200 truncate text-[11px]">
                    {s.errorMessage?.slice(0, 42) || "Auto-scan report"}
                  </div>

                  <div className="text-[10px] text-slate-500 mt-1 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {new Date(s.createdAt).toLocaleDateString()}
                  </div>
                </div>

                {onDeleteSession && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteSession(s.id);
                    }}
                    className="p-1 rounded text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 opacity-0 group-hover:opacity-100 transition-all"
                    title="Delete session"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
