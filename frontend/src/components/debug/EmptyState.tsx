// src/components/debug/EmptyState.tsx
import React from "react";
import { FolderGit2, Sparkles } from "lucide-react";

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  primaryActionLabel?: string;
  onPrimaryAction?: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon = <FolderGit2 className="w-6 h-6 text-indigo-400" />,
  title,
  description,
  primaryActionLabel,
  onPrimaryAction,
  secondaryActionLabel,
  onSecondaryAction,
}) => {
  return (
    <div className="glass-card rounded-xl p-10 text-center flex flex-col items-center justify-center my-4 border border-dashed border-slate-800">
      <div className="w-14 h-14 rounded-full bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center mb-4 shadow-inner">
        {icon}
      </div>
      
      <h3 className="text-base font-semibold text-slate-100 mb-1 tracking-tight">
        {title}
      </h3>
      
      <p className="text-xs text-slate-400 max-w-md leading-relaxed mb-6">
        {description}
      </p>

      {(primaryActionLabel || secondaryActionLabel) && (
        <div className="flex items-center gap-3">
          {primaryActionLabel && onPrimaryAction && (
            <button
              onClick={onPrimaryAction}
              className="btn-primary-glow px-4 py-2 rounded-lg text-xs font-semibold text-white flex items-center gap-2"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {primaryActionLabel}
            </button>
          )}

          {secondaryActionLabel && onSecondaryAction && (
            <button
              onClick={onSecondaryAction}
              className="px-4 py-2 rounded-lg text-xs font-medium text-slate-300 bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700/60 transition-colors"
            >
              {secondaryActionLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
};
