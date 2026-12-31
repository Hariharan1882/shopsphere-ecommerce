import React from 'react';
import { Link } from 'react-router-dom';
import { PackageOpen } from 'lucide-react';

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  actionTo?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  actionLabel,
  actionTo,
  onAction,
}) => (
  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/70 dark:bg-slate-900/50 px-6 py-16 text-center">
    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
      {icon || <PackageOpen className="h-7 w-7" />}
    </div>
    <h3 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">{title}</h3>
    <p className="mt-1.5 max-w-md text-sm text-slate-600 dark:text-slate-400">{description}</p>
    {actionLabel && actionTo && (
      <Link
        to={actionTo}
        className="mt-5 rounded-xl bg-brand-600 hover:bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white transition"
      >
        {actionLabel}
      </Link>
    )}
    {actionLabel && onAction && !actionTo && (
      <button
        type="button"
        onClick={onAction}
        className="mt-5 rounded-xl bg-brand-600 hover:bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white transition"
      >
        {actionLabel}
      </button>
    )}
  </div>
);
