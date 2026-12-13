import { ALLOWED_EMBED_HOSTS, FILE_LIMITS } from './constants';

export function isValidDocumentId(id: string): boolean {
  return typeof id === 'string' && id.length >= 1 && id.length <= 128 && /^[a-zA-Z0-9_-]+$/.test(id);
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

export function isSafeMediaUrl(url: string): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/src/assets/images/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isAllowedEmbedUrl(url: string): boolean {
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol !== 'https:') return false;
    return ALLOWED_EMBED_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

export function normalizeEmbedUrl(url: string): string | null {
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();

    if (host === 'www.youtube.com' || host === 'youtube.com') {
      if (parsed.pathname === '/watch') {
        const videoId = parsed.searchParams.get('v');
        if (videoId && /^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
          return `https://www.youtube-nocookie.com/embed/${videoId}`;
        }
      }
      if (parsed.pathname.startsWith('/embed/')) {
        const id = parsed.pathname.split('/')[2];
        if (id && /^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
          return `https://www.youtube-nocookie.com/embed/${id}`;
        }
      }
    }

    if (host === 'youtu.be') {
      const id = parsed.pathname.replace(/^\/+/, '').split('/')[0];
      if (id && /^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
        return `https://www.youtube-nocookie.com/embed/${id}`;
      }
    }

    if (host === 'www.youtube-nocookie.com' && parsed.pathname.startsWith('/embed/')) {
      return parsed.toString();
    }

    if (host === 'player.vimeo.com' && parsed.pathname.startsWith('/video/')) {
      return parsed.toString();
    }

    if (host === 'archive.org' && parsed.pathname.startsWith('/embed/')) {
      return parsed.toString();
    }

    return null;
  } catch {
    return null;
  }
}

export function validateImageUpload(file: File, kind: 'thumbnail' | 'avatar'): string | null {
  if (!FILE_LIMITS.allowedImageTypes.includes(file.type)) {
    return 'Only JPEG, PNG, and WebP images are permitted.';
  }
  const maxBytes = kind === 'thumbnail' ? FILE_LIMITS.thumbnailMaxBytes : FILE_LIMITS.avatarMaxBytes;
  if (file.size > maxBytes) {
    const mb = Math.round(maxBytes / (1024 * 1024));
    return `File exceeds the ${mb} MB limit.`;
  }
  return null;
}

export function validateVideoUpload(file: File): string | null {
  if (!FILE_LIMITS.allowedVideoTypes.includes(file.type)) {
    return 'Only MP4, WebM, and QuickTime (.mov) video files are permitted.';
  }
  if (file.size > FILE_LIMITS.videoMaxBytes) {
    return 'Video exceeds the 500 MB upload limit.';
  }
  return null;
}

export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds || 0));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function formatCompactNumber(num: number): string {
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
  return String(num);
}

export function formatDate(dateInput?: { toDate?: () => Date } | Date | null): string {
  if (!dateInput) return 'Just now';
  const date = typeof (dateInput as { toDate?: () => Date }).toDate === 'function'
    ? (dateInput as { toDate: () => Date }).toDate()
    : dateInput instanceof Date
      ? dateInput
      : new Date();
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
