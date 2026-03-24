// src/hooks/use-toast.ts
// Minimal toast hook

import { useState, useCallback } from "react";

export type ToastVariant = "default" | "destructive";

export interface Toast {
  id: string;
  title: string;
  description?: React.ReactNode;
  variant?: ToastVariant;
}

// Global toast state (simple singleton — for production use a proper store)
let toasts: Toast[] = [];
let listeners: Array<(t: Toast[]) => void> = [];

function notify() {
  listeners.forEach((l) => l([...toasts]));
}

export function useToast() {
  const [, setToasts] = useState<Toast[]>([]);

  const toast = useCallback(
    ({ title, description, variant = "default" }: Omit<Toast, "id">) => {
      const id = Math.random().toString(36).slice(2);
      const newToast: Toast = { id, title, description, variant };
      toasts = [...toasts, newToast];
      notify();
      // Auto-dismiss after 4s
      setTimeout(() => {
        toasts = toasts.filter((t) => t.id !== id);
        notify();
      }, 4000);
    },
    []
  );

  // Subscribe to updates
  const subscribe = useCallback((listener: (t: Toast[]) => void) => {
    listeners.push(listener);
    return () => {
      listeners = listeners.filter((l) => l !== listener);
    };
  }, []);

  return { toast, toasts, subscribe };
}
