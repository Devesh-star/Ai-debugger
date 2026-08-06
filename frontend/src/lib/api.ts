// src/lib/api.ts
// Typed API client for all backend calls

export function getApiBase(): string {
  if (process.env.NEXT_PUBLIC_API_URL && !process.env.NEXT_PUBLIC_API_URL.includes("localhost")) {
    return process.env.NEXT_PUBLIC_API_URL.replace(/["'\s]/g, "").replace(/\/+$/, "");
  }
  if (typeof window !== "undefined" && window.location.hostname.includes("onrender.com")) {
    return "https://ai-debugger-backend-wu5w.onrender.com";
  }
  return (process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000").replace(/["'\s]/g, "").replace(/\/+$/, "");
}

// ─── Token management ─────────────────────────────────────────────
export const tokenStore = {
  get: () => (typeof window !== "undefined" ? localStorage.getItem("jwt_token") : null),
  set: (token: string) => localStorage.setItem("jwt_token", token),
  clear: () => localStorage.removeItem("jwt_token"),
};

// ─── Base fetch with auth ─────────────────────────────────────────
async function apiFetch<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = tokenStore.get();
  const apiBase = getApiBase();

  const response = await fetch(`${apiBase}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: "Network error" }));
    throw new Error(error.error || `HTTP ${response.status}`);
  }

  return response.json();
}

// ─── Auth ─────────────────────────────────────────────────────────
export const authApi = {
  getLoginUrl: () =>
    `${getApiBase()}/api/auth/github`,

  getMe: () =>
    apiFetch<User>("/api/auth/me"),

  logout: () =>
    apiFetch<void>("/api/auth/logout", { method: "POST" }),
};

// ─── Repositories ─────────────────────────────────────────────────
export const repoApi = {
  listGitHub: () =>
    apiFetch<GitHubRepo[]>("/api/repos/github"),

  listIndexed: () =>
    apiFetch<Repository[]>("/api/repos"),

  addRepo: (data: AddRepoPayload) =>
    apiFetch<{ repo: Repository; job: IndexingJob }>("/api/repos", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  getStatus: (repoId: string) =>
    apiFetch<Repository & { indexingJobs: IndexingJob[] }>(`/api/repos/${repoId}/status`),

  reindex: (repoId: string) =>
    apiFetch<{ message: string; jobId: string }>(`/api/repos/${repoId}/reindex`, {
      method: "POST",
    }),
};

// ─── Debug Sessions ───────────────────────────────────────────────
export const debugApi = {
  submit: (data: SubmitDebugPayload) =>
    apiFetch<{ sessionId: string; status: string }>("/api/debug", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  getSession: (sessionId: string) =>
    apiFetch<DebugSession>(`/api/debug/${sessionId}`),

  listSessions: () =>
    apiFetch<DebugSession[]>("/api/debug"),

  deleteSession: (sessionId: string) =>
    apiFetch<void>(`/api/debug/${sessionId}`, { method: "DELETE" }),
};

// ─── Pull Requests ────────────────────────────────────────────────
export const prApi = {
  create: (sessionId: string) =>
    apiFetch<{ prUrl: string; prNumber: number; branchName: string }>("/api/pr/create", {
      method: "POST",
      body: JSON.stringify({ sessionId }),
    }),
};

// ─── Types ────────────────────────────────────────────────────────
export interface User {
  id: string;
  login: string;
  email?: string;
  avatarUrl?: string;
}

export interface GitHubRepo {
  id: number;
  fullName: string;
  name: string;
  owner: string;
  isPrivate: boolean;
  defaultBranch: string;
  language?: string;
  description?: string;
}

export interface Repository {
  id: string;
  fullName: string;
  name: string;
  owner: string;
  indexed: boolean;
  indexedAt?: string;
  indexingJobs?: IndexingJob[];
}

export interface IndexingJob {
  id: string;
  status: "PENDING" | "RUNNING" | "COMPLETED" | "FAILED";
  totalFiles?: number;
  indexedFiles?: number;
  errorMessage?: string;
}

export interface DebugSession {
  id: string;
  errorMessage: string;
  status: "PENDING" | "ANALYZING" | "COMPLETED" | "FAILED" | "PR_CREATED";
  rootCause?: string;
  explanation?: string;
  suggestedFix?: string;
  patch?: string;
  prUrl?: string;
  prNumber?: number;
  branchName?: string;
  createdAt: string;
  repository?: { fullName: string; name: string };
}

export interface AddRepoPayload {
  githubId: number;
  fullName: string;
  name: string;
  owner: string;
  defaultBranch: string;
  isPrivate: boolean;
}

export interface SubmitDebugPayload {
  repositoryId: string;
  errorMessage: string;
  githubIssueUrl?: string;
  additionalContext?: string;
}
