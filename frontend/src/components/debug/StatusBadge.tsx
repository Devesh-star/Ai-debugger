// src/components/debug/StatusBadge.tsx
import React from "react";

export type StatusType = 
  | "PENDING" 
  | "ANALYZING" 
  | "RUNNING" 
  | "COMPLETED" 
  | "FAILED" 
  | "PR_CREATED" 
  | "INDEXED" 
  | "HEALTHY" 
  | "DISCONNECTED"
  | "DRAFT"
  | "MERGED";

interface StatusBadgeProps {
  status: StatusType | string;
  size?: "sm" | "md";
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = "md" }) => {
  const normalizedStatus = (status || "PENDING").toUpperCase();

  const statusConfig: Record<string, { label: string; bg: string; text: string; border: string; dot: string }> = {
    INDEXED: {
      label: "Indexed",
      bg: "rgba(34, 197, 94, 0.1)",
      text: "#4ade80",
      border: "rgba(34, 197, 94, 0.25)",
      dot: "#22c55e",
    },
    HEALTHY: {
      label: "Healthy",
      bg: "rgba(34, 197, 94, 0.1)",
      text: "#4ade80",
      border: "rgba(34, 197, 94, 0.25)",
      dot: "#22c55e",
    },
    COMPLETED: {
      label: "Analyzed",
      bg: "rgba(99, 102, 241, 0.12)",
      text: "#818cf8",
      border: "rgba(99, 102, 241, 0.25)",
      dot: "#6366f1",
    },
    PR_CREATED: {
      label: "PR Created",
      bg: "rgba(34, 197, 94, 0.12)",
      text: "#4ade80",
      border: "rgba(34, 197, 94, 0.3)",
      dot: "#22c55e",
    },
    MERGED: {
      label: "Merged",
      bg: "rgba(168, 85, 247, 0.12)",
      text: "#c084fc",
      border: "rgba(168, 85, 247, 0.3)",
      dot: "#a855f7",
    },
    PENDING: {
      label: "Pending",
      bg: "rgba(245, 158, 11, 0.1)",
      text: "#fbbf24",
      border: "rgba(245, 158, 11, 0.25)",
      dot: "#f59e0b",
    },
    RUNNING: {
      label: "Indexing...",
      bg: "rgba(245, 158, 11, 0.12)",
      text: "#fbbf24",
      border: "rgba(245, 158, 11, 0.3)",
      dot: "#f59e0b",
    },
    ANALYZING: {
      label: "Analyzing...",
      bg: "rgba(139, 92, 246, 0.12)",
      text: "#c084fc",
      border: "rgba(139, 92, 246, 0.3)",
      dot: "#8b5cf6",
    },
    FAILED: {
      label: "Failed",
      bg: "rgba(239, 68, 68, 0.1)",
      text: "#f87171",
      border: "rgba(239, 68, 68, 0.25)",
      dot: "#ef4444",
    },
    DISCONNECTED: {
      label: "Disconnected",
      bg: "rgba(148, 163, 184, 0.1)",
      text: "#94a3b8",
      border: "rgba(148, 163, 184, 0.2)",
      dot: "#64748b",
    },
    DRAFT: {
      label: "Draft",
      bg: "rgba(148, 163, 184, 0.1)",
      text: "#cbd5e1",
      border: "rgba(148, 163, 184, 0.2)",
      dot: "#94a3b8",
    },
  };

  const config = statusConfig[normalizedStatus] || {
    label: status,
    bg: "rgba(148, 163, 184, 0.1)",
    text: "#94a3b8",
    border: "rgba(148, 163, 184, 0.2)",
    dot: "#64748b",
  };

  const isPulse = normalizedStatus === "RUNNING" || normalizedStatus === "ANALYZING";

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-medium rounded-full ${
        size === "sm" ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-1 text-xs"
      }`}
      style={{
        backgroundColor: config.bg,
        color: config.text,
        border: `1px solid ${config.border}`,
      }}
    >
      <span
        className={`rounded-full flex-shrink-0 ${isPulse ? "animate-ping opacity-75" : ""}`}
        style={{
          width: size === "sm" ? 5 : 6,
          height: size === "sm" ? 5 : 6,
          backgroundColor: config.dot,
        }}
      />
      <span>{config.label}</span>
    </span>
  );
};
