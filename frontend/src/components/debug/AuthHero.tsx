// src/components/debug/AuthHero.tsx
"use client";

import React from "react";
import { Bug, Github, ArrowRight, Database, Cpu, GitPullRequest } from "lucide-react";
import { authApi } from "@/lib/api";

export const AuthHero: React.FC = () => {
  const handleGithubLogin = () => {
    window.location.href = authApi.getLoginUrl();
  };

  return (
    <div className="min-h-screen bg-[#090b10] text-slate-100 flex flex-col justify-between p-6 relative">
      {/* Header Bar */}
      <header className="max-w-7xl w-full mx-auto flex items-center justify-between z-10 py-4 border-b border-white/5">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
            <Bug className="w-5 h-5" />
          </div>
          <div>
            <span className="font-extrabold text-base tracking-tight text-white">
              AI Debugger
            </span>
          </div>
        </div>

        <button
          onClick={handleGithubLogin}
          className="btn-primary-glow px-4 py-2 rounded-xl text-xs font-bold text-white flex items-center gap-2"
        >
          <Github className="w-4 h-4" />
          <span>Sign In</span>
        </button>
      </header>

      {/* Main Hero Body */}
      <main className="max-w-3xl w-full mx-auto my-auto text-center z-10 py-12 space-y-6">
        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-100 leading-tight">
          Autonomous AI Debugging & Automated PR Creation
        </h1>

        <p className="text-sm sm:text-base text-slate-400 max-w-xl mx-auto leading-relaxed">
          Index codebase vector embeddings into ChromaDB, diagnose exception stack traces with LLM reasoning, and automatically generate GitHub Pull Requests.
        </p>

        {/* Action Button */}
        <div className="flex items-center justify-center pt-2">
          <button
            onClick={handleGithubLogin}
            className="btn-primary-glow px-8 py-3.5 rounded-xl text-xs font-bold text-white flex items-center gap-2.5 shadow-lg shadow-indigo-500/20 group"
          >
            <Github className="w-4 h-4" />
            <span>Continue with GitHub</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>

        {/* Feature Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-8 text-left">
          <div className="glass-card rounded-xl p-4 border border-white/10 space-y-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
              <Database className="w-4 h-4" />
            </div>
            <h3 className="text-xs font-bold text-slate-200">Vector Embeddings</h3>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Stores codebase AST and embeddings into ChromaDB for fast vector search.
            </p>
          </div>

          <div className="glass-card rounded-xl p-4 border border-white/10 space-y-2">
            <div className="w-8 h-8 rounded-lg bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
              <Cpu className="w-4 h-4" />
            </div>
            <h3 className="text-xs font-bold text-slate-200">Root Cause Analysis</h3>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              FastAPI engine analyzes stack traces and generates unified git diff patches.
            </p>
          </div>

          <div className="glass-card rounded-xl p-4 border border-white/10 space-y-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <GitPullRequest className="w-4 h-4" />
            </div>
            <h3 className="text-xs font-bold text-slate-200">Automated PR Fixes</h3>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              One-click creates git branches and submits Pull Requests to GitHub.
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="max-w-7xl w-full mx-auto flex items-center justify-between text-xs text-slate-500 z-10 pt-6 border-t border-white/5">
        <span>© 2026 AI Debugger Platform</span>
        <span>GitHub OAuth Protected</span>
      </footer>
    </div>
  );
};
