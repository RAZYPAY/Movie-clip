import type { SiteSettings } from '../types/index';

export const BOOTSTRAP_ADMIN_EMAIL = 'chandankumar994206429@gmail.com';

export const ASSETS = {
  heroCinemaStage: '/src/assets/images/hero_cinema_stage_1797112599697.jpg',
  emptyReelVault: '/src/assets/images/empty_reel_vault_1797112600744.jpg',
  categoryCinematic: '/src/assets/images/category_cinematic_1797112601225.jpg',
  avatarCurator: '/src/assets/images/avatar_curator_1797112600563.jpg',
} as const;

export const STANDARD_CATEGORIES: Array<{ name: string; slug: string; description: string }> = [
  { name: 'Action', slug: 'action', description: 'High-intensity stunt choreography, chases, and kinetic cinema.' },
  { name: 'Comedy', slug: 'comedy', description: 'Precision timing, ensemble banter, and comedic sequences.' },
  { name: 'Romance', slug: 'romance', description: 'Intimate dramatic moments and classic romantic arcs.' },
  { name: 'Emotional', slug: 'emotional', description: 'Resonant character performances and heartfelt turning points.' },
  { name: 'Sad', slug: 'sad', description: 'Melancholic, reflective, and poignant cinema scenes.' },
  { name: 'Horror', slug: 'horror', description: 'Atmospheric suspense, shadow play, and genre tension.' },
  { name: 'Thriller', slug: 'thriller', description: 'High-stakes mystery, intrigue, and tight pacing.' },
  { name: 'Motivation', slug: 'motivation', description: 'Uplifting speeches, perseverance, and breakthrough arcs.' },
  { name: 'Dialogue', slug: 'dialogue', description: 'Memorable monologues and razor-sharp screenplay exchanges.' },
  { name: 'Cinematic', slug: 'cinematic', description: 'Arresting visual framing, lighting, and landscape studies.' },
  { name: 'Bollywood', slug: 'bollywood', description: 'Authorized Hindi cinema musical and dramatic sequences.' },
  { name: 'Hollywood', slug: 'hollywood', description: 'Public-domain and licensed studio motion picture clips.' },
  { name: 'South Indian', slug: 'south-indian', description: 'Authorized Tamil, Telugu, Malayalam, and Kannada clips.' },
  { name: 'Documentary', slug: 'documentary', description: 'Archival non-fiction, wildlife, and historical footage.' },
  { name: 'Other', slug: 'other', description: 'Experimental shorts, archival reels, and curated selections.' },
];

export const DEFAULT_SITE_SETTINGS: Omit<SiteSettings, 'updatedAt'> = {
  id: 'homepage',
  heroHeadline: 'Licensed & Public-Domain Cinema, Indexed by Scene.',
  heroSubheadline:
    'Discover, organize, and stream authorized movie clips, archival reels, and verified filmmaker uploads across 15+ curated genres.',
  showFeaturedSection: true,
  showTrendingSection: true,
  showLatestSection: true,
  showCategoriesSection: true,
  showMostViewedSection: true,
  showRecommendedSection: true,
};

export const RESOLUTIONS = ['720p', '1080p', '2K', '4K'] as const;
export const LICENSE_TYPES = [
  'Public Domain',
  'Creative Commons',
  'Licensed Studio',
  'Owner Upload',
] as const;

export const ALLOWED_EMBED_HOSTS = new Set([
  'www.youtube-nocookie.com',
  'www.youtube.com',
  'youtube.com',
  'youtu.be',
  'player.vimeo.com',
  'archive.org',
]);

export const FILE_LIMITS = {
  thumbnailMaxBytes: 5 * 1024 * 1024, // 5 MB
  videoMaxBytes: 500 * 1024 * 1024, // 500 MB
  avatarMaxBytes: 2 * 1024 * 1024, // 2 MB
  allowedImageTypes: ['image/jpeg', 'image/png', 'image/webp'],
  allowedVideoTypes: ['video/mp4', 'video/webm', 'video/quicktime'],
};
