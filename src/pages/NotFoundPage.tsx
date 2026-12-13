import { Link } from 'react-router-dom';
import { Film } from 'lucide-react';

export function NotFoundPage() {
  return (
    <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-5">
      <div className="w-14 h-14 rounded-2xl bg-[#111117] border border-white/10 flex items-center justify-center mx-auto text-violet-400">
        <Film className="w-7 h-7" />
      </div>
      <p className="font-mono text-xs text-rose-400">404 — Scene Not Found</p>
      <h1 className="font-display text-3xl font-bold text-white tracking-tight">
        This reel does not exist
      </h1>
      <p className="text-sm text-zinc-400 leading-relaxed">
        The clip or page you requested could not be found. Browse the full library or return to the homepage.
      </p>
      <div className="flex items-center justify-center gap-3 pt-2">
        <Link
          to="/"
          className="px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold transition-colors"
        >
          Back to Home
        </Link>
        <Link
          to="/clips"
          className="px-5 py-2.5 rounded-lg border border-white/15 hover:border-white/30 text-zinc-200 text-sm font-medium transition-colors"
        >
          All Clips
        </Link>
      </div>
    </div>
  );
}
