// src/components/ui/toaster.tsx
"use client";

import { useEffect, useState } from "react";
import { X, CheckCircle2, AlertCircle } from "lucide-react";
import { useToast, type Toast } from "@/hooks/use-toast";

export function Toaster() {
  const { subscribe } = useToast();
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    return subscribe(setToasts);
  }, [subscribe]);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`flex items-start gap-3 p-4 rounded-lg border shadow-lg
                      animate-fade-in backdrop-blur-sm
                      ${t.variant === "destructive"
                        ? "bg-red-950/90 border-red-800/50 text-red-100"
                        : "bg-card/95 border-border text-foreground"}`}
        >
          {t.variant === "destructive" ? (
            <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-green-400 flex-shrink-0 mt-0.5" />
          )}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium">{t.title}</p>
            {t.description && (
              <div className="text-xs mt-0.5 opacity-80">{t.description}</div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
