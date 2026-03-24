// src/app/dashboard/page.tsx
"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";

import { tokenStore, authApi, repoApi, debugApi, type Repository, type DebugSession } from "@/lib/api";
import { Navbar } from "@/components/debug/Navbar";
import { RepoSelector } from "@/components/debug/RepoSelector";
import { ErrorSubmitPanel } from "@/components/debug/ErrorSubmitPanel";
import { AnalysisPanel } from "@/components/debug/AnalysisPanel";
import { SessionHistory } from "@/components/debug/SessionHistory";
import { GitBranch, Clock, CheckCircle2, AlertCircle } from "lucide-react";

// Inner component that uses useSearchParams (must be inside Suspense)
function DashboardInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [selectedRepo, setSelectedRepo] = useState<Repository | null>(null);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);

  // ── Handle token from OAuth redirect (/dashboard?token=xxx) ──
  useEffect(() => {
    const token = searchParams.get("token");
    if (token) {
      tokenStore.set(token);
      // Remove token from URL cleanly
      window.history.replaceState({}, "", "/dashboard");
    } else if (!tokenStore.get()) {
      router.replace("/");
    }
  }, [searchParams, router]);

  const { data: user } = useQuery({
    queryKey: ["me"],
    queryFn: authApi.getMe,
    retry: false,
    enabled: !!tokenStore.get(),
  });

  const { data: sessions = [], refetch: refetchSessions } = useQuery({
    queryKey: ["sessions"],
    queryFn: debugApi.listSessions,
    refetchInterval: 5000,
    enabled: !!tokenStore.get(),
  });

  const { data: repos = [], isLoading: reposLoading } = useQuery({
    queryKey: ["repos"],
    queryFn: repoApi.listIndexed,
    enabled: !!tokenStore.get(),
  });

  const { data: activeSession } = useQuery({
    queryKey: ["session", activeSessionId],
    queryFn: () => debugApi.getSession(activeSessionId!),
    enabled: !!activeSessionId,
    refetchInterval: (query) => {
      const data = query.state.data;
      return data?.status === "ANALYZING" || data?.status === "PENDING" ? 3000 : false;
    },
  });

  const handleSessionCreated = (sessionId: string) => {
    setActiveSessionId(sessionId);
    refetchSessions();
  };

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "hsl(224,71%,4%)", color: "hsl(213,31%,91%)", display: "flex", flexDirection: "column" }}>
      <Navbar user={user} />

      <main style={{ flex: 1, maxWidth: "1400px", margin: "0 auto", padding: "24px 16px", width: "100%" }}>
        {/* Stat cards */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "16px", marginBottom: "24px" }}>
          <StatCard label="Repos indexed"  value={repos.filter(r => r.indexed).length} color="#60a5fa" />
          <StatCard label="Total sessions" value={sessions.length}                      color="#a78bfa" />
          <StatCard label="PRs created"    value={sessions.filter(s => s.status === "PR_CREATED").length} color="#34d399" />
          <StatCard label="Failed"         value={sessions.filter(s => s.status === "FAILED").length}     color="#f87171" />
        </div>

        {/* 3-column layout */}
        <div style={{ display: "grid", gridTemplateColumns: "260px 1fr 1.4fr", gap: "20px", alignItems: "start" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <RepoSelector repos={repos} selected={selectedRepo} onSelect={setSelectedRepo} loading={reposLoading} />
            <SessionHistory sessions={sessions} activeId={activeSessionId} onSelect={(s) => setActiveSessionId(s.id)} />
          </div>
          <ErrorSubmitPanel selectedRepo={selectedRepo} onSessionCreated={handleSessionCreated} />
          <AnalysisPanel session={activeSession ?? null} onPRCreated={refetchSessions} />
        </div>
      </main>
    </div>
  );
}

function StatCard({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div style={{ background: "hsl(224,71%,6%)", border: "1px solid hsl(216,34%,17%)", borderRadius: "8px", padding: "16px" }}>
      <div style={{ fontSize: "12px", color: "hsl(215,20%,55%)", marginBottom: "8px" }}>{label}</div>
      <div style={{ fontSize: "24px", fontWeight: 700, color }}>{value}</div>
    </div>
  );
}

// Wrap in Suspense — required by Next.js for useSearchParams
export default function DashboardPage() {
  return (
    <Suspense fallback={
      <div style={{ minHeight: "100vh", background: "hsl(224,71%,4%)", display: "flex", alignItems: "center", justifyContent: "center", color: "white" }}>
        Loading...
      </div>
    }>
      <DashboardInner />
    </Suspense>
  );
}
