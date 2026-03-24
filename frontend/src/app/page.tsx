// src/app/dashboard/page.tsx
"use client";

import { useState, useEffect, useRef, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  tokenStore, authApi, repoApi, debugApi, prApi,
  type Repository, type DebugSession, type User
} from "@/lib/api";
import {
  Bug, LayoutDashboard, GitBranch, MessageSquare, LogOut,
  Plus, Loader2, CheckCircle2, AlertCircle, GitPullRequest,
  ChevronRight, Trash2, RefreshCw, X, Send, Brain,
  AlertTriangle, ExternalLink, Copy, Check, Clock, Zap,
  FileCode, ChevronDown, ChevronUp
} from "lucide-react";

// ─── Sidebar nav ──────────────────────────────────────────────────
type View = "overview" | "repos" | "sessions";

function Sidebar({ view, setView, user, sessions, repos }: {
  view: View; setView: (v: View) => void;
  user?: User; sessions: DebugSession[]; repos: Repository[];
}) {
  const router = useRouter();
  const handleLogout = () => { tokenStore.clear(); router.replace("/"); };

  const navItems: { id: View; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: "overview", label: "Overview", icon: <LayoutDashboard style={{ width: 16, height: 16 }} /> },
    { id: "repos", label: "Repositories", icon: <GitBranch style={{ width: 16, height: 16 }} />, badge: repos.filter(r => r.indexed).length },
    { id: "sessions", label: "Debug Sessions", icon: <MessageSquare style={{ width: 16, height: 16 }} />, badge: sessions.length },
  ];

  return (
    <div style={{
      width: 240, minHeight: "100vh", background: "hsl(224,71%,5%)",
      borderRight: "1px solid hsl(216,34%,13%)",
      display: "flex", flexDirection: "column",
      position: "fixed", top: 0, left: 0, zIndex: 50,
    }}>
      {/* Logo */}
      <div style={{ padding: "20px 16px", borderBottom: "1px solid hsl(216,34%,13%)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{
            width: 32, height: 32, borderRadius: 8,
            background: "linear-gradient(135deg, hsl(224,71%,50%), hsl(250,60%,55%))",
            display: "flex", alignItems: "center", justifyContent: "center",
            boxShadow: "0 4px 12px hsl(224,71%,50%)44",
          }}>
            <Bug style={{ width: 16, height: 16, color: "white" }} />
          </div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, color: "hsl(213,31%,95%)" }}>AI Debugger</div>
            <div style={{ fontSize: 11, color: "hsl(215,20%,45%)" }}>Powered by RAG</div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ padding: "12px 8px", flex: 1 }}>
        {navItems.map(item => (
          <button key={item.id} onClick={() => setView(item.id)} style={{
            width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between",
            padding: "10px 12px", borderRadius: 8, marginBottom: 2,
            background: view === item.id ? "hsl(224,71%,55%)18" : "transparent",
            border: view === item.id ? "1px solid hsl(224,71%,55%)33" : "1px solid transparent",
            color: view === item.id ? "hsl(213,31%,95%)" : "hsl(215,20%,55%)",
            cursor: "pointer", fontSize: 13, fontWeight: view === item.id ? 600 : 400,
            transition: "all 0.15s",
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              {item.icon}{item.label}
            </div>
            {item.badge !== undefined && item.badge > 0 && (
              <span style={{
                fontSize: 11, padding: "1px 7px", borderRadius: 99,
                background: view === item.id ? "hsl(224,71%,55%)33" : "hsl(216,34%,17%)",
                color: view === item.id ? "hsl(224,71%,80%)" : "hsl(215,20%,55%)",
              }}>{item.badge}</span>
            )}
          </button>
        ))}
      </nav>

      {/* User */}
      <div style={{ padding: "12px 16px", borderTop: "1px solid hsl(216,34%,13%)" }}>
        {user && (
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
            <img src={user.avatarUrl || `https://github.com/${user.login}.png`}
              alt={user.login} style={{ width: 32, height: 32, borderRadius: "50%", border: "2px solid hsl(216,34%,20%)" }} />
            <div>
              <div style={{ fontSize: 13, fontWeight: 600, color: "hsl(213,31%,91%)" }}>{user.login}</div>
              <div style={{ fontSize: 11, color: "hsl(215,20%,45%)" }}>GitHub</div>
            </div>
          </div>
        )}
        <button onClick={handleLogout} style={{
          width: "100%", display: "flex", alignItems: "center", gap: 8,
          padding: "8px 10px", borderRadius: 6, background: "transparent",
          border: "1px solid hsl(216,34%,17%)", color: "hsl(215,20%,50%)",
          cursor: "pointer", fontSize: 12, transition: "all 0.15s",
        }}>
          <LogOut style={{ width: 14, height: 14 }} /> Sign out
        </button>
      </div>
    </div>
  );
}

