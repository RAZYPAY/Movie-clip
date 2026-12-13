import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Upload } from 'lucide-react';
import {
  createClip,
  fetchCategories,
  fetchClipById,
  initializeStandardCategories,
  updateClip,
  uploadStorageAsset,
} from '../lib/firestoreApi';
import { LICENSE_TYPES, RESOLUTIONS } from '../lib/constants';
import { isSafeMediaUrl, normalizeEmbedUrl } from '../lib/validation';
import type {
  Category,
  ClipEmbedType,
  ClipLicenseType,
  ClipResolution,
  ClipStatus,
  HomepageSectionKey,
} from '../types/index';

export function ClipFormPage({ mode }: { mode: 'create' | 'edit' }) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [thumbProgress, setThumbProgress] = useState<number | null>(null);
  const [videoProgress, setVideoProgress] = useState<number | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [embedType, setEmbedType] = useState<ClipEmbedType>('direct');
  const [durationSeconds, setDurationSeconds] = useState(60);
  const [resolution, setResolution] = useState<ClipResolution>('1080p');
  const [tagsInput, setTagsInput] = useState('');
  const [licenseType, setLicenseType] = useState<ClipLicenseType>('Public Domain');
  const [rightsHolder, setRightsHolder] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);
  const [homepageSection, setHomepageSection] = useState<HomepageSectionKey>('latest');
  const [status, setStatus] = useState<ClipStatus>('published');
  const [rightsConfirmed, setRightsConfirmed] = useState(mode === 'edit');

  useEffect(() => {
    let active = true;
    async function loadData() {
      try {
        let cats = await fetchCategories();
        if (cats.length === 0) {
          await initializeStandardCategories();
          cats = await fetchCategories();
        }
        if (!active) return;
        setCategories(cats);

        if (mode === 'edit' && id) {
          const existing = await fetchClipById(id);
          if (!active) return;
          if (!existing) {
            setError('Clip not found.');
          } else {
            setTitle(existing.title);
            setDescription(existing.description);
            setCategoryId(existing.categoryId);
            setThumbnailUrl(existing.thumbnailUrl);
            setVideoUrl(existing.videoUrl);
            setEmbedType(existing.embedType);
            setDurationSeconds(existing.durationSeconds);
            setResolution(existing.resolution);
            setTagsInput((existing.tags || []).join(', '));
            setLicenseType(existing.licenseType);
            setRightsHolder(existing.rightsHolder);
            setIsFeatured(existing.isFeatured);
            setHomepageSection(existing.homepageSection);
            setStatus(existing.status);
          }
        } else if (cats.length > 0) {
          setCategoryId(cats[0].id);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load form data.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadData();
    return () => {
      active = false;
    };
  }, [id, mode]);

  async function handleThumbnailUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setThumbProgress(0);
    try {
      const url = await uploadStorageAsset(file, 'thumbnails', setThumbProgress);
      setThumbnailUrl(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Thumbnail upload failed.');
    } finally {
      setThumbProgress(null);
    }
  }

  async function handleVideoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);

    // Auto-read duration from local file metadata
    try {
      const objectUrl = URL.createObjectURL(file);
      const tempVideo = document.createElement('video');
      tempVideo.preload = 'metadata';
      tempVideo.onloadedmetadata = () => {
        if (Number.isFinite(tempVideo.duration) && tempVideo.duration >= 1) {
          setDurationSeconds(Math.round(tempVideo.duration));
        }
        URL.revokeObjectURL(objectUrl);
      };
      tempVideo.src = objectUrl;
    } catch {
      // Ignore metadata probe error
    }

    setVideoProgress(0);
    try {
      const url = await uploadStorageAsset(file, 'authorized-videos', setVideoProgress);
      setVideoUrl(url);
      setEmbedType('direct');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Video upload failed.');
    } finally {
      setVideoProgress(null);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!rightsConfirmed) {
      setError('Please confirm that this clip is licensed, public-domain, or owner-authorized.');
      return;
    }
    const selectedCategory = categories.find((c) => c.id === categoryId);
    if (!selectedCategory) {
      setError('Please select a valid category.');
      return;
    }
    if (!isSafeMediaUrl(thumbnailUrl)) {
      setError('Thumbnail URL must be a valid HTTPS URL or uploaded asset.');
      return;
    }

    let finalVideoUrl = videoUrl.trim();
    if (embedType === 'embed') {
      const normalized = normalizeEmbedUrl(finalVideoUrl);
      if (!normalized) {
        setError(
          'Embed URL must be from YouTube (youtube.com / youtube-nocookie.com), Vimeo (player.vimeo.com), or Internet Archive (archive.org/embed).',
        );
        return;
      }
      finalVideoUrl = normalized;
    } else if (!isSafeMediaUrl(finalVideoUrl)) {
      setError('Direct video URL must use HTTPS.');
      return;
    }

    const tags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0 && t.length <= 40)
      .slice(0, 12);

    setSubmitting(true);
    try {
      const payload = {
        title,
        description,
        categoryId: selectedCategory.id,
        categoryName: selectedCategory.name,
        categorySlug: selectedCategory.slug,
        thumbnailUrl,
        videoUrl: finalVideoUrl,
        embedType,
        durationSeconds,
        resolution,
        tags,
        licenseType,
        rightsHolder: rightsHolder || 'Verified Rights Holder',
        isFeatured,
        homepageSection,
        status,
      };

      if (mode === 'create') {
        const created = await createClip(payload);
        navigate(`/clips/${created.id}`);
      } else if (id) {
        await updateClip(id, payload);
        navigate(`/clips/${id}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save clip.');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-10">
        <div className="h-96 rounded-2xl bg-[#111117] border border-white/10 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <Link
        to="/admin"
        className="inline-flex items-center gap-2 text-xs font-medium text-zinc-400 hover:text-white transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Admin Studio
      </Link>

      <div className="p-6 sm:p-8 rounded-2xl bg-[#111117] border border-white/10 space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">
            {mode === 'create' ? 'Add Authorized Movie Clip' : 'Edit Movie Clip'}
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Upload owner-authorized media or link a verified public-domain / permitted embed source.
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-start gap-2.5 text-xs text-rose-300">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2 space-y-1.5">
              <label className="block text-xs font-medium text-zinc-300">Clip Title</label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={160}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Night Train Station — Public Domain Restoration"
                className="w-full h-11 px-3.5 rounded-xl bg-[#181822] border border-white/10 focus:border-violet-500 text-sm text-white outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-zinc-300">Category</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-[#181822] border border-white/10 text-sm text-white outline-none focus:border-violet-500"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-zinc-300">Resolution</label>
              <select
                value={resolution}
                onChange={(e) => setResolution(e.target.value as ClipResolution)}
                className="w-full h-11 px-3.5 rounded-xl bg-[#181822] border border-white/10 text-sm text-white outline-none focus:border-violet-500"
              >
                {RESOLUTIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-zinc-300">Description</label>
            <textarea
              rows={4}
              maxLength={2000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Scene context, archival source, or production notes..."
              className="w-full p-3.5 rounded-xl bg-[#181822] border border-white/10 focus:border-violet-500 text-sm text-white outline-none"
            />
          </div>

          {/* Thumbnail Upload or URL */}
          <div className="p-4 rounded-xl bg-[#161620] border border-white/10 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label className="text-xs font-semibold text-zinc-200">
                Thumbnail Image (Upload max 5MB or HTTPS URL)
              </label>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs text-white cursor-pointer w-fit">
                <Upload className="w-3.5 h-3.5" />
                <span>
                  {thumbProgress !== null ? `Uploading ${thumbProgress}%` : 'Upload Thumbnail'}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleThumbnailUpload}
                  className="sr-only"
                />
              </label>
            </div>
            <input
              type="text"
              required
              value={thumbnailUrl}
              onChange={(e) => setThumbnailUrl(e.target.value)}
              placeholder="https://... or /src/assets/images/..."
              className="w-full h-10 px-3 rounded-lg bg-[#111117] border border-white/10 text-xs text-white outline-none focus:border-violet-500"
            />
          </div>

          {/* Video Upload or URL */}
          <div className="p-4 rounded-xl bg-[#161620] border border-white/10 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label className="text-xs font-semibold text-zinc-200">
                Authorized Video Source (MP4/WebM max 500MB or Permitted Embed)
              </label>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-medium text-white cursor-pointer w-fit">
                <Upload className="w-3.5 h-3.5" />
                <span>
                  {videoProgress !== null ? `Uploading ${videoProgress}%` : 'Upload Video File'}
                </span>
                <input
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime"
                  onChange={handleVideoUpload}
                  className="sr-only"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={embedType}
                onChange={(e) => setEmbedType(e.target.value as ClipEmbedType)}
                className="h-10 px-3 rounded-lg bg-[#111117] border border-white/10 text-xs text-white outline-none"
              >
                <option value="direct">Direct MP4 / WebM URL</option>
                <option value="embed">Permitted Embed (YouTube/Vimeo/Archive)</option>
              </select>
              <input
                type="text"
                required
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="https://..."
                className="sm:col-span-2 h-10 px-3 rounded-lg bg-[#111117] border border-white/10 text-xs text-white outline-none focus:border-violet-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-zinc-300">
                Duration (seconds)
              </label>
              <input
                type="number"
                min={1}
                max={36000}
                required
                value={durationSeconds}
                onChange={(e) => setDurationSeconds(Number(e.target.value))}
                className="w-full h-10 px-3 rounded-lg bg-[#181822] border border-white/10 text-xs text-white font-mono outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-zinc-300">License Type</label>
              <select
                value={licenseType}
                onChange={(e) => setLicenseType(e.target.value as ClipLicenseType)}
                className="w-full h-10 px-3 rounded-lg bg-[#181822] border border-white/10 text-xs text-white outline-none"
              >
                {LICENSE_TYPES.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-zinc-300">Rights Holder</label>
              <input
                type="text"
                required
                maxLength={160}
                value={rightsHolder}
                onChange={(e) => setRightsHolder(e.target.value)}
                placeholder="Studio / Archivist / Public Domain"
                className="w-full h-10 px-3 rounded-lg bg-[#181822] border border-white/10 text-xs text-white outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-zinc-300">
                Tags (comma separated)
              </label>
              <input
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="noir, dialogue, monochrome"
                className="w-full h-10 px-3 rounded-lg bg-[#181822] border border-white/10 text-xs text-white outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-zinc-300">
                Homepage Section
              </label>
              <select
                value={homepageSection}
                onChange={(e) => setHomepageSection(e.target.value as HomepageSectionKey)}
                className="w-full h-10 px-3 rounded-lg bg-[#181822] border border-white/10 text-xs text-white outline-none"
              >
                <option value="featured">Featured</option>
                <option value="trending">Trending</option>
                <option value="latest">Latest Uploads</option>
                <option value="recommended">Recommended</option>
                <option value="standard">Standard Library Only</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-zinc-300">Publish Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ClipStatus)}
                className="w-full h-10 px-3 rounded-lg bg-[#181822] border border-white/10 text-xs text-white outline-none"
              >
                <option value="published">Published</option>
                <option value="draft">Draft</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <label className="flex items-center gap-2.5 text-xs text-zinc-200 cursor-pointer">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="w-4 h-4 accent-violet-600"
              />
              <span>Highlight in Featured Clips carousel & hero spotlight</span>
            </label>

            <label className="flex items-start gap-2.5 text-xs text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={rightsConfirmed}
                onChange={(e) => setRightsConfirmed(e.target.checked)}
                className="w-4 h-4 mt-0.5 accent-rose-600"
              />
              <span>
                I verify that this clip is legally licensed, public-domain, Creative Commons, or uploaded with explicit rights-holder authorization.
              </span>
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/10">
            <Link
              to="/admin"
              className="px-5 py-2.5 rounded-xl border border-white/15 text-xs font-medium text-zinc-300 hover:text-white"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting || thumbProgress !== null || videoProgress !== null}
              className="px-6 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold transition-colors disabled:opacity-50"
            >
              {submitting
                ? 'Saving Clip...'
                : mode === 'create'
                  ? 'Publish Clip'
                  : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
