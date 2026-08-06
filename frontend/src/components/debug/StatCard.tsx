// src/components/debug/StatCard.tsx
import React from "react";

interface StatCardProps {
  label: string;
  value: number | string;
  icon: React.ReactNode;
  iconBgColor?: string;
  iconColor?: string;
  description?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  icon,
  iconBgColor = "rgba(99, 102, 241, 0.12)",
  iconColor = "#818cf8",
  description,
}) => {
  return (
    <div className="glass-card rounded-xl p-4 border border-white/10 hover:border-indigo-500/30 transition-all">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
          {label}
        </span>
        <div 
          className="w-8 h-8 rounded-lg flex items-center justify-center border border-white/5"
          style={{ backgroundColor: iconBgColor, color: iconColor }}
        >
          {icon}
        </div>
      </div>

      <div className="text-2xl font-bold text-slate-100 font-mono tracking-tight">
        {value}
      </div>

      {description && (
        <p className="text-xs text-slate-400 mt-1.5 font-normal">
          {description}
        </p>
      )}
    </div>
  );
};
