import { useEffect, useState } from 'react';
import { Flame } from 'lucide-react';
import { fetchClipsPage } from '../lib/firestoreApi';
import { STANDARD_CATEGORIES } from '../lib/constants';
import type { Clip } from '../types/index';
import { ClipCard } from '../components/ClipCard';
import { ClipSkeletonGrid } from '../components/ClipSkeleton';
import { EmptyState } from '../components/EmptyState';

export function TrendingPage() {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [clips, setClips] = useState<Clip[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(null);
    fetchClipsPage({
      categorySlug: selectedCategory,
      sortBy: 'popular',
      pageSize: 24,
    })
      .then((res) => {
        if (active) setClips(res.clips);
      })
      .catch((err) => {
        console.error(err);
        if (active) setLoadError('Unable to load trending clips.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedCategory, reloadNonce]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-medium text-rose-400 mb-1.5">
            <Flame className="w-4 h-4" />
            <span>Most Watched</span>
          </div>
          <h1 className="font-display text-3xl font-bold text-white tracking-tight">
            Trending Clips
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Ranked by verified playback views across the platform.
          </p>
        </div>

        <select
          aria-label="Filter trending clips by category"
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="h-10 px-3.5 rounded-lg bg-[#111117] border border-white/15 text-xs text-zinc-100 outline-none focus:border-violet-500"
        >
          <option value="all">All Categories</option>
          {STANDARD_CATEGORIES.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <ClipSkeletonGrid count={8} />
      ) : loadError ? (
        <div className="p-8 rounded-2xl bg-[#111117] border border-rose-500/30 text-center space-y-3">
          <p className="text-sm text-rose-300">{loadError}</p>
          <button
            type="button"
            onClick={() => setReloadNonce((n) => n + 1)}
            className="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-white"
          >
            Retry
          </button>
        </div>
      ) : clips.length === 0 ? (
        <EmptyState
          title="No Trending Clips Yet"
          description="Once authorized clips are published and streamed, the highest-viewed scenes will appear here automatically."
          onReset={() => setSelectedCategory('all')}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {clips.map((clip) => (
            <ClipCard key={clip.id} clip={clip} />
          ))}
        </div>
      )}
    </div>
  );
}
