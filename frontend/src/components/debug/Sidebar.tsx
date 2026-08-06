// src/components/debug/Sidebar.tsx
"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bug,
  LayoutDashboard,
  GitBranch,
  MessageSquare,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Cpu,
  ShieldCheck,
} from "lucide-react";
import { tokenStore, type User, type DebugSession, type Repository } from "@/lib/api";

export type ViewType = "overview" | "repos" | "sessions";

interface SidebarProps {
  view: ViewType;
  setView: (v: ViewType) => void;
  user?: User;
  sessions: DebugSession[];
  repos: Repository[];
}

export const Sidebar: React.FC<SidebarProps> = ({
  view,
  setView,
  user,
  sessions,
  repos,
}) => {
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);

  const handleLogout = () => {
    tokenStore.clear();
    router.replace("/");
  };

  const indexedCount = repos.filter((r) => r.indexed).length;

  const navItems = [
    {
      id: "overview" as ViewType,
      label: "Overview",
      icon: <LayoutDashboard className="w-4 h-4" />,
    },
    {
      id: "repos" as ViewType,
      label: "Repositories",
      icon: <GitBranch className="w-4 h-4" />,
      badge: indexedCount,
    },
    {
      id: "sessions" as ViewType,
      label: "Debug Sessions",
      icon: <MessageSquare className="w-4 h-4" />,
      badge: sessions.length,
    },
  ];

  return (
    <aside
      className={`fixed top-0 left-0 z-40 h-screen glass-panel border-r border-white/10 flex flex-col transition-all duration-200 ${
        collapsed ? "w-16" : "w-60"
      }`}
    >
      {/* Brand Header */}
      <div className="p-4 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="w-8 h-8 rounded-lg bg-indigo-600/30 border border-indigo-500/30 flex items-center justify-center flex-shrink-0 text-indigo-400">
            <Bug className="w-4 h-4" />
          </div>
          {!collapsed && (
            <div className="flex flex-col truncate">
              <span className="font-bold text-sm text-slate-100 tracking-tight">
                AI Debugger
              </span>
              <span className="text-[10px] text-slate-400 truncate font-mono">
                RAG Pipeline Engine
              </span>
            </div>
          )}
        </div>

        <button
          onClick={() => setCollapsed(!collapsed)}
          className="p-1 rounded-md text-slate-400 hover:text-slate-200 hover:bg-white/5 transition-colors hidden lg:flex items-center justify-center"
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <ChevronLeft className="w-4 h-4" />
          )}
        </button>
      </div>

      {/* Navigation */}
      <nav className="p-3 space-y-1 flex-1 overflow-y-auto">
        {!collapsed && (
          <div className="px-3 py-2 text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
            Navigation
          </div>
        )}
        {navItems.map((item) => {
          const isActive = view === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setView(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-colors relative ${
                isActive
                  ? "bg-indigo-600/20 text-indigo-200 border border-indigo-500/30"
                  : "text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent"
              }`}
              title={collapsed ? item.label : undefined}
            >
              <div className="flex items-center gap-3">
                <span className={isActive ? "text-indigo-400" : "text-slate-400"}>
                  {item.icon}
                </span>
                {!collapsed && <span>{item.label}</span>}
              </div>

              {!collapsed && item.badge !== undefined && item.badge > 0 && (
                <span
                  className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
                    isActive
                      ? "bg-indigo-500/30 text-indigo-200 border border-indigo-400/30"
                      : "bg-slate-800 text-slate-400 border border-white/5"
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* RAG Engine Status */}
      {!collapsed && (
        <div className="p-3 mx-3 mb-2 rounded-lg bg-slate-900/60 border border-white/5 text-[11px] flex items-center justify-between text-slate-400">
          <span className="flex items-center gap-1.5 font-medium">
            <Cpu className="w-3.5 h-3.5 text-indigo-400" /> Vector Index
          </span>
          <span className="flex items-center gap-1 text-emerald-400 font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> Active
          </span>
        </div>
      )}

      {/* User Section & Logout */}
      <div className="p-3 border-t border-white/10 flex items-center justify-between gap-2">
        {user ? (
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={user.avatarUrl || `https://github.com/${user.login}.png`}
              alt={user.login}
              className="w-7 h-7 rounded-full border border-white/10 flex-shrink-0"
            />
            {!collapsed && (
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-semibold text-slate-200 truncate">
                  {user.login}
                </span>
                <span className="text-[10px] text-slate-400 flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-emerald-400" /> GitHub
                </span>
              </div>
            )}
          </div>
        ) : (
          <div className="text-xs text-slate-400">Not logged in</div>
        )}

        <button
          onClick={handleLogout}
          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
          title="Sign out"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </aside>
  );
};
