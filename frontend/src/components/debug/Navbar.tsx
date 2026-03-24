// src/components/debug/Navbar.tsx
"use client";

import { useRouter } from "next/navigation";
import { Bug, LogOut } from "lucide-react";
import { tokenStore, type User } from "@/lib/api";

export function Navbar({ user }: { user?: User }) {
  const router = useRouter();

  const handleLogout = () => {
    tokenStore.clear();
    router.replace("/");
  };

  return (
    <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-50">
      <div className="container mx-auto px-4 max-w-7xl h-14 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-primary/20 border border-primary/30">
            <Bug className="w-4 h-4 text-primary" />
          </div>
          <span className="font-semibold text-sm">AI Debugger</span>
        </div>

        <div className="flex items-center gap-3">
          {user && (
            <>
              <img
                src={user.avatarUrl || `https://github.com/${user.login}.png`}
                alt={user.login}
                className="w-7 h-7 rounded-full border border-border"
              />
              <span className="text-sm text-muted-foreground hidden sm:block">
                {user.login}
              </span>
            </>
          )}
          <button
            onClick={handleLogout}
            className="p-2 rounded-md hover:bg-accent transition-colors text-muted-foreground hover:text-foreground"
            title="Logout"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
