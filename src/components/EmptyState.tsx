import { Link } from 'react-router-dom';
import { Film, Plus, RotateCcw } from 'lucide-react';
import { ASSETS } from '../lib/constants';
import { useAuth } from '../contexts/AuthContext';

interface EmptyStateProps {
  title: string;
  description: string;
  onReset?: () => void;
  resetLabel?: string;
}

export function EmptyState({
  title,
  description,
  onReset,
  resetLabel = 'Reset Filters',
}: EmptyStateProps) {
  const { isAdmin } = useAuth();

  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#101016]">
      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-5 relative min-h-[220px] bg-zinc-900">
          <img
            src={ASSETS.emptyReelVault}
            alt="Film archive vault"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-black/30 to-[#101016] hidden lg:block" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#101016] via-transparent to-transparent lg:hidden" />
        </div>

        <div className="lg:col-span-7 p-8 sm:p-10 flex flex-col justify-center">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-violet-300 mb-3">
            <Film className="w-4 h-4" />
            <span>Verified Cinema Archive</span>
          </div>
          <h3 className="font-display text-2xl font-semibold text-white mb-2.5 text-balance">
            {title}
          </h3>
          <p className="text-sm text-zinc-400 leading-relaxed max-w-xl mb-6">
            {description}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            {onReset && (
              <button
                type="button"
                onClick={onReset}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-sm font-medium transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" />
                {resetLabel}
              </button>
            )}
            <Link
              to="/categories"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-white/15 hover:border-white/30 text-zinc-200 text-sm font-medium transition-colors whitespace-nowrap"
            >
              Browse Categories
            </Link>
            {isAdmin && (
              <Link
                to="/admin/clips/new"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-sm font-medium transition-colors whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                Add Authorized Clip
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
