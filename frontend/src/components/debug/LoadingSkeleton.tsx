// src/components/debug/LoadingSkeleton.tsx
import React from "react";

export const CardSkeleton: React.FC = () => (
  <div className="glass-card rounded-xl p-5 space-y-3">
    <div className="flex justify-between items-center">
      <div className="h-3 w-24 bg-slate-800 rounded skeleton-shimmer" />
      <div className="h-8 w-8 rounded-lg bg-slate-800 skeleton-shimmer" />
    </div>
    <div className="h-7 w-16 bg-slate-800 rounded skeleton-shimmer" />
    <div className="h-3 w-32 bg-slate-800/60 rounded skeleton-shimmer" />
  </div>
);

export const TableRowSkeleton: React.FC = () => (
  <div className="flex items-center justify-between p-4 border-b border-slate-800/60">
    <div className="flex items-center gap-3">
      <div className="w-8 h-8 rounded-lg bg-slate-800 skeleton-shimmer" />
      <div className="space-y-1.5">
        <div className="h-4 w-36 bg-slate-800 rounded skeleton-shimmer" />
        <div className="h-3 w-24 bg-slate-800/60 rounded skeleton-shimmer" />
      </div>
    </div>
    <div className="h-6 w-20 bg-slate-800 rounded-full skeleton-shimmer" />
  </div>
);

export const DetailSkeleton: React.FC = () => (
  <div className="space-y-4 p-6">
    <div className="h-6 w-3/4 bg-slate-800 rounded skeleton-shimmer" />
    <div className="h-20 bg-slate-800/60 rounded-xl skeleton-shimmer" />
    <div className="h-32 bg-slate-800/60 rounded-xl skeleton-shimmer" />
    <div className="h-10 w-full bg-slate-800 rounded-lg skeleton-shimmer" />
  </div>
);