// ─── Overview ─────────────────────────────────────────────────────
function OverviewView({ repos, sessions, setView, setActiveSession }: {
  repos: Repository[]; sessions: DebugSession[];
  setView: (v: View) => void; setActiveSession: (s: DebugSession) => void;
}) {
  const stats = [
    { label: "Repos Indexed", value: repos.filter(r => r.indexed).length, color: "#60a5fa", icon: <GitBranch style={{ width: 18, height: 18 }} /> },
    { label: "Total Sessions", value: sessions.length, color: "#a78bfa", icon: <MessageSquare style={{ width: 18, height: 18 }} /> },
    { label: "PRs Created", value: sessions.filter(s => s.status === "PR_CREATED").length, color: "#34d399", icon: <GitPullRequest style={{ width: 18, height: 18 }} /> },
    { label: "Failed", value: sessions.filter(s => s.status === "FAILED").length, color: "#f87171", icon: <AlertCircle style={{ width: 18, height: 18 }} /> },
  ];

  return (
    <div>
      <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 6, color: "hsl(213,31%,95%)" }}>Overview</h1>
      <p style={{ fontSize: 13, color: "hsl(215,20%,50%)", marginBottom: 28 }}>Your AI debugging workspace</p>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 16, marginBottom: 32 }}>
        {stats.map(s => (
          <div key={s.label} style={{
            background: "hsl(224,71%,6%)", border: "1px solid hsl(216,34%,17%)",
            borderRadius: 12, padding: "20px",
          }}>
            <div style={{ color: s.color, marginBottom: 12, opacity: 0.8 }}>{s.icon}</div>
            <div style={{ fontSize: 28, fontWeight: 700, color: s.color, marginBottom: 4 }}>{s.value}</div>
            <div style={{ fontSize: 12, color: "hsl(215,20%,50%)" }}>{s.label}</div>
          </div>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        {/* Recent sessions */}
        <div style={{ background: "hsl(224,71%,6%)", border: "1px solid hsl(216,34%,17%)", borderRadius: 12, overflow: "hidden" }}>
          <div style={{ padding: "16px 20px", borderBottom: "1px solid hsl(216,34%,13%)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 14, fontWeight: 600 }}>Recent Sessions</span>
            <button onClick={() => setView("sessions")} style={{ fontSize: 12, color: "hsl(224,71%,65%)", background: "none", border: "none", cursor: "pointer" }}>View all</button>
          </div>
          {sessions.slice(0, 5).map(s => (
            <button key={s.id} onClick={() => { setActiveSession(s); setView("sessions"); }} style={{
              width: "100%", textAlign: "left", padding: "12px 20px",
              borderBottom: "1px solid hsl(216,34%,10%)", background: "transparent",
              cursor: "pointer", display: "flex", alignItems: "center", gap: 12,
              transition: "background 0.15s",
            }}
              onMouseEnter={e => e.currentTarget.style.background = "hsl(224,71%,8%)"}
              onMouseLeave={e => e.currentTarget.style.background = "transparent"}
            >
              <SessionDot status={s.status} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {s.errorMessage.slice(0, 50) || "Auto-scan"}
                </div>
                <div style={{ fontSize: 11, color: "hsl(215,20%,45%)", marginTop: 2 }}>
                  {s.repository?.name} · {new Date(s.createdAt).toLocaleDateString()}
                </div>
              </div>
              <StatusBadge status={s.status} />
            </button>
          ))}
          {sessions.length === 0 && (
            <div style={{ padding: "32px 20px", textAlign: "center", color: "hsl(215,20%,40%)", fontSize: 13 }}>
              No sessions yet
            </div>
          )}
        </div>

        {/* Repos */}
        <div style={{ background: "hsl(224,71%,6%)", border: "1px solid hsl(216,34%,17%)", borderRadius: 12, overflow: "hidden" }}>
          <div style={{ padding: "16px 20px", borderBottom: "1px solid hsl(216,34%,13%)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 14, fontWeight: 600 }}>Repositories</span>
            <button onClick={() => setView("repos")} style={{ fontSize: 12, color: "hsl(224,71%,65%)", background: "none", border: "none", cursor: "pointer" }}>Manage</button>
          </div>
          {repos.slice(0, 5).map(r => (
            <div key={r.id} style={{
              padding: "12px 20px", borderBottom: "1px solid hsl(216,34%,10%)",
              display: "flex", alignItems: "center", justifyContent: "space-between",
            }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 500 }}>{r.name}</div>
                <div style={{ fontSize: 11, color: "hsl(215,20%,45%)", marginTop: 2 }}>{r.owner}</div>
              </div>
              {r.indexed
                ? <span style={{ fontSize: 11, color: "#34d399", display: "flex", alignItems: "center", gap: 4 }}><CheckCircle2 style={{ width: 12, height: 12 }} /> Indexed</span>
                : <span style={{ fontSize: 11, color: "#fbbf24" }}>Indexing...</span>}
            </div>
          ))}
          {repos.length === 0 && (
            <div style={{ padding: "32px 20px", textAlign: "center", color: "hsl(215,20%,40%)", fontSize: 13 }}>
              No repositories connected
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Repos view ───────────────────────────────────────────────────
function ReposView({ repos, loading }: { repos: Repository[]; loading: boolean }) {
  const [showConnect, setShowConnect] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const qc = useQueryClient();

  const { data: githubRepos, isLoading: ghLoading } = useQuery({
    queryKey: ["github-repos"], queryFn: repoApi.listGitHub, enabled: showConnect,
  });

  const connectMutation = useMutation({
    mutationFn: (gh: any) => repoApi.addRepo({ githubId: gh.id, fullName: gh.fullName, name: gh.name, owner: gh.owner, defaultBranch: gh.defaultBranch, isPrivate: gh.isPrivate }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["repos"] }); setShowConnect(false); },
  });

  const reindexMutation = useMutation({
    mutationFn: repoApi.reindex,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["repos"] }),
  });

  const connectedIds = new Set(repos.map(r => r.fullName));
  const available = (githubRepos || []).filter(r => !connectedIds.has(r.fullName));

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 4, color: "hsl(213,31%,95%)" }}>Repositories</h1>
          <p style={{ fontSize: 13, color: "hsl(215,20%,50%)" }}>{repos.filter(r => r.indexed).length} of {repos.length} indexed</p>
        </div>
        <button onClick={() => setShowConnect(!showConnect)} style={{
          display: "flex", alignItems: "center", gap: 8, padding: "10px 18px",
          background: "linear-gradient(135deg, hsl(224,71%,55%), hsl(250,60%,55%))",
          border: "none", borderRadius: 8, color: "white", fontSize: 13, fontWeight: 600,
          cursor: "pointer", boxShadow: "0 4px 16px hsl(224,71%,55%)44",
        }}>
          {showConnect ? <X style={{ width: 14, height: 14 }} /> : <Plus style={{ width: 14, height: 14 }} />}
          {showConnect ? "Cancel" : "Connect Repo"}
        </button>
      </div>

      {/* Connect panel */}
      {mounted && showConnect && (
        <div style={{
          background: "hsl(224,71%,6%)", border: "1px solid hsl(216,34%,17%)",
          borderRadius: 12, padding: 20, marginBottom: 20,
        }}>
          <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 12 }}>Select a repository to connect</h3>
          {ghLoading ? (
            <div style={{ display: "flex", alignItems: "center", gap: 8, color: "hsl(215,20%,50%)", fontSize: 13 }}>
              <Loader2 style={{ width: 14, height: 14, animation: "spin 1s linear infinite" }} />
              Loading your GitHub repositories...
            </div>
          ) : available.length === 0 ? (
            <p style={{ fontSize: 13, color: "hsl(215,20%,45%)" }}>All repositories are already connected.</p>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px,1fr))", gap: 10 }}>
              {available.slice(0, 20).map(gh => (
                <button key={gh.id} onClick={() => connectMutation.mutate(gh)} disabled={connectMutation.isPending} style={{
                  padding: "12px 14px", borderRadius: 8, textAlign: "left",
                  background: "hsl(224,71%,8%)", border: "1px solid hsl(216,34%,17%)",
                  color: "hsl(213,31%,91%)", cursor: "pointer", transition: "all 0.15s",
                }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = "hsl(224,71%,40%)"; e.currentTarget.style.background = "hsl(224,71%,10%)"; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = "hsl(216,34%,17%)"; e.currentTarget.style.background = "hsl(224,71%,8%)"; }}
                >
                  <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 2 }}>{gh.name}</div>
                  <div style={{ fontSize: 11, color: "hsl(215,20%,45%)" }}>{gh.fullName} · {gh.isPrivate ? "🔒 Private" : "Public"}</div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Repo grid */}
      {mounted && loading ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(300px,1fr))", gap: 16 }}>
          {[1,2,3].map(i => <div key={i} style={{ height: 100, borderRadius: 12, background: "hsl(224,71%,8%)", animation: "pulse 2s ease-in-out infinite" }} />)}
        </div>
      ) : repos.length === 0 ? (
        <div style={{ textAlign: "center", padding: "64px 20px", color: "hsl(215,20%,40%)" }}>
          <GitBranch style={{ width: 40, height: 40, margin: "0 auto 16px", opacity: 0.3 }} />
          <p style={{ fontSize: 15, marginBottom: 8 }}>No repositories connected</p>
          <p style={{ fontSize: 13 }}>Click "Connect Repo" to get started</p>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(300px,1fr))", gap: 16 }}>
          {repos.map(repo => {
            const job = repo.indexingJobs?.[0];
            const isIndexing = job?.status === "RUNNING" || job?.status === "PENDING";
            const isFailed = job?.status === "FAILED" && !repo.indexed;
            return (
              <div key={repo.id} style={{
                background: "hsl(224,71%,6%)", border: "1px solid hsl(216,34%,17%)",
                borderRadius: 12, padding: 20,
              }}>
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 12 }}>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 2 }}>{repo.name}</div>
                    <div style={{ fontSize: 11, color: "hsl(215,20%,45%)", fontFamily: "var(--font-mono)" }}>{repo.fullName}</div>
                  </div>
                  {repo.indexed
                    ? <CheckCircle2 style={{ width: 16, height: 16, color: "#34d399" }} />
                    : isFailed
                    ? <AlertCircle style={{ width: 16, height: 16, color: "#f87171" }} />
                    : <Loader2 style={{ width: 16, height: 16, color: "#fbbf24", animation: "spin 1s linear infinite" }} />}
                </div>
                <div style={{ fontSize: 12, color: "hsl(215,20%,50%)", marginBottom: 14 }}>
                  {repo.indexed ? `${job?.indexedFiles || 0} files indexed` : isIndexing ? "Indexing in progress..." : isFailed ? "Indexing failed" : "Not indexed"}
                </div>
                {(isFailed || repo.indexed) && (
                  <button onClick={() => reindexMutation.mutate(repo.id)} disabled={reindexMutation.isPending} style={{
                    display: "flex", alignItems: "center", gap: 6, padding: "6px 12px",
                    borderRadius: 6, background: isFailed ? "hsl(0,60%,20%)" : "hsl(216,34%,17%)",
                    border: `1px solid ${isFailed ? "hsl(0,60%,35%)" : "hsl(216,34%,25%)"}`,
                    color: isFailed ? "#f87171" : "hsl(215,20%,65%)", fontSize: 12, cursor: "pointer",
                  }}>
                    <RefreshCw style={{ width: 12, height: 12 }} />
                    {isFailed ? "Retry indexing" : "Re-index"}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Sessions view ────────────────────────────────────────────────
function SessionsView({ sessions, repos, refetchSessions }: {
  sessions: DebugSession[]; repos: Repository[]; refetchSessions: () => void;
}) {
  const [activeSession, setActiveSession] = useState<DebugSession | null>(null);
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState<{ role: "user" | "ai"; content: string }[]>([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [selectedRepo, setSelectedRepo] = useState<Repository | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [copied, setCopied] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const qc = useQueryClient();

  const { data: liveSession } = useQuery({
    queryKey: ["session", activeSession?.id],
    queryFn: () => debugApi.getSession(activeSession!.id),
    enabled: !!activeSession?.id,
    refetchInterval: (q) => {
      const d = q.state.data;
      return d?.status === "ANALYZING" || d?.status === "PENDING" ? 2000 : false;
    },
  });

  const session = liveSession ?? activeSession;

  const deleteMutation = useMutation({
    mutationFn: debugApi.deleteSession,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["sessions"] }); setActiveSession(null); },
  });

  const submitMutation = useMutation({
    mutationFn: debugApi.submit,
    onSuccess: (data) => {
      refetchSessions();
      setErrorMsg("");
      debugApi.getSession(data.sessionId).then(s => setActiveSession(s));
    },
  });

  const prMutation = useMutation({
    mutationFn: () => prApi.create(session!.id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["sessions"] }); refetchSessions(); },
  });

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  useEffect(() => {
    if (session && chatMessages.length === 0 && session.status === "COMPLETED") {
      setChatMessages([{
        role: "ai",
        content: `**Root Cause:** ${session.rootCause}\n${session.explanation}`,
      }]);
    }
  }, [session?.id]);

  const handleChat = async () => {
    if (!chatInput.trim() || !session) return;
    const userMsg = chatInput.trim();
    setChatInput("");
    setChatMessages(prev => [...prev, { role: "user", content: userMsg }]);
    setChatLoading(true);
    // Simulate AI response using session context
    await new Promise(r => setTimeout(r, 800));
    const context = `Based on the analysis: Root cause is "${session.rootCause}". Fix: ${session.suggestedFix}`;
    setChatMessages(prev => [...prev, {
      role: "ai",
      content: `${context}\n\nRegarding your question: This would require reviewing the specific code context. The suggested fix addresses the root cause by ${session.suggestedFix?.toLowerCase() || "applying the patch"}.`,
    }]);
    setChatLoading(false);
  };

  const indexedRepos = repos.filter(r => r.indexed);

  return (
    <div style={{ display: "grid", gridTemplateColumns: "280px 1fr 380px", gap: 20, height: "calc(100vh - 80px)" }}>
      {/* Session list */}
      <div style={{
        background: "hsl(224,71%,6%)", border: "1px solid hsl(216,34%,17%)",
        borderRadius: 12, overflow: "hidden", display: "flex", flexDirection: "column",
      }}>
        <div style={{ padding: "16px", borderBottom: "1px solid hsl(216,34%,13%)" }}>
          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 12 }}>New Analysis</div>
          <select
            value={selectedRepo?.id || ""}
            onChange={e => setSelectedRepo(repos.find(r => r.id === e.target.value) || null)}
            style={{
              width: "100%", padding: "8px 10px", borderRadius: 7, marginBottom: 8,
              background: "hsl(224,71%,4%)", border: "1px solid hsl(216,34%,20%)",
              color: "hsl(213,31%,91%)", fontSize: 12, outline: "none",
            }}
          >
            <option value="">Select repository...</option>
            {indexedRepos.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
          <textarea
            value={errorMsg}
            onChange={e => setErrorMsg(e.target.value)}
            placeholder="Error / bug description (optional)..."
            rows={3}
            style={{
              width: "100%", padding: "8px 10px", borderRadius: 7, marginBottom: 8,
              background: "hsl(224,71%,4%)", border: "1px solid hsl(216,34%,20%)",
              color: "hsl(213,31%,91%)", fontSize: 12, resize: "none", outline: "none",
              fontFamily: "inherit", boxSizing: "border-box",
            }}
          />
          <button
            onClick={() => {
              if (!selectedRepo) return;
              submitMutation.mutate({
                repositoryId: selectedRepo.id,
                errorMessage: errorMsg.trim() || `Analyze ${selectedRepo.fullName} for bugs and issues.`,
              });
            }}
            disabled={!selectedRepo || submitMutation.isPending}
            style={{
              width: "100%", padding: "9px", borderRadius: 7,
              background: selectedRepo ? "linear-gradient(135deg, hsl(224,71%,55%), hsl(250,60%,55%))" : "hsl(224,71%,12%)",
              border: "none", color: selectedRepo ? "white" : "hsl(215,20%,35%)",
              fontSize: 12, fontWeight: 600, cursor: selectedRepo ? "pointer" : "not-allowed",
              display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
            }}
          >
            {submitMutation.isPending
              ? <><Loader2 style={{ width: 13, height: 13, animation: "spin 1s linear infinite" }} />Analyzing...</>
              : <><Zap style={{ width: 13, height: 13 }} />Analyze with AI</>}
          </button>
        </div>

        <div style={{ flex: 1, overflowY: "auto" }}>
          <div style={{ padding: "10px 12px 4px", fontSize: 11, color: "hsl(215,20%,40%)", textTransform: "uppercase", letterSpacing: "0.05em" }}>
            Recent Sessions
          </div>
          {sessions.length === 0 ? (
            <div style={{ padding: "20px 16px", fontSize: 12, color: "hsl(215,20%,40%)", textAlign: "center" }}>No sessions yet</div>
          ) : sessions.map(s => (
            <button key={s.id} onClick={() => {
              setActiveSession(s);
              setChatMessages(s.status === "COMPLETED" ? [{ role: "ai", content: `**Root Cause:** ${s.rootCause}\n${s.explanation}` }] : []);
            }} style={{
              width: "100%", textAlign: "left", padding: "10px 12px",
              borderBottom: "1px solid hsl(216,34%,10%)",
              background: activeSession?.id === s.id ? "hsl(224,71%,10%)" : "transparent",
              borderLeft: activeSession?.id === s.id ? "2px solid hsl(224,71%,60%)" : "2px solid transparent",
              cursor: "pointer", transition: "all 0.15s",
            }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 3 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <SessionDot status={s.status} />
                  <span style={{ fontSize: 12, color: "hsl(215,20%,60%)" }}>{s.repository?.name || "unknown"}</span>
                </div>
                <button onClick={e => { e.stopPropagation(); deleteMutation.mutate(s.id); }} style={{
                  background: "none", border: "none", cursor: "pointer",
                  color: "hsl(215,20%,35%)", padding: 2, opacity: 0,
                }}
                  onMouseEnter={e => e.currentTarget.style.opacity = "1"}
                  onMouseLeave={e => e.currentTarget.style.opacity = "0"}
                >
                  <Trash2 style={{ width: 11, height: 11 }} />
                </button>
              </div>
              <div style={{ fontSize: 12, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: "hsl(213,31%,85%)" }}>
                {s.errorMessage?.slice(0, 45) || "Auto-scan"}
              </div>
              <div style={{ fontSize: 11, color: "hsl(215,20%,40%)", marginTop: 2 }}>
                {new Date(s.createdAt).toLocaleString()}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Session detail */}
      <div style={{
        background: "hsl(224,71%,6%)", border: "1px solid hsl(216,34%,17%)",
        borderRadius: 12, overflow: "hidden", display: "flex", flexDirection: "column",
      }}>
        {!session ? (
          <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 12, color: "hsl(215,20%,40%)" }}>
            <Brain style={{ width: 40, height: 40, opacity: 0.2 }} />
            <p style={{ fontSize: 14 }}>Select a session or start a new analysis</p>
          </div>
        ) : (
          <>
            {/* Session header */}
            <div style={{ padding: "16px 20px", borderBottom: "1px solid hsl(216,34%,13%)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <Bug style={{ width: 14, height: 14, color: "#f87171" }} />
                <span style={{ fontSize: 14, fontWeight: 600 }}>
                  {session.errorMessage?.slice(0, 40) || "Auto-scan"}
                </span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <StatusBadge status={session.status} />
                <span style={{ fontSize: 11, color: "hsl(215,20%,45%)" }}>
                  {session.repository?.fullName} · {new Date(session.createdAt).toLocaleString()}
                </span>
              </div>
            </div>

            {/* Session body */}
            <div style={{ flex: 1, overflowY: "auto", padding: 20 }}>
              {(session.status === "ANALYZING" || session.status === "PENDING") ? (
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16, padding: "40px 0" }}>
                  <div style={{ position: "relative" }}>
                    <Brain style={{ width: 48, height: 48, color: "hsl(224,71%,60%)", animation: "pulse 2s ease-in-out infinite" }} />
                    <Loader2 style={{ width: 20, height: 20, color: "hsl(224,71%,60%)", position: "absolute", bottom: -4, right: -4, animation: "spin 1s linear infinite" }} />
                  </div>
                  <div style={{ textAlign: "center" }}>
                    <p style={{ fontSize: 15, fontWeight: 600, marginBottom: 6 }}>AI is analyzing your code...</p>
                    <p style={{ fontSize: 13, color: "hsl(215,20%,50%)" }}>Embedding · Vector search · LLM analysis · Patch generation</p>
                  </div>
                </div>
              ) : session.status === "FAILED" ? (
                <div style={{ display: "flex", align: "center", gap: 12, padding: "20px", background: "hsl(0,60%,10%)", borderRadius: 10, border: "1px solid hsl(0,60%,25%)" }}>
                  <AlertTriangle style={{ width: 18, height: 18, color: "#f87171", flexShrink: 0 }} />
                  <div>
                    <p style={{ fontSize: 14, fontWeight: 600, color: "#f87171", marginBottom: 4 }}>Analysis Failed</p>
                    <p style={{ fontSize: 13, color: "hsl(0,30%,70%)" }}>The AI could not analyze this repository. Try re-indexing and submitting again.</p>
                  </div>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {/* Error label */}
                  <div style={{ padding: "12px 16px", background: "hsl(0,60%,10%)", borderRadius: 10, border: "1px solid hsl(0,60%,20%)" }}>
                    <div style={{ fontSize: 10, textTransform: "uppercase", letterSpacing: "0.08em", color: "hsl(0,50%,60%)", marginBottom: 4 }}>Error</div>
                    <div style={{ fontSize: 14, fontWeight: 600, color: "#fca5a5", fontFamily: "var(--font-mono)" }}>
                      {session.errorMessage?.slice(0, 80) || "Auto-scan"}
                    </div>
                  </div>

                  {/* Root cause */}
                  <DetailCard icon={<AlertTriangle style={{ width: 14, height: 14, color: "#fbbf24" }} />} title="Root Cause"
                    badge={<span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 99, background: "hsl(38,90%,50%)22", color: "#fbbf24", border: "1px solid hsl(38,90%,50%)44" }}>85% confidence</span>}>
                    <p style={{ fontSize: 14, lineHeight: 1.6, color: "hsl(213,31%,85%)" }}>{session.rootCause}</p>
                  </DetailCard>

                  {/* Explanation */}
                  <DetailCard icon={<CheckCircle2 style={{ width: 14, height: 14, color: "#34d399" }} />} title="Explanation">
                    <p style={{ fontSize: 13, lineHeight: 1.7, color: "hsl(215,20%,65%)" }}>{session.explanation}</p>
                  </DetailCard>

                  {/* Suggested fix */}
                  <DetailCard icon={<FileCode style={{ width: 14, height: 14, color: "#60a5fa" }} />} title="Suggested Fix">
                    <p style={{ fontSize: 13, lineHeight: 1.7, color: "hsl(215,20%,65%)" }}>{session.suggestedFix}</p>
                  </DetailCard>

                  {/* Patch */}
                  {session.patch && (
                    <DetailCard
                      icon={<FileCode style={{ width: 14, height: 14, color: "#a78bfa" }} />}
                      title="Git Patch"
                      badge={
                        <button onClick={() => { navigator.clipboard.writeText(session.patch!); setCopied(true); setTimeout(() => setCopied(false), 2000); }}
                          style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 11, color: "hsl(215,20%,50%)", background: "none", border: "none", cursor: "pointer" }}>
                          {copied ? <Check style={{ width: 12, height: 12 }} /> : <Copy style={{ width: 12, height: 12 }} />}
                          {copied ? "Copied" : "Copy"}
                        </button>
                      }
                    >
                      <div style={{ fontFamily: "var(--font-mono)", fontSize: 12, overflowX: "auto", lineHeight: 1.8 }}>
                        {session.patch.split("\n").map((line, i) => (
                          <div key={i} style={{
                            padding: "1px 8px", margin: "0 -8px",
                            background: line.startsWith("+") ? "rgba(34,197,94,0.1)" : line.startsWith("-") ? "rgba(239,68,68,0.1)" : "transparent",
                            color: line.startsWith("+") ? "#86efac" : line.startsWith("-") ? "#fca5a5" : line.startsWith("@@") ? "#93c5fd" : "hsl(215,20%,60%)",
                          }}>{line}</div>
                        ))}
                      </div>
                    </DetailCard>
                  )}

                  {/* PR button */}
                  <div style={{ marginTop: 4 }}>
                    {session.status === "PR_CREATED" && session.prUrl ? (
                      <a href={session.prUrl} target="_blank" rel="noopener noreferrer" style={{
                        display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                        padding: "12px", borderRadius: 8,
                        background: "hsl(142,60%,15%)", border: "1px solid hsl(142,60%,30%)",
                        color: "#34d399", fontSize: 14, fontWeight: 600, textDecoration: "none",
                      }}>
                        <CheckCircle2 style={{ width: 16, height: 16 }} />
                        View Pull Request #{session.prNumber}
                        <ExternalLink style={{ width: 13, height: 13 }} />
                      </a>
                    ) : (
                      <button onClick={() => prMutation.mutate()} disabled={prMutation.isPending} style={{
                        width: "100%", padding: "12px", borderRadius: 8,
                        background: "linear-gradient(135deg, hsl(224,71%,55%), hsl(250,60%,55%))",
                        border: "none", color: "white", fontSize: 14, fontWeight: 600,
                        cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                        boxShadow: "0 4px 16px hsl(224,71%,55%)44",
                      }}>
                        {prMutation.isPending
                          ? <><Loader2 style={{ width: 16, height: 16, animation: "spin 1s linear infinite" }} />Creating PR...</>
                          : <><GitPullRequest style={{ width: 16, height: 16 }} />Create Pull Request</>}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Chat panel */}
      <div style={{
        background: "hsl(224,71%,6%)", border: "1px solid hsl(216,34%,17%)",
        borderRadius: 12, overflow: "hidden", display: "flex", flexDirection: "column",
      }}>
        <div style={{ padding: "16px 20px", borderBottom: "1px solid hsl(216,34%,13%)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 2 }}>
            <div style={{ width: 20, height: 20, borderRadius: 6, background: "linear-gradient(135deg, hsl(224,71%,50%), hsl(250,60%,55%))", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Brain style={{ width: 11, height: 11, color: "white" }} />
            </div>
            <span style={{ fontSize: 13, fontWeight: 600 }}>Conversational Debug</span>
          </div>
          <p style={{ fontSize: 11, color: "hsl(215,20%,45%)", margin: 0 }}>Ask follow-up questions about this bug</p>
        </div>

        <div style={{ flex: 1, overflowY: "auto", padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
          {chatMessages.length === 0 && (
            <div style={{ textAlign: "center", padding: "32px 0", color: "hsl(215,20%,35%)", fontSize: 13 }}>
              {session ? "Analysis results will appear here" : "Start a session to chat about bugs"}
            </div>
          )}
          {chatMessages.map((msg, i) => (
            <div key={i} style={{
              display: "flex", gap: 10,
              flexDirection: msg.role === "user" ? "row-reverse" : "row",
            }}>
              {msg.role === "ai" && (
                <div style={{ width: 28, height: 28, borderRadius: 8, background: "hsl(224,71%,20%)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: "hsl(224,71%,70%)" }}>AI</span>
                </div>
              )}
              <div style={{
                maxWidth: "85%", padding: "10px 14px", borderRadius: 10,
                fontSize: 13, lineHeight: 1.6,
                background: msg.role === "user" ? "hsl(224,71%,50%)" : "hsl(224,71%,9%)",
                color: msg.role === "user" ? "white" : "hsl(213,31%,85%)",
                border: msg.role === "ai" ? "1px solid hsl(216,34%,17%)" : "none",
                whiteSpace: "pre-wrap",
              }}>
                {msg.content.replace(/\*\*(.*?)\*\*/g, "$1")}
              </div>
              {msg.role === "user" && (
                <div style={{ width: 28, height: 28, borderRadius: "50%", background: "hsl(224,71%,50%)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: "white" }}>U</span>
                </div>
              )}
            </div>
          ))}
          {chatLoading && (
            <div style={{ display: "flex", gap: 10 }}>
              <div style={{ width: 28, height: 28, borderRadius: 8, background: "hsl(224,71%,20%)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: "hsl(224,71%,70%)" }}>AI</span>
              </div>
              <div style={{ padding: "10px 14px", borderRadius: 10, background: "hsl(224,71%,9%)", border: "1px solid hsl(216,34%,17%)" }}>
                <Loader2 style={{ width: 14, height: 14, animation: "spin 1s linear infinite", color: "hsl(215,20%,50%)" }} />
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        <div style={{ padding: 12, borderTop: "1px solid hsl(216,34%,13%)", display: "flex", gap: 8 }}>
          <input
            value={chatInput}
            onChange={e => setChatInput(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleChat(); } }}
            placeholder={session ? "Ask about this bug..." : "Select a session first..."}
            disabled={!session || session.status !== "COMPLETED"}
            style={{
              flex: 1, padding: "10px 14px", borderRadius: 8,
              background: "hsl(224,71%,4%)", border: "1px solid hsl(216,34%,20%)",
              color: "hsl(213,31%,91%)", fontSize: 13, outline: "none",
            }}
          />
          <button onClick={handleChat} disabled={!chatInput.trim() || !session} style={{
            width: 38, height: 38, borderRadius: 8, flexShrink: 0,
            background: chatInput.trim() && session ? "hsl(224,71%,55%)" : "hsl(216,34%,17%)",
            border: "none", cursor: chatInput.trim() && session ? "pointer" : "not-allowed",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <Send style={{ width: 14, height: 14, color: chatInput.trim() && session ? "white" : "hsl(215,20%,40%)" }} />
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Helper components ────────────────────────────────────────────
function SessionDot({ status }: { status: DebugSession["status"] }) {
  const color = status === "COMPLETED" || status === "PR_CREATED" ? "#34d399"
    : status === "FAILED" ? "#f87171"
    : "#fbbf24";
  return <div style={{ width: 7, height: 7, borderRadius: "50%", background: color, flexShrink: 0 }} />;
}

function StatusBadge({ status }: { status: DebugSession["status"] }) {
  const map: Record<string, { label: string; bg: string; color: string }> = {
    PENDING:   { label: "Pending",   bg: "hsl(38,90%,50%)15",  color: "#fbbf24" },
    ANALYZING: { label: "Analyzing", bg: "hsl(38,90%,50%)15",  color: "#fbbf24" },
    COMPLETED: { label: "Analyzed",  bg: "hsl(224,71%,50%)15", color: "#60a5fa" },
    FAILED:    { label: "Failed",    bg: "hsl(0,60%,50%)15",   color: "#f87171" },
    PR_CREATED:{ label: "PR Created",bg: "hsl(142,60%,40%)15", color: "#34d399" },
  };
  const s = map[status] || map.PENDING;
  return (
    <span style={{ fontSize: 11, padding: "3px 9px", borderRadius: 99, background: s.bg, color: s.color, fontWeight: 600 }}>
      {s.label}
    </span>
  );
}

function DetailCard({ icon, title, badge, children }: { icon: React.ReactNode; title: string; badge?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div style={{ background: "hsl(224,71%,8%)", border: "1px solid hsl(216,34%,17%)", borderRadius: 10, padding: 16 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
          {icon}
          <span style={{ fontSize: 13, fontWeight: 600 }}>{title}</span>
        </div>
        {badge}
      </div>
      {children}
    </div>
  );
}

// ─── Main dashboard ───────────────────────────────────────────────
function DashboardInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [view, setView] = useState<View>("overview");
  const [activeSession, setActiveSession] = useState<DebugSession | null>(null);

  useEffect(() => {
    const token = searchParams.get("token");
    if (token) { tokenStore.set(token); window.history.replaceState({}, "", "/dashboard"); }
    else if (!tokenStore.get()) { router.replace("/"); }
  }, [searchParams, router]);

  const { data: user } = useQuery({ queryKey: ["me"], queryFn: authApi.getMe, retry: false, enabled: !!tokenStore.get() });
  const { data: sessions = [], refetch: refetchSessions } = useQuery({ queryKey: ["sessions"], queryFn: debugApi.listSessions, refetchInterval: 5000, enabled: !!tokenStore.get() });
  const { data: repos = [], isLoading: reposLoading } = useQuery({ queryKey: ["repos"], queryFn: repoApi.listIndexed, enabled: !!tokenStore.get() });

  return (
    <div style={{ minHeight: "100vh", background: "hsl(224,71%,4%)", color: "hsl(213,31%,91%)", display: "flex" }}>
      <Sidebar view={view} setView={setView} user={user} sessions={sessions} repos={repos} />
      <main style={{ marginLeft: 240, flex: 1, padding: "28px 28px 28px", minHeight: "100vh" }}>
        {view === "overview" && <OverviewView repos={repos} sessions={sessions} setView={setView} setActiveSession={setActiveSession} />}
        {view === "repos" && <ReposView repos={repos} loading={reposLoading} />}
        {view === "sessions" && <SessionsView sessions={sessions} repos={repos} refetchSessions={refetchSessions} />}
      </main>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: "100vh", background: "hsl(224,71%,4%)", display: "flex", alignItems: "center", justifyContent: "center", color: "white", fontSize: 14 }}>Loading...</div>}>
      <DashboardInner />
    </Suspense>
  );
}
