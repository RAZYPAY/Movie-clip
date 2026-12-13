import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Film, Play, Plus } from 'lucide-react';
import { ASSETS, DEFAULT_SITE_SETTINGS, STANDARD_CATEGORIES } from '../lib/constants';
import { fetchHomepageData } from '../lib/firestoreApi';
import type { Category, Clip, SiteSettings } from '../types/index';
import { ClipCard } from '../components/ClipCard';
import { ClipSkeletonGrid } from '../components/ClipSkeleton';
import { EmptyState } from '../components/EmptyState';
import { useAuth } from '../contexts/AuthContext';
import { formatCompactNumber, formatDuration } from '../lib/validation';

function ClipSection({
  title,
  viewAllTo,
  clips,
}: {
  title: string;
  viewAllTo: string;
  clips: Clip[];
}) {
  if (clips.length === 0) return null;
  return (
    <section className="space-y-5">
      <div className="flex items-end justify-between gap-4">
        <h2 className="font-display text-2xl font-semibold text-white tracking-tight">
          {title}
        </h2>
        <Link
          to={viewAllTo}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-violet-300 hover:text-white transition-colors whitespace-nowrap shrink-0"
        >
          <span>View All</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {clips.map((clip) => (
          <ClipCard key={clip.id} clip={clip} />
        ))}
      </div>
    </section>
  );
}

export function HomePage() {
  const { isAdmin } = useAuth();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [featured, setFeatured] = useState<Clip[]>([]);
  const [trending, setTrending] = useState<Clip[]>([]);
  const [latest, setLatest] = useState<Clip[]>([]);
  const [mostViewed, setMostViewed] = useState<Clip[]>([]);
  const [recommended, setRecommended] = useState<Clip[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);

  function loadHomepage() {
    setLoading(true);
    setLoadError(null);
    return fetchHomepageData()
      .then((data) => {
        setFeatured(data.featured);
        setTrending(data.trending);
        setLatest(data.latest);
        setMostViewed(data.mostViewed);
        setRecommended(data.recommended);
        setCategories(data.categories);
        setSettings(data.settings);
      })
      .catch((err) => {
        console.error(err);
        setLoadError('Unable to load the clip catalog right now.');
      })
      .finally(() => {
        setLoading(false);
      });
  }

  useEffect(() => {
    loadHomepage();
  }, []);

  const heroClip = featured[0] || latest[0] || null;
  const hasAnyClips = latest.length > 0 || trending.length > 0 || featured.length > 0;
  const displayCategories =
    categories.length > 0
      ? categories
      : STANDARD_CATEGORIES.map((c) => ({
          id: `cat_${c.slug}`,
          name: c.name,
          slug: c.slug,
          description: c.description,
        }));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-16 space-y-16">
      {/* Visual Cinema Showcase & Quick Actions */}
      <section className="space-y-5">
        {heroClip ? (
          <Link
            to={`/clips/${heroClip.id}`}
            className="group relative block h-[240px] sm:h-[320px] lg:h-[380px] rounded-2xl overflow-hidden border border-white/10 bg-[#111117]"
          >
            <img
              src={heroClip.thumbnailUrl || ASSETS.heroCinemaStage}
              alt={heroClip.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent" />
            <div className="absolute bottom-0 inset-x-0 p-6 sm:p-8">
              <p className="text-xs font-medium text-rose-400 mb-1.5">
                Featured Scene · {heroClip.categoryName}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white mb-2 line-clamp-2">
                {heroClip.title}
              </h1>
              <div className="flex items-center gap-3 text-xs text-zinc-300 font-mono tabular-nums">
                <span>{formatDuration(heroClip.durationSeconds)}</span>
                <span aria-hidden="true">·</span>
                <span>{heroClip.resolution}</span>
                <span aria-hidden="true">·</span>
                <span>{formatCompactNumber(heroClip.views)} views</span>
              </div>
            </div>
          </Link>
        ) : (
          <div className="relative h-[220px] sm:h-[300px] lg:h-[360px] rounded-2xl overflow-hidden border border-white/10 bg-[#111117]">
            <img
              src={ASSETS.heroCinemaStage}
              alt="Movie Clip Hub cinema stage"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#050507]/70 via-transparent to-transparent" />
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/clips"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <Play className="w-4 h-4 fill-current" />
            Browse All Clips
          </Link>
          <Link
            to="/categories"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-white/15 hover:border-white/30 text-zinc-200 text-sm font-medium transition-colors whitespace-nowrap"
          >
            Explore Categories
          </Link>
          {isAdmin && (
            <Link
              to="/admin/clips/new"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-violet-600/20 border border-violet-500/40 hover:bg-violet-600/30 text-violet-200 text-sm font-medium transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Upload Clip
            </Link>
          )}
        </div>
      </section>

      {/* Main Content */}
      {loading ? (
        <div className="space-y-12">
          <ClipSkeletonGrid count={4} />
          <ClipSkeletonGrid count={4} />
        </div>
      ) : loadError ? (
        <div className="p-8 rounded-2xl bg-[#111117] border border-rose-500/30 text-center space-y-3">
          <p className="text-sm text-rose-300">{loadError}</p>
          <button
            type="button"
            onClick={loadHomepage}
            className="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-white transition-colors"
          >
            Retry
          </button>
        </div>
      ) : !hasAnyClips ? (
        <EmptyState
          title="No Authorized Movie Clips Published Yet"
          description="Movie Clip Hub strictly indexes legally licensed, public-domain, Creative Commons, and owner-uploaded clips—never synthetic placeholders. Sign in with an administrator account to upload or register your first authorized clip."
        />
      ) : (
        <div className="space-y-16">
          {settings.showFeaturedSection && (
            <ClipSection
              title="Featured Clips"
              viewAllTo="/clips?sort=popular"
              clips={featured}
            />
          )}

          {settings.showTrendingSection && (
            <ClipSection
              title="Trending Clips"
              viewAllTo="/trending"
              clips={trending}
            />
          )}

          {settings.showLatestSection && (
            <ClipSection
              title="Latest Uploads"
              viewAllTo="/clips?sort=latest"
              clips={latest}
            />
          )}

          {settings.showMostViewedSection && (
            <ClipSection
              title="Most Viewed"
              viewAllTo="/clips?sort=popular"
              clips={mostViewed}
            />
          )}

          {settings.showRecommendedSection && (
            <ClipSection
              title="Recommended Clips"
              viewAllTo="/clips"
              clips={recommended}
            />
          )}
        </div>
      )}

      {/* Popular Categories */}
      {settings.showCategoriesSection && (
        <section className="space-y-6">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-semibold text-white tracking-tight">
                Popular Categories
              </h2>
              <p className="text-sm text-zinc-400 mt-1">
                Filter across {displayCategories.length} cinema genres and regional archives.
              </p>
            </div>
            <Link
              to="/categories"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-violet-300 hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              <span>All Categories</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {displayCategories.slice(0, 15).map((cat) => (
              <Link
                key={cat.id}
                to={`/clips?category=${cat.slug}`}
                className="group p-4 rounded-xl bg-[#111117] border border-white/10 hover:border-violet-500/40 hover:bg-[#161620] transition-colors flex items-center justify-between gap-2"
              >
                <span className="text-sm font-medium text-zinc-200 group-hover:text-white truncate">
                  {cat.name}
                </span>
                <Film className="w-3.5 h-3.5 text-zinc-500 group-hover:text-violet-400 shrink-0" />
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
