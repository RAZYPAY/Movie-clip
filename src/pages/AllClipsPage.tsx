import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { DocumentData, QueryDocumentSnapshot } from 'firebase/firestore';
import { ChevronRight, RotateCcw, SlidersHorizontal } from 'lucide-react';
import {
  fetchCategories,
  fetchClipsPage,
  type ClipSortOption,
  type DateFilterOption,
  type DurationFilterOption,
} from '../lib/firestoreApi';
import { LICENSE_TYPES, RESOLUTIONS, STANDARD_CATEGORIES } from '../lib/constants';
import type { Category, Clip } from '../types/index';
import { ClipCard } from '../components/ClipCard';
import { ClipSkeletonGrid } from '../components/ClipSkeleton';
import { EmptyState } from '../components/EmptyState';
import { SearchBar } from '../components/SearchBar';

export function AllClipsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
  const [categorySlug, setCategorySlug] = useState(searchParams.get('category') || 'all');
  const [sortBy, setSortBy] = useState<ClipSortOption>(
    (searchParams.get('sort') as ClipSortOption) || 'latest',
  );
  const [durationFilter, setDurationFilter] = useState<DurationFilterOption>('all');
  const [dateFilter, setDateFilter] = useState<DateFilterOption>('all');
  const [resolutionFilter, setResolutionFilter] = useState('all');
  const [licenseFilter, setLicenseFilter] = useState('all');
  const [pageSize, setPageSize] = useState(12);

  const [categories, setCategories] = useState<Category[]>([]);
  const [clips, setClips] = useState<Clip[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [cursorHistory, setCursorHistory] = useState<
    Array<QueryDocumentSnapshot<DocumentData> | null>
  >([null]);
  const [pageIndex, setPageIndex] = useState(0);
  const [nextCursor, setNextCursor] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasMore, setHasMore] = useState(false);

  useEffect(() => {
    fetchCategories()
      .then(setCategories)
      .catch(() => {});
  }, []);

  useEffect(() => {
    const qParam = searchParams.get('q') || '';
    const catParam = searchParams.get('category') || 'all';
    const sortParam = (searchParams.get('sort') as ClipSortOption) || 'latest';
    setSearchQuery(qParam);
    setCategorySlug(catParam);
    setSortBy(sortParam);
  }, [searchParams]);

  const loadPage = useCallback(
    async (
      targetIndex: number,
      cursor: QueryDocumentSnapshot<DocumentData> | null,
      appendMode = false,
    ) => {
      if (appendMode) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }
      setLoadError(null);
      try {
        const result = await fetchClipsPage({
          categorySlug,
          sortBy,
          searchQuery,
          durationFilter,
          dateFilter,
          resolutionFilter,
          licenseFilter,
          pageSize,
          cursor,
        });
        setClips(result.clips);
        setNextCursor(result.lastCursor);
        setHasMore(result.hasMore);
        setPageIndex(targetIndex);
      } catch (err) {
        console.error(err);
        setLoadError('Unable to load clips. Please try again.');
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [
      categorySlug,
      dateFilter,
      durationFilter,
      licenseFilter,
      pageSize,
      resolutionFilter,
      searchQuery,
      sortBy,
    ],
  );

  useEffect(() => {
    setCursorHistory([null]);
    loadPage(0, null, false);
  }, [loadPage]);

  function handleNextPage() {
    if (!hasMore || !nextCursor) return;
    const nextIdx = pageIndex + 1;
    setCursorHistory((prev) => [...prev.slice(0, nextIdx), nextCursor]);
    loadPage(nextIdx, nextCursor, true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handlePrevPage() {
    if (pageIndex === 0) return;
    const prevIdx = pageIndex - 1;
    const prevCursor = cursorHistory[prevIdx] ?? null;
    loadPage(prevIdx, prevCursor, true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function resetAllFilters() {
    setSearchQuery('');
    setCategorySlug('all');
    setSortBy('latest');
    setDurationFilter('all');
    setDateFilter('all');
    setResolutionFilter('all');
    setLicenseFilter('all');
    setSearchParams({});
  }

  const categoryOptions =
    categories.length > 0
      ? categories
      : STANDARD_CATEGORIES.map((c) => ({ id: c.slug, name: c.name, slug: c.slug }));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-white tracking-tight">
            All Movie Clips
          </h1>
          <p className="text-sm text-zinc-400 mt-1.5">
            Search and filter across licensed, public-domain, and owner-uploaded clips.
          </p>
        </div>

        <div className="w-full lg:max-w-md">
          <SearchBar
            initialValue={searchQuery}
            onSearchSubmit={(val) => {
              setSearchQuery(val);
              const next = new URLSearchParams(searchParams);
              if (val) next.set('q', val);
              else next.delete('q');
              setSearchParams(next);
            }}
          />
        </div>
      </div>

      {/* Filter Bar */}
      <div className="p-4 rounded-2xl bg-[#111117] border border-white/10 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-zinc-300">
            <SlidersHorizontal className="w-4 h-4 text-violet-400" />
            <span>Library Filters</span>
          </div>
          <button
            type="button"
            onClick={resetAllFilters}
            className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset All
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <select
            aria-label="Filter by category"
            value={categorySlug}
            onChange={(e) => setCategorySlug(e.target.value)}
            className="h-10 px-3 rounded-lg bg-[#181822] border border-white/10 text-xs text-zinc-100 outline-none focus:border-violet-500"
          >
            <option value="all">All Categories</option>
            {categoryOptions.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by duration"
            value={durationFilter}
            onChange={(e) => setDurationFilter(e.target.value as DurationFilterOption)}
            className="h-10 px-3 rounded-lg bg-[#181822] border border-white/10 text-xs text-zinc-100 outline-none focus:border-violet-500"
          >
            <option value="all">Any Duration</option>
            <option value="short">Short (&lt; 1 min)</option>
            <option value="medium">Medium (1–5 min)</option>
            <option value="long">Long (&gt; 5 min)</option>
          </select>

          <select
            aria-label="Filter by upload date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value as DateFilterOption)}
            className="h-10 px-3 rounded-lg bg-[#181822] border border-white/10 text-xs text-zinc-100 outline-none focus:border-violet-500"
          >
            <option value="all">Any Upload Date</option>
            <option value="24h">Last 24 Hours</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
          </select>

          <select
            aria-label="Filter by resolution"
            value={resolutionFilter}
            onChange={(e) => setResolutionFilter(e.target.value)}
            className="h-10 px-3 rounded-lg bg-[#181822] border border-white/10 text-xs text-zinc-100 outline-none focus:border-violet-500"
          >
            <option value="all">All Resolutions</option>
            {RESOLUTIONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by license"
            value={licenseFilter}
            onChange={(e) => setLicenseFilter(e.target.value)}
            className="h-10 px-3 rounded-lg bg-[#181822] border border-white/10 text-xs text-zinc-100 outline-none focus:border-violet-500"
          >
            <option value="all">All Licenses</option>
            {LICENSE_TYPES.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort clips"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as ClipSortOption)}
            className="h-10 px-3 rounded-lg bg-[#181822] border border-white/10 text-xs text-zinc-100 outline-none focus:border-violet-500"
          >
            <option value="latest">Sort: Latest</option>
            <option value="popular">Sort: Most Popular</option>
            <option value="title">Sort: Title A–Z</option>
            <option value="duration">Sort: Longest</option>
          </select>
        </div>
      </div>

      {/* Results Grid */}
      {loading || loadingMore ? (
        <ClipSkeletonGrid count={pageSize > 12 ? 12 : pageSize} />
      ) : loadError ? (
        <div className="p-8 rounded-2xl bg-[#111117] border border-rose-500/30 text-center space-y-3">
          <p className="text-sm text-rose-300">{loadError}</p>
          <button
            type="button"
            onClick={() => loadPage(0, null, false)}
            className="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-white"
          >
            Retry
          </button>
        </div>
      ) : clips.length === 0 ? (
        <EmptyState
          title="No Matching Clips Found"
          description={
            searchQuery || categorySlug !== 'all'
              ? 'No clips matched your active search or filter criteria. Try clearing your filters or browsing another category.'
              : 'No clips have been published to the catalog yet. Administrators can upload or index authorized clips from the Admin Studio.'
          }
          onReset={resetAllFilters}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {clips.map((clip) => (
              <ClipCard key={clip.id} clip={clip} />
            ))}
          </div>

          {/* Cursor Pagination Controls */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-white/10">
            <div className="flex items-center gap-3 text-xs text-zinc-400">
              <span className="font-mono tabular-nums">Page {pageIndex + 1}</span>
              <span aria-hidden="true">·</span>
              <label className="flex items-center gap-2">
                <span>Per page:</span>
                <select
                  value={pageSize}
                  onChange={(e) => setPageSize(Number(e.target.value))}
                  className="bg-[#111117] border border-white/15 rounded-md px-2 py-1 text-zinc-200 outline-none"
                >
                  <option value={12}>12</option>
                  <option value={24}>24</option>
                  <option value={48}>48</option>
                </select>
              </label>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={pageIndex === 0}
                onClick={handlePrevPage}
                className="px-4 py-2 rounded-lg border border-white/15 text-xs font-medium text-zinc-200 hover:bg-white/5 disabled:opacity-40 disabled:pointer-events-none transition-colors"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={!hasMore}
                onClick={handleNextPage}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-40 disabled:pointer-events-none text-xs font-semibold text-white transition-colors"
              >
                <span>Next Page</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
