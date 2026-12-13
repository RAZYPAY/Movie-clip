import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Edit3,
  Heart,
  Share2,
  ShieldCheck,
} from 'lucide-react';
import {
  fetchClipById,
  fetchClipsPage,
  recordClipView,
} from '../lib/firestoreApi';
import type { Clip } from '../types/index';
import { VideoPlayer } from '../components/VideoPlayer';
import { ClipCard } from '../components/ClipCard';
import { useAuth } from '../contexts/AuthContext';
import { formatCompactNumber, formatDate, formatDuration, isValidDocumentId } from '../lib/validation';

export function ClipDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, isAdmin, favoriteIds, toggleFavorite } = useAuth();

  const [clip, setClip] = useState<Clip | null>(null);
  const [related, setRelated] = useState<Clip[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [favBusy, setFavBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    if (!id || !isValidDocumentId(id)) {
      setClip(null);
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    setLoadError(null);

    fetchClipById(id)
      .then(async (found) => {
        if (!active) return;
        setClip(found);
        if (found) {
          const relRes = await fetchClipsPage({
            categorySlug: found.categorySlug,
            sortBy: 'popular',
            pageSize: 5,
          });
          if (active) {
            setRelated(relRes.clips.filter((c) => c.id !== found.id).slice(0, 4));
          }
        }
      })
      .catch(() => {
        if (active) {
          setLoadError('This clip could not be loaded or is not publicly available.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  async function handleFavorite() {
    if (!clip) return;
    if (!user) {
      navigate('/login');
      return;
    }
    if (!user.emailVerified) {
      navigate('/profile');
      return;
    }
    setActionError(null);
    setFavBusy(true);
    try {
      await toggleFavorite(clip.id);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not update favorites.');
    } finally {
      setFavBusy(false);
    }
  }

  function handleShare() {
    navigator.clipboard?.writeText(window.location.href).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    });
  }

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6 animate-pulse">
        <div className="h-5 w-32 bg-zinc-800 rounded" />
        <div className="aspect-video w-full rounded-2xl bg-zinc-800/70" />
        <div className="h-8 w-2/3 bg-zinc-800 rounded" />
      </div>
    );
  }

  if (loadError || !clip) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-white">Clip Not Found</h1>
        <p className="text-sm text-zinc-400">
          {loadError || 'This clip may have been removed or is not publicly available.'}
        </p>
        <Link
          to="/clips"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-violet-600 text-white text-sm font-medium"
        >
          Back to All Clips
        </Link>
      </div>
    );
  }

  const isFav = favoriteIds.has(clip.id);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12">
      <div className="flex items-center justify-between gap-4">
        <Link
          to="/clips"
          className="inline-flex items-center gap-2 text-xs font-medium text-zinc-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Library
        </Link>

        {isAdmin && (
          <Link
            to={`/admin/clips/${clip.id}/edit`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/5 border border-white/15 hover:bg-white/10 text-xs font-medium text-zinc-200 transition-colors"
          >
            <Edit3 className="w-3.5 h-3.5" />
            Edit Clip
          </Link>
        )}
      </div>

      <VideoPlayer
        title={clip.title}
        videoUrl={clip.videoUrl}
        thumbnailUrl={clip.thumbnailUrl}
        embedType={clip.embedType}
        onFirstPlay={() => {
          recordClipView(clip.id);
          if (user?.emailVerified) {
            setClip((prev) => (prev ? { ...prev, views: prev.views + 1 } : prev));
          }
        }}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-8 border-b border-white/10">
        <div className="lg:col-span-8 space-y-4">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-zinc-400">
            <Link
              to={`/clips?category=${clip.categorySlug}`}
              className="text-violet-300 font-medium hover:text-white transition-colors"
            >
              {clip.categoryName}
            </Link>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{clip.resolution}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {formatDuration(clip.durationSeconds)}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {formatCompactNumber(clip.views)} views
            </span>
            <span aria-hidden="true">·</span>
            <span>Uploaded {formatDate(clip.createdAt)}</span>
          </div>

          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight text-balance">
            {clip.title}
          </h1>

          <p className="text-sm sm:text-base text-zinc-300 leading-relaxed whitespace-pre-line">
            {clip.description || 'No scene description provided.'}
          </p>

          {clip.tags && clip.tags.length > 0 && (
            <div className="pt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-zinc-400">
              <span className="text-zinc-500 font-medium">Tags:</span>
              {clip.tags.map((tag) => (
                <Link
                  key={tag}
                  to={`/clips?q=${encodeURIComponent(tag)}`}
                  className="hover:text-violet-300 transition-colors"
                >
                  #{tag}
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-4 space-y-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={favBusy}
              onClick={handleFavorite}
              className={`flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold border transition-colors ${
                isFav
                  ? 'bg-rose-600 border-rose-500 text-white'
                  : 'bg-[#12121a] border-white/15 hover:border-white/30 text-zinc-100'
              }`}
            >
              <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
              <span>{isFav ? 'Saved in Favorites' : 'Save Favorite'}</span>
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#12121a] border border-white/15 hover:border-white/30 text-sm font-medium text-zinc-100 transition-colors"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Share2 className="w-4 h-4" />
                  <span>Share</span>
                </>
              )}
            </button>
          </div>

          {actionError && (
            <p className="text-xs text-rose-400">{actionError}</p>
          )}

          <div className="p-5 rounded-xl bg-[#111117] border border-white/10 space-y-3 text-xs">
            <div className="flex items-center gap-2 text-zinc-200 font-semibold">
              <ShieldCheck className="w-4 h-4 text-violet-400" />
              <span>Licensing & Attribution</span>
            </div>
            <div className="flex justify-between gap-4 text-zinc-400">
              <span>License Type</span>
              <span className="text-zinc-200 font-medium">{clip.licenseType}</span>
            </div>
            <div className="flex justify-between gap-4 text-zinc-400">
              <span>Rights Holder</span>
              <span className="text-zinc-200 font-medium text-right">{clip.rightsHolder}</span>
            </div>
            <div className="pt-2 border-t border-white/10">
              <Link
                to="/legal/copyright"
                className="text-violet-300 hover:text-white transition-colors"
              >
                Report copyright or takedown request
              </Link>
            </div>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="space-y-5">
          <h2 className="font-display text-xl font-semibold text-white">
            More in {clip.categoryName}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {related.map((item) => (
              <ClipCard key={item.id} clip={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
