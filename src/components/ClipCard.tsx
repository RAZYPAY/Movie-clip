import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Film, Heart, Play } from 'lucide-react';
import type { Clip } from '../types/index';
import { formatCompactNumber, formatDate, formatDuration } from '../lib/validation';
import { useAuth } from '../contexts/AuthContext';

interface ClipCardProps {
  clip: Clip;
}

export function ClipCard({ clip }: ClipCardProps) {
  const { user, favoriteIds, toggleFavorite } = useAuth();
  const navigate = useNavigate();
  const [imgError, setImgError] = useState(false);
  const [busyFav, setBusyFav] = useState(false);
  const isFav = favoriteIds.has(clip.id);

  async function handleFavoriteClick(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      navigate('/login');
      return;
    }
    if (!user.emailVerified) {
      navigate('/profile');
      return;
    }
    if (busyFav) return;
    setBusyFav(true);
    try {
      await toggleFavorite(clip.id);
    } catch (err) {
      console.error(err);
    } finally {
      setBusyFav(false);
    }
  }

  return (
    <Link
      to={`/clips/${clip.id}`}
      className="group block bg-[#111117] border border-white/10 hover:border-violet-500/40 rounded-xl overflow-hidden transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
    >
      <div className="relative aspect-video bg-[#181822] overflow-hidden">
        {!imgError && clip.thumbnailUrl ? (
          <img
            src={clip.thumbnailUrl}
            alt={clip.title}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#191926] via-[#12121a] to-[#1f1221] p-4 text-center">
            <Film className="w-8 h-8 text-zinc-500 mb-2" />
            <span className="text-xs text-zinc-400 line-clamp-1 max-w-[80%]">
              {clip.title}
            </span>
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent pointer-events-none" />

        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none">
          <span className="w-12 h-12 rounded-full bg-rose-600/95 text-white flex items-center justify-center shadow-lg">
            <Play className="w-5 h-5 fill-current ml-0.5" />
          </span>
        </div>

        <button
          type="button"
          onClick={handleFavoriteClick}
          disabled={busyFav}
          aria-label={isFav ? `Remove ${clip.title} from favorites` : `Save ${clip.title} to favorites`}
          className={`absolute top-2.5 right-2.5 w-10 h-10 rounded-lg flex items-center justify-center backdrop-blur-md border transition-colors ${
            isFav
              ? 'bg-rose-600/90 border-rose-400/50 text-white'
              : 'bg-black/60 border-white/15 text-zinc-200 hover:bg-black/80 hover:text-white'
          }`}
        >
          <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
        </button>

        <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-xs font-mono tabular-nums text-zinc-200">
          <span>{clip.resolution}</span>
          <span className="bg-black/75 px-1.5 py-0.5 rounded">
            {formatDuration(clip.durationSeconds)}
          </span>
        </div>
      </div>

      <div className="p-4">
        <h3 className="font-display text-base font-semibold text-zinc-100 group-hover:text-white line-clamp-1 mb-1.5">
          {clip.title}
        </h3>

        <div className="flex items-center flex-wrap gap-x-2 gap-y-1 text-xs text-zinc-400">
          <span className="text-violet-300 font-medium">{clip.categoryName}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">
            {formatCompactNumber(clip.views)} views
          </span>
          <span aria-hidden="true">·</span>
          <span>{formatDate(clip.createdAt)}</span>
        </div>
      </div>
    </Link>
  );
}
