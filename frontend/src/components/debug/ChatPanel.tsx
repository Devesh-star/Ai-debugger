// src/components/debug/ChatPanel.tsx
"use client";

import React, { useRef, useEffect } from "react";
import { Brain, Send, Loader2, Sparkles, User as UserIcon, MessageSquare } from "lucide-react";
import { type DebugSession } from "@/lib/api";

interface ChatMessage {
  role: "user" | "ai";
  content: string;
}

interface ChatPanelProps {
  session: DebugSession | null;
  chatMessages: ChatMessage[];
  chatInput: string;
  setChatInput: (val: string) => void;
  handleChat: () => void;
  chatLoading: boolean;
}

export const ChatPanel: React.FC<ChatPanelProps> = ({
  session,
  chatMessages,
  chatInput,
  setChatInput,
  handleChat,
  chatLoading,
}) => {
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages, chatLoading]);

  const promptSuggestions = [
    "How does this fix prevent recursion?",
    "Can you explain line 14 in detail?",
    "What edge cases should we test for?",
  ];

  return (
    <div className="glass-card rounded-2xl overflow-hidden border border-white/10 flex flex-col h-full">
      {/* Header */}
      <div className="p-4 bg-slate-900/80 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/20">
            <Brain className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
              <span>Conversational AI Assistant</span>
              <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded bg-indigo-500/20 text-indigo-300">
                GPT-4o
              </span>
            </h2>
            <p className="text-[10px] text-slate-400">
              Interactive RAG context Q&A for this repository
            </p>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 p-4 overflow-y-auto space-y-3.5 max-h-[500px]">
        {chatMessages.length === 0 ? (
          <div className="text-center py-10 px-4 space-y-3">
            <MessageSquare className="w-8 h-8 text-slate-600 mx-auto opacity-50" />
            <p className="text-xs text-slate-400">
              {session
                ? "Ask any question regarding this bug analysis or generated patch."
                : "Select or start a debug session to chat with the AI agent."}
            </p>

            {session && session.status === "COMPLETED" && (
              <div className="pt-2 space-y-1.5">
                <p className="text-[11px] text-slate-500 font-medium">Suggested questions:</p>
                <div className="flex flex-col gap-1.5">
                  {promptSuggestions.map((sug, i) => (
                    <button
                      key={i}
                      onClick={() => {
                        setChatInput(sug);
                      }}
                      className="text-[11px] text-indigo-300 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/20 px-3 py-1.5 rounded-lg text-left transition-colors"
                    >
                      "{sug}"
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          chatMessages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex gap-2.5 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              {msg.role === "ai" && (
                <div className="w-7 h-7 rounded-lg bg-indigo-600/30 border border-indigo-500/30 flex items-center justify-center text-indigo-300 text-xs font-bold flex-shrink-0">
                  AI
                </div>
              )}

              <div
                className={`max-w-[85%] p-3 rounded-2xl text-xs leading-relaxed ${
                  msg.role === "user"
                    ? "bg-indigo-600 text-white rounded-tr-none shadow-md shadow-indigo-600/20"
                    : "bg-slate-900/90 text-slate-200 border border-white/10 rounded-tl-none font-sans"
                }`}
              >
                <p className="whitespace-pre-wrap">{msg.content}</p>
              </div>

              {msg.role === "user" && (
                <div className="w-7 h-7 rounded-full bg-slate-800 border border-white/10 flex items-center justify-center text-slate-300 text-xs font-bold flex-shrink-0">
                  <UserIcon className="w-3.5 h-3.5" />
                </div>
              )}
            </div>
          ))
        )}

        {chatLoading && (
          <div className="flex gap-2.5 items-center">
            <div className="w-7 h-7 rounded-lg bg-indigo-600/30 border border-indigo-500/30 flex items-center justify-center text-indigo-300 text-xs font-bold">
              AI
            </div>
            <div className="px-3 py-2 rounded-xl bg-slate-900/90 border border-white/10 flex items-center gap-2 text-xs text-slate-400">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-400" />
              <span>Thinking...</span>
            </div>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Input */}
      <div className="p-3 bg-slate-900/80 border-t border-white/10 flex gap-2">
        <input
          type="text"
          value={chatInput}
          onChange={(e) => setChatInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleChat();
            }
          }}
          placeholder={session ? "Ask follow-up questions about this bug..." : "Select a session first..."}
          disabled={!session || session.status !== "COMPLETED"}
          className="flex-1 px-3.5 py-2 rounded-xl bg-slate-950/80 border border-white/10 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500/50 disabled:opacity-50"
        />
        <button
          onClick={handleChat}
          disabled={!chatInput.trim() || !session || chatLoading}
          className="btn-primary-glow w-9 h-9 rounded-xl flex items-center justify-center text-white disabled:opacity-40 disabled:pointer-events-none flex-shrink-0"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
