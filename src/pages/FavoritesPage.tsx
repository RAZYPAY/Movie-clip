import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { fetchClipsByIds } from '../lib/firestoreApi';
import type { Clip } from '../types/index';
import { ClipCard } from '../components/ClipCard';
import { ClipSkeletonGrid } from '../components/ClipSkeleton';

export function FavoritesPage() {
  const { favoriteIds, favoritesLoading } = useAuth();
  const [clips, setClips] = useState<Clip[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (favoritesLoading) return;
    let active = true;
    const ids = Array.from(favoriteIds);
    if (ids.length === 0) {
      setClips([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    fetchClipsByIds(ids)
      .then((res) => {
        if (active) setClips(res);
      })
      .catch((err) => console.error(err))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [favoriteIds, favoritesLoading]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <div className="inline-flex items-center gap-2 text-xs font-medium text-rose-400 mb-1.5">
          <Heart className="w-4 h-4 fill-current" />
          <span>Saved Collection</span>
        </div>
        <h1 className="font-display text-3xl font-bold text-white tracking-tight">
          Your Favorite Clips
        </h1>
        <p className="text-sm text-zinc-400 mt-1">
          Quick access to the scenes and archival reels you bookmarked.
        </p>
      </div>

      {loading ? (
        <ClipSkeletonGrid count={4} />
      ) : clips.length === 0 ? (
        <div className="p-10 rounded-2xl bg-[#111117] border border-white/10 text-center space-y-4">
          <Heart className="w-8 h-8 text-zinc-500 mx-auto" />
          <h2 className="font-display text-xl font-semibold text-white">
            No Favorite Clips Saved Yet
          </h2>
          <p className="text-sm text-zinc-400 max-w-md mx-auto">
            Click the heart icon on any clip card or detail page to save it to your personal watchlist.
          </p>
          <Link
            to="/clips"
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium transition-colors"
          >
            Explore All Clips
          </Link>
        </div>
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
