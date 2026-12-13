import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  Eye,
  Film,
  FolderPlus,
  LayoutTemplate,
  Plus,
  Star,
  Trash2,
  Users,
} from 'lucide-react';
import {
  createCategory,
  deleteCategory,
  deleteClip,
  fetchAdminAnalytics,
  fetchAdminUsers,
  fetchCategories,
  fetchClipsPage,
  fetchSiteSettings,
  initializeStandardCategories,
  saveSiteSettings,
  setUserAdminRole,
  updateCategory,
  updateClip,
  type AdminUserRow,
} from '../lib/firestoreApi';
import { DEFAULT_SITE_SETTINGS } from '../lib/constants';
import type { Category, Clip, SiteSettings } from '../types/index';
import { useAuth } from '../contexts/AuthContext';
import { formatCompactNumber, formatDuration } from '../lib/validation';

type AdminTab = 'clips' | 'categories' | 'homepage' | 'users';

export function AdminDashboardPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>('clips');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const [stats, setStats] = useState({
    totalClips: 0,
    totalCategories: 0,
    totalUsers: 0,
    totalViews: 0,
  });

  const [clips, setClips] = useState<Clip[]>([]);
  const [clipSearch, setClipSearch] = useState('');
  const [confirmDeleteClipId, setConfirmDeleteClipId] = useState<string | null>(null);

  const [categories, setCategories] = useState<Category[]>([]);
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editingCatName, setEditingCatName] = useState('');
  const [editingCatDesc, setEditingCatDesc] = useState('');

  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [savingSettings, setSavingSettings] = useState(false);

  const [users, setUsers] = useState<AdminUserRow[]>([]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [analytics, clipsRes, cats, siteCfg, userRows] = await Promise.all([
        fetchAdminAnalytics(),
        fetchClipsPage({ includeNonPublished: true, sortBy: 'latest', pageSize: 100 }),
        fetchCategories(),
        fetchSiteSettings(),
        fetchAdminUsers(),
      ]);
      setStats(analytics);
      setClips(clipsRes.clips);
      setCategories(cats);
      setSettings(siteCfg);
      setUsers(userRows);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  function flash(msg: string) {
    setErrorBanner(null);
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 3500);
  }

  function showError(err: unknown, fallback: string) {
    let msg = err instanceof Error ? err.message : fallback;
    try {
      const parsed = JSON.parse(msg);
      if (parsed && typeof parsed.error === 'string') msg = parsed.error;
    } catch {
      // Plain error message
    }
    setNotice(null);
    setErrorBanner(msg || fallback);
  }

  async function handleToggleFeatured(clip: Clip) {
    try {
      const nextFeatured = !clip.isFeatured;
      const nextSection = nextFeatured ? 'featured' : clip.homepageSection;
      await updateClip(clip.id, {
        title: clip.title,
        description: clip.description,
        categoryId: clip.categoryId,
        categoryName: clip.categoryName,
        categorySlug: clip.categorySlug,
        thumbnailUrl: clip.thumbnailUrl,
        videoUrl: clip.videoUrl,
        embedType: clip.embedType,
        durationSeconds: clip.durationSeconds,
        resolution: clip.resolution,
        tags: clip.tags,
        licenseType: clip.licenseType,
        rightsHolder: clip.rightsHolder,
        isFeatured: nextFeatured,
        homepageSection: nextSection,
        status: clip.status,
      });
      setClips((prev) =>
        prev.map((c) =>
          c.id === clip.id
            ? { ...c, isFeatured: nextFeatured, homepageSection: nextSection }
            : c,
        ),
      );
      flash(`Updated featured flag for "${clip.title}".`);
    } catch (err) {
      showError(err, 'Failed to update featured status.');
    }
  }

  async function handleDeleteClip(clipId: string) {
    try {
      await deleteClip(clipId);
      setClips((prev) => prev.filter((c) => c.id !== clipId));
      setConfirmDeleteClipId(null);
      setStats((prev) => ({ ...prev, totalClips: Math.max(0, prev.totalClips - 1) }));
      flash('Clip deleted from catalog.');
    } catch (err) {
      showError(err, 'Failed to delete clip.');
    }
  }

  async function handleInitCategories() {
    try {
      const added = await initializeStandardCategories();
      const updated = await fetchCategories();
      setCategories(updated);
      setStats((prev) => ({ ...prev, totalCategories: updated.length }));
      flash(
        added > 0
          ? `Initialized ${added} standard cinema categories.`
          : 'All 15 standard categories already exist.',
      );
    } catch (err) {
      showError(err, 'Failed to initialize categories.');
    }
  }

  async function handleCreateCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!newCatName.trim()) return;
    try {
      const created = await createCategory(newCatName, newCatDesc);
      setCategories((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
      setNewCatName('');
      setNewCatDesc('');
      setStats((prev) => ({ ...prev, totalCategories: prev.totalCategories + 1 }));
      flash(`Category "${created.name}" created.`);
    } catch (err) {
      showError(err, 'Failed to create category.');
    }
  }

  async function handleSaveEditCategory(id: string) {
    try {
      await updateCategory(id, editingCatName, editingCatDesc);
      const updated = await fetchCategories();
      setCategories(updated);
      setEditingCatId(null);
      flash('Category updated.');
    } catch (err) {
      showError(err, 'Failed to update category.');
    }
  }

  async function handleDeleteCategory(id: string) {
    try {
      await deleteCategory(id);
      setCategories((prev) => prev.filter((c) => c.id !== id));
      setStats((prev) => ({ ...prev, totalCategories: Math.max(0, prev.totalCategories - 1) }));
      flash('Category removed.');
    } catch (err) {
      showError(err, 'Failed to delete category.');
    }
  }

  async function handleSaveHomepage(e: React.FormEvent) {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await saveSiteSettings({
        heroHeadline: settings.heroHeadline,
        heroSubheadline: settings.heroSubheadline,
        showFeaturedSection: settings.showFeaturedSection,
        showTrendingSection: settings.showTrendingSection,
        showLatestSection: settings.showLatestSection,
        showCategoriesSection: settings.showCategoriesSection,
        showMostViewedSection: settings.showMostViewedSection,
        showRecommendedSection: settings.showRecommendedSection,
      });
      flash('Homepage layout settings saved.');
    } catch (err) {
      showError(err, 'Failed to save homepage settings.');
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleToggleUserRole(row: AdminUserRow) {
    if (row.uid === user?.uid) return;
    try {
      const makeAdmin = row.role !== 'admin';
      await setUserAdminRole(row.uid, row.email, makeAdmin);
      setUsers((prev) =>
        prev.map((u) => (u.uid === row.uid ? { ...u, role: makeAdmin ? 'admin' : 'viewer' } : u)),
      );
      flash(`${row.username} is now ${makeAdmin ? 'an Admin' : 'a Viewer'}.`);
    } catch (err) {
      showError(err, 'Failed to update user role.');
    }
  }

  const filteredClips = clips.filter((c) => {
    if (!clipSearch.trim()) return true;
    const q = clipSearch.trim().toLowerCase();
    return (
      c.title.toLowerCase().includes(q) ||
      c.categoryName.toLowerCase().includes(q) ||
      c.rightsHolder.toLowerCase().includes(q)
    );
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white tracking-tight">
            Admin Studio
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Manage authorized clips, categories, homepage layout, and user access.
          </p>
        </div>

        <Link
          to="/admin/clips/new"
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold transition-colors whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Add New Clip
        </Link>
      </div>

      {notice && (
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-2.5 text-xs text-emerald-300">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {errorBanner && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center gap-2.5 text-xs text-rose-300">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorBanner}</span>
        </div>
      )}

      {/* Analytics KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl bg-[#111117] border border-white/10">
          <div className="flex items-center justify-between text-xs text-zinc-400 mb-2">
            <span>Total Clips</span>
            <Film className="w-4 h-4 text-violet-400" />
          </div>
          <p className="font-mono tabular-nums text-2xl font-bold text-white">
            {stats.totalClips}
          </p>
        </div>

        <div className="p-5 rounded-xl bg-[#111117] border border-white/10">
          <div className="flex items-center justify-between text-xs text-zinc-400 mb-2">
            <span>Total Views</span>
            <Eye className="w-4 h-4 text-rose-400" />
          </div>
          <p className="font-mono tabular-nums text-2xl font-bold text-white">
            {formatCompactNumber(stats.totalViews)}
          </p>
        </div>

        <div className="p-5 rounded-xl bg-[#111117] border border-white/10">
          <div className="flex items-center justify-between text-xs text-zinc-400 mb-2">
            <span>Registered Users</span>
            <Users className="w-4 h-4 text-violet-400" />
          </div>
          <p className="font-mono tabular-nums text-2xl font-bold text-white">
            {stats.totalUsers}
          </p>
        </div>

        <div className="p-5 rounded-xl bg-[#111117] border border-white/10">
          <div className="flex items-center justify-between text-xs text-zinc-400 mb-2">
            <span>Categories</span>
            <FolderPlus className="w-4 h-4 text-zinc-400" />
          </div>
          <p className="font-mono tabular-nums text-2xl font-bold text-white">
            {stats.totalCategories}
          </p>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-[#111117] border border-white/10 w-fit overflow-x-auto max-w-full">
        {(
          [
            { id: 'clips', label: 'Clips Catalog' },
            { id: 'categories', label: 'Categories' },
            { id: 'homepage', label: 'Homepage Sections' },
            { id: 'users', label: 'Users & Roles' },
          ] as Array<{ id: AdminTab; label: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
              activeTab === tab.id
                ? 'bg-violet-600 text-white'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="h-64 rounded-2xl bg-[#111117] border border-white/10 animate-pulse" />
      ) : activeTab === 'clips' ? (
        <div className="rounded-2xl bg-[#111117] border border-white/10 overflow-hidden">
          <div className="p-4 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <input
              type="search"
              value={clipSearch}
              onChange={(e) => setClipSearch(e.target.value)}
              placeholder="Filter clips by title, category, or rights holder..."
              className="w-full sm:max-w-sm h-10 px-3.5 rounded-lg bg-[#181822] border border-white/10 text-xs text-white outline-none focus:border-violet-500"
            />
            <span className="text-xs text-zinc-400 font-mono tabular-nums">
              {filteredClips.length} clips shown
            </span>
          </div>

          {filteredClips.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <p className="text-sm text-zinc-400">
                No clips in catalog yet. Add your first authorized or public-domain clip.
              </p>
              <Link
                to="/admin/clips/new"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-rose-600 text-white text-xs font-semibold"
              >
                <Plus className="w-4 h-4" />
                Add First Clip
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 text-zinc-400 bg-[#0d0d13]">
                  <tr>
                    <th className="py-3 px-4 font-medium">Clip</th>
                    <th className="py-3 px-4 font-medium">Category</th>
                    <th className="py-3 px-4 font-medium">License</th>
                    <th className="py-3 px-4 font-medium text-right">Duration</th>
                    <th className="py-3 px-4 font-medium text-right">Views</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredClips.map((clip) => (
                    <tr key={clip.id} className="hover:bg-white/[0.02]">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={clip.thumbnailUrl}
                            alt={clip.title}
                            referrerPolicy="no-referrer"
                            className="w-14 h-8 rounded object-cover bg-zinc-800 shrink-0"
                          />
                          <div className="min-w-0">
                            <Link
                              to={`/clips/${clip.id}`}
                              className="font-medium text-white hover:text-violet-300 truncate block max-w-[220px]"
                            >
                              {clip.title}
                            </Link>
                            <span className="text-zinc-500">{clip.resolution}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-zinc-300">{clip.categoryName}</td>
                      <td className="py-3 px-4 text-zinc-400">{clip.licenseType}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-300">
                        {formatDuration(clip.durationSeconds)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-300">
                        {clip.views}
                      </td>
                      <td className="py-3 px-4 text-zinc-300 capitalize">{clip.status}</td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleToggleFeatured(clip)}
                            title={clip.isFeatured ? 'Remove from Featured' : 'Mark Featured'}
                            className={`p-2 rounded-lg transition-colors ${
                              clip.isFeatured
                                ? 'text-amber-400 bg-amber-500/10'
                                : 'text-zinc-400 hover:bg-white/10'
                            }`}
                          >
                            <Star className={`w-3.5 h-3.5 ${clip.isFeatured ? 'fill-current' : ''}`} />
                          </button>

                          <Link
                            to={`/admin/clips/${clip.id}/edit`}
                            title="Edit clip"
                            className="p-2 rounded-lg text-zinc-300 hover:bg-white/10 transition-colors"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </Link>

                          {confirmDeleteClipId === clip.id ? (
                            <button
                              type="button"
                              onClick={() => handleDeleteClip(clip.id)}
                              className="px-2.5 py-1 rounded bg-rose-600 text-white text-[11px] font-semibold"
                            >
                              Confirm
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteClipId(clip.id)}
                              title="Delete clip"
                              className="p-2 rounded-lg text-rose-400 hover:bg-rose-500/10 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : activeTab === 'categories' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 space-y-4">
            <form
              onSubmit={handleCreateCategory}
              className="p-6 rounded-2xl bg-[#111117] border border-white/10 space-y-4"
            >
              <h2 className="font-display text-lg font-semibold text-white">
                Add Category
              </h2>
              <div className="space-y-1.5">
                <label className="block text-xs text-zinc-300">Category Name</label>
                <input
                  type="text"
                  required
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="e.g. Sci-Fi"
                  className="w-full h-10 px-3 rounded-lg bg-[#181822] border border-white/10 text-xs text-white outline-none focus:border-violet-500"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs text-zinc-300">Description</label>
                <textarea
                  rows={3}
                  value={newCatDesc}
                  onChange={(e) => setNewCatDesc(e.target.value)}
                  placeholder="Short description of clips in this category..."
                  className="w-full p-3 rounded-lg bg-[#181822] border border-white/10 text-xs text-white outline-none focus:border-violet-500"
                />
              </div>
              <button
                type="submit"
                className="w-full h-10 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold transition-colors"
              >
                Create Category
              </button>
            </form>

            <div className="p-6 rounded-2xl bg-[#111117] border border-white/10 space-y-3">
              <h3 className="text-sm font-semibold text-white">Standard Taxonomy</h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Seed the 15 default categories (Action, Comedy, Romance, Bollywood, Hollywood, Documentary, etc.) into Firestore in one click.
              </p>
              <button
                type="button"
                onClick={handleInitCategories}
                className="w-full h-10 rounded-lg border border-white/15 hover:bg-white/5 text-xs font-medium text-zinc-200 transition-colors"
              >
                Initialize 15 Standard Categories
              </button>
            </div>
          </div>

          <div className="lg:col-span-8 rounded-2xl bg-[#111117] border border-white/10 divide-y divide-white/5">
            {categories.length === 0 ? (
              <div className="p-8 text-center text-xs text-zinc-400">
                No categories in Firestore yet. Click &ldquo;Initialize 15 Standard Categories&rdquo; or create one on the left.
              </div>
            ) : (
              categories.map((cat) => (
                <div key={cat.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  {editingCatId === cat.id ? (
                    <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={editingCatName}
                        onChange={(e) => setEditingCatName(e.target.value)}
                        className="h-9 px-3 rounded-lg bg-[#181822] border border-white/15 text-xs text-white"
                      />
                      <input
                        type="text"
                        value={editingCatDesc}
                        onChange={(e) => setEditingCatDesc(e.target.value)}
                        className="h-9 px-3 rounded-lg bg-[#181822] border border-white/15 text-xs text-white"
                      />
                    </div>
                  ) : (
                    <div>
                      <p className="text-sm font-medium text-white">
                        {cat.name}{' '}
                        <span className="text-xs font-mono text-zinc-500">/{cat.slug}</span>
                      </p>
                      <p className="text-xs text-zinc-400 mt-0.5">{cat.description}</p>
                    </div>
                  )}

                  <div className="flex items-center gap-2 shrink-0">
                    {editingCatId === cat.id ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleSaveEditCategory(cat.id)}
                          className="px-3 py-1.5 rounded-lg bg-violet-600 text-white text-xs font-medium"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingCatId(null)}
                          className="px-3 py-1.5 rounded-lg border border-white/15 text-xs text-zinc-300"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCatId(cat.id);
                            setEditingCatName(cat.name);
                            setEditingCatDesc(cat.description || '');
                          }}
                          className="p-2 rounded-lg text-zinc-300 hover:bg-white/10"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCategory(cat.id)}
                          className="p-2 rounded-lg text-rose-400 hover:bg-rose-500/10"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      ) : activeTab === 'homepage' ? (
        <form
          onSubmit={handleSaveHomepage}
          className="p-6 sm:p-8 rounded-2xl bg-[#111117] border border-white/10 space-y-6 max-w-3xl"
        >
          <div className="flex items-center gap-2 text-white">
            <LayoutTemplate className="w-5 h-5 text-violet-400" />
            <h2 className="font-display text-lg font-semibold">
              Manage Homepage Sections
            </h2>
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs text-zinc-300">Hero Headline</label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={120}
                value={settings.heroHeadline}
                onChange={(e) =>
                  setSettings((prev) => ({ ...prev, heroHeadline: e.target.value }))
                }
                className="w-full h-11 px-3.5 rounded-xl bg-[#181822] border border-white/10 text-sm text-white outline-none focus:border-violet-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs text-zinc-300">Hero Subheadline</label>
              <textarea
                rows={3}
                required
                minLength={3}
                maxLength={280}
                value={settings.heroSubheadline}
                onChange={(e) =>
                  setSettings((prev) => ({ ...prev, heroSubheadline: e.target.value }))
                }
                className="w-full p-3.5 rounded-xl bg-[#181822] border border-white/10 text-sm text-white outline-none focus:border-violet-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            {(
              [
                ['showFeaturedSection', 'Featured Clips'],
                ['showTrendingSection', 'Trending Clips'],
                ['showLatestSection', 'Latest Uploads'],
                ['showMostViewedSection', 'Most Viewed'],
                ['showRecommendedSection', 'Recommended Clips'],
                ['showCategoriesSection', 'Popular Categories'],
              ] as const
            ).map(([key, label]) => (
              <label
                key={key}
                className="flex items-center justify-between p-3.5 rounded-xl bg-[#181822] border border-white/10 cursor-pointer"
              >
                <span className="text-xs font-medium text-zinc-200">{label}</span>
                <input
                  type="checkbox"
                  checked={settings[key]}
                  onChange={(e) =>
                    setSettings((prev) => ({ ...prev, [key]: e.target.checked }))
                  }
                  className="w-4 h-4 accent-violet-600"
                />
              </label>
            ))}
          </div>

          <button
            type="submit"
            disabled={savingSettings}
            className="px-6 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold transition-colors disabled:opacity-50"
          >
            {savingSettings ? 'Saving...' : 'Save Homepage Settings'}
          </button>
        </form>
      ) : (
        <div className="rounded-2xl bg-[#111117] border border-white/10 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/10 text-zinc-400 bg-[#0d0d13]">
              <tr>
                <th className="py-3 px-4 font-medium">User</th>
                <th className="py-3 px-4 font-medium">Email</th>
                <th className="py-3 px-4 font-medium">Role</th>
                <th className="py-3 px-4 font-medium text-right">Access Control</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {users.map((u) => (
                <tr key={u.uid}>
                  <td className="py-3 px-4 font-medium text-white">{u.username}</td>
                  <td className="py-3 px-4 text-zinc-400">{u.email}</td>
                  <td className="py-3 px-4 capitalize text-zinc-300">{u.role}</td>
                  <td className="py-3 px-4 text-right">
                    {u.uid === user?.uid ? (
                      <span className="text-zinc-500">Current Session</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleToggleUserRole(u)}
                        className="px-3 py-1.5 rounded-lg border border-white/15 hover:bg-white/5 text-zinc-200 transition-colors"
                      >
                        {u.role === 'admin' ? 'Revoke Admin' : 'Grant Admin'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
