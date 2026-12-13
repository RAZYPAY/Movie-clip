import type { Timestamp } from 'firebase/firestore';

export type ClipResolution = '720p' | '1080p' | '2K' | '4K';
export type ClipStatus = 'published' | 'draft' | 'archived';
export type ClipEmbedType = 'direct' | 'embed';
export type ClipLicenseType =
  | 'Public Domain'
  | 'Creative Commons'
  | 'Licensed Studio'
  | 'Owner Upload';
export type HomepageSectionKey =
  | 'featured'
  | 'trending'
  | 'latest'
  | 'recommended'
  | 'standard';

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Clip {
  id: string;
  title: string;
  titleLower: string;
  description: string;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  thumbnailUrl: string;
  videoUrl: string;
  embedType: ClipEmbedType;
  durationSeconds: number;
  resolution: ClipResolution;
  tags: string[];
  licenseType: ClipLicenseType;
  rightsHolder: string;
  views: number;
  isFeatured: boolean;
  homepageSection: HomepageSectionKey;
  status: ClipStatus;
  createdBy: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface UserPublicProfile {
  uid: string;
  username: string;
  avatarUrl?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface UserPrivateProfile {
  uid: string;
  email: string;
  role: 'viewer' | 'admin';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface FavoriteRecord {
  id: string;
  userId: string;
  clipId: string;
  createdAt?: Timestamp;
}

export interface ClipViewRecord {
  id: string;
  userId: string;
  clipId: string;
  viewedAt?: Timestamp;
}

export interface SiteSettings {
  id: string;
  heroHeadline: string;
  heroSubheadline: string;
  showFeaturedSection: boolean;
  showTrendingSection: boolean;
  showLatestSection: boolean;
  showCategoriesSection: boolean;
  showMostViewedSection: boolean;
  showRecommendedSection: boolean;
  updatedAt?: Timestamp;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}
