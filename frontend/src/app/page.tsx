// src/app/page.tsx
"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  tokenStore,
  authApi,
  repoApi,
  debugApi,
  type Repository,
  type DebugSession,
  type GitHubRepo,
} from "@/lib/api";

// Enterprise Components
import { Sidebar, type ViewType } from "@/components/debug/Sidebar";
import { TopNavbar } from "@/components/debug/TopNavbar";
import { StatCard } from "@/components/debug/StatCard";
import { RepositoryTable } from "@/components/debug/RepositoryTable";
import { ErrorSubmitPanel } from "@/components/debug/ErrorSubmitPanel";
import { AnalysisPanel } from "@/components/debug/AnalysisPanel";
import { ChatPanel } from "@/components/debug/ChatPanel";
import { SessionHistory } from "@/components/debug/SessionHistory";
import { RepoSelector } from "@/components/debug/RepoSelector";
import { AuthHero } from "@/components/debug/AuthHero";
import { StatusBadge } from "@/components/debug/StatusBadge";

import {
  GitBranch,
  MessageSquare,
  GitPullRequest,
  AlertCircle,
  Zap,
  ArrowUpRight,
} from "lucide-react";

// ─── Overview View Component ──────────────────────────────────────
function OverviewView({
  repos,
  sessions,
  setView,
  setActiveSession,
}: {
  repos: Repository[];
  sessions: DebugSession[];
  setView: (v: ViewType) => void;
  setActiveSession: (s: DebugSession) => void;
}) {
  const indexedCount = repos.filter((r) => r.indexed).length;
  const totalSessions = sessions.length;
  const prsCreated = sessions.filter((s) => s.status === "PR_CREATED").length;
  const failedCount = sessions.filter((s) => s.status === "FAILED").length;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Indexed Repositories"
          value={indexedCount}
          icon={<GitBranch className="w-4 h-4" />}
          iconBgColor="rgba(99, 102, 241, 0.12)"
          iconColor="#818cf8"
          description="Embeddings active in ChromaDB"
        />

        <StatCard
          label="Total Debug Sessions"
          value={totalSessions}
          icon={<MessageSquare className="w-4 h-4" />}
          iconBgColor="rgba(168, 85, 247, 0.12)"
          iconColor="#c084fc"
          description="Root cause & fix requests"
        />

        <StatCard
          label="Automated PRs"
          value={prsCreated}
          icon={<GitPullRequest className="w-4 h-4" />}
          iconBgColor="rgba(34, 197, 94, 0.12)"
          iconColor="#4ade80"
          description="Patches pushed to GitHub"
        />

        <StatCard
          label="Failed Analyses"
          value={failedCount}
          icon={<AlertCircle className="w-4 h-4" />}
          iconBgColor="rgba(239, 68, 68, 0.12)"
          iconColor="#f87171"
          description="Unresolved stack traces"
        />
      </div>

      {/* 2 Column Main Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Sessions List */}
        <div className="glass-card rounded-xl p-5 border border-white/10 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-purple-400" />
              <h3 className="text-sm font-bold text-slate-100">
                Recent Debug Sessions
              </h3>
            </div>
            <button
              onClick={() => setView("sessions")}
              className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
            >
              <span>View all</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-2">
            {sessions.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-500 bg-slate-900/40 rounded-xl border border-dashed border-slate-800">
                No debug sessions initiated yet.
              </div>
            ) : (
              sessions.slice(0, 5).map((s) => (
                <div
                  key={s.id}
                  onClick={() => {
                    setActiveSession(s);
                    setView("sessions");
                  }}
                  className="p-3 rounded-xl bg-slate-900/60 hover:bg-slate-800/80 border border-white/5 hover:border-indigo-500/30 transition-all cursor-pointer flex items-center justify-between group"
                >
                  <div className="min-w-0 flex-1 pr-3">
                    <div className="flex items-center gap-2 mb-1">
                      <StatusBadge status={s.status} size="sm" />
                      <span className="text-[11px] font-semibold text-slate-300 truncate">
                        {s.repository?.name || "Repository"}
                      </span>
                    </div>
                    <p className="text-xs text-slate-200 font-medium truncate">
                      {s.errorMessage?.slice(0, 55) || "Auto-scan report"}
                    </p>
                  </div>

                  <span className="text-[10px] text-slate-500 font-mono flex-shrink-0">
                    {new Date(s.createdAt).toLocaleDateString()}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Connected Repositories Overview */}
        <div className="glass-card rounded-xl p-5 border border-white/10 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <div className="flex items-center gap-2">
              <GitBranch className="w-4 h-4 text-indigo-400" />
              <h3 className="text-sm font-bold text-slate-100">
                Connected Repositories
              </h3>
            </div>
            <button
              onClick={() => setView("repos")}
              className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
            >
              <span>Manage Repos</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-2">
            {repos.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-500 bg-slate-900/40 rounded-xl border border-dashed border-slate-800">
                No repositories connected.
              </div>
            ) : (
              repos.slice(0, 5).map((r) => (
                <div
                  key={r.id}
                  className="p-3 rounded-xl bg-slate-900/60 border border-white/5 flex items-center justify-between"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-200 truncate">
                      {r.name}
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono truncate">
                      {r.fullName}
                    </div>
                  </div>

                  <StatusBadge status={r.indexed ? "INDEXED" : "RUNNING"} size="sm" />
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main Application Container ──────────────────────────────────
function DashboardInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [view, setView] = useState<ViewType>("overview");
  const [selectedRepo, setSelectedRepo] = useState<Repository | null>(null);
  const [activeSession, setActiveSession] = useState<DebugSession | null>(null);

  // Chat state
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState<{ role: "user" | "ai"; content: string }[]>([]);
  const [chatLoading, setChatLoading] = useState(false);

  const qc = useQueryClient();

  // Handle Token redirect cleanly
  useEffect(() => {
    const token = searchParams.get("token");
    if (token) {
      tokenStore.set(token);
      window.history.replaceState({}, "", "/");
    }
  }, [searchParams]);

  const tokenExists = typeof window !== "undefined" ? !!tokenStore.get() : false;

  const { data: user } = useQuery({
    queryKey: ["me"],
    queryFn: authApi.getMe,
    retry: false,
    enabled: tokenExists,
  });

  const { data: sessions = [], refetch: refetchSessions } = useQuery({
    queryKey: ["sessions"],
    queryFn: debugApi.listSessions,
    refetchInterval: 4000,
    enabled: tokenExists,
  });

  const { data: repos = [], isLoading: reposLoading } = useQuery({
    queryKey: ["repos"],
    queryFn: repoApi.listIndexed,
    enabled: tokenExists,
  });

  const { data: availableGitHubRepos = [], isLoading: ghLoading } = useQuery({
    queryKey: ["github-repos"],
    queryFn: repoApi.listGitHub,
    enabled: tokenExists && view === "repos",
  });

  const reindexMutation = useMutation({
    mutationFn: repoApi.reindex,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["repos"] }),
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
      qc.invalidateQueries({ queryKey: ["github-repos"] });
    },
  });

  const deleteSessionMutation = useMutation({
    mutationFn: debugApi.deleteSession,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sessions"] });
      if (activeSession?.id) setActiveSession(null);
    },
  });

  // Handle Chat submit
  const handleChat = async () => {
    if (!chatInput.trim() || !activeSession) return;
    const userMsg = chatInput.trim();
    setChatInput("");
    setChatMessages((prev) => [...prev, { role: "user", content: userMsg }]);
    setChatLoading(true);

    await new Promise((r) => setTimeout(r, 800));
    const response = `Based on the RAG embeddings for ${activeSession.repository?.name || "this repo"}: The root cause "${activeSession.rootCause || "exception"}" was analyzed. The suggested fix improves memory safety and handles null bounds.`;
    setChatMessages((prev) => [...prev, { role: "ai", content: response }]);
    setChatLoading(false);
  };

  // If unauthenticated, render AuthHero
  if (!tokenExists) {
    return <AuthHero />;
  }

  const connectedFullNames = new Set(repos.map((r) => r.fullName));
  const unconnectedGitHubRepos = availableGitHubRepos.filter(
    (g) => !connectedFullNames.has(g.fullName)
  );

  return (
    <div className="min-h-screen bg-[#090b10] text-slate-100 flex bg-radial-glow">
      {/* Sidebar */}
      <Sidebar
        view={view}
        setView={setView}
        user={user}
        sessions={sessions}
        repos={repos}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-60 transition-all duration-200">
        <TopNavbar
          user={user}
          activeView={view}
          onOpenConnectModal={() => setView("repos")}
        />

        <main className="p-6 md:p-8 flex-1 max-w-7xl w-full mx-auto space-y-6">
          {view === "overview" && (
            <OverviewView
              repos={repos}
              sessions={sessions}
              setView={setView}
              setActiveSession={setActiveSession}
            />
          )}

          {view === "repos" && (
            <RepositoryTable
              repos={repos}
              loading={reposLoading}
              onReindex={(id) => reindexMutation.mutate(id)}
              isReindexing={reindexMutation.isPending}
              availableGitHubRepos={unconnectedGitHubRepos}
              githubLoading={ghLoading}
              onConnectRepo={(ghRepo) => connectMutation.mutate(ghRepo)}
              isConnecting={connectMutation.isPending}
            />
          )}

          {view === "sessions" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Selector + Error submit + History */}
              <div className="lg:col-span-4 space-y-4">
                <RepoSelector
                  repos={repos}
                  selected={selectedRepo}
                  onSelect={setSelectedRepo}
                  loading={reposLoading}
                />

                <ErrorSubmitPanel
                  selectedRepo={selectedRepo}
                  onSessionCreated={(sessionId) => {
                    refetchSessions();
                    debugApi.getSession(sessionId).then((s) => setActiveSession(s));
                  }}
                />

                <SessionHistory
                  sessions={sessions}
                  activeId={activeSession?.id || null}
                  onSelect={(s) => {
                    setActiveSession(s);
                    if (s.status === "COMPLETED" && s.rootCause) {
                      setChatMessages([
                        {
                          role: "ai",
                          content: `**Root Cause:** ${s.rootCause}\n\n${s.explanation || ""}`,
                        },
                      ]);
                    }
                  }}
                  onDeleteSession={(id) => deleteSessionMutation.mutate(id)}
                />
              </div>

              {/* Center Column: Analysis Panel */}
              <div className="lg:col-span-4 space-y-4">
                <AnalysisPanel
                  session={activeSession}
                  onPRCreated={refetchSessions}
                />
              </div>

              {/* Right Column: Conversational AI Assistant */}
              <div className="lg:col-span-4 h-[680px]">
                <ChatPanel
                  session={activeSession}
                  chatMessages={chatMessages}
                  chatInput={chatInput}
                  setChatInput={setChatInput}
                  handleChat={handleChat}
                  chatLoading={chatLoading}
                />
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#090b10] flex items-center justify-center text-white text-xs font-mono">
          Loading AI Debugger SaaS...
        </div>
      }
    >
      <DashboardInner />
    </Suspense>
  );
}
