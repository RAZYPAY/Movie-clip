import {
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  updateDoc,
  where,
  type DocumentData,
  type QueryConstraint,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { auth, db, handleFirestoreError, storage } from './firebase';
import { DEFAULT_SITE_SETTINGS, STANDARD_CATEGORIES } from './constants';
import {
  isSafeMediaUrl,
  slugify,
  validateImageUpload,
  validateVideoUpload,
} from './validation';
import {
  OperationType,
  type Category,
  type Clip,
  type ClipEmbedType,
  type ClipLicenseType,
  type ClipResolution,
  type ClipStatus,
  type HomepageSectionKey,
  type SiteSettings,
  type UserPrivateProfile,
  type UserPublicProfile,
} from '../types/index';

export type ClipSortOption = 'latest' | 'popular' | 'title' | 'duration';
export type DurationFilterOption = 'all' | 'short' | 'medium' | 'long';
export type DateFilterOption = 'all' | '24h' | '7d' | '30d';

export interface ClipsQueryOptions {
  categorySlug?: string;
  sortBy?: ClipSortOption;
  searchQuery?: string;
  durationFilter?: DurationFilterOption;
  dateFilter?: DateFilterOption;
  resolutionFilter?: string;
  licenseFilter?: string;
  pageSize?: number;
  cursor?: QueryDocumentSnapshot<DocumentData> | null;
  includeNonPublished?: boolean;
}

export interface ClipsPageResult {
  clips: Clip[];
  lastCursor: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
}

export async function fetchCategories(): Promise<Category[]> {
  try {
    const q = query(collection(db, 'categories'), orderBy('name', 'asc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Category);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'categories');
  }
}

export async function initializeStandardCategories(): Promise<number> {
  const existing = await fetchCategories();
  const existingSlugs = new Set(existing.map((c) => c.slug));
  let created = 0;

  for (const cat of STANDARD_CATEGORIES) {
    if (existingSlugs.has(cat.slug)) continue;
    const id = `cat_${cat.slug}`;
    try {
      await setDoc(doc(db, 'categories', id), {
        id,
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      created += 1;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `categories/${id}`);
    }
  }
  return created;
}

export async function createCategory(name: string, description: string): Promise<Category> {
  const cleanName = name.trim();
  const slug = slugify(cleanName);
  if (cleanName.length < 2 || slug.length < 2) {
    throw new Error('Category name must be at least 2 alphanumeric characters.');
  }
  const id = `cat_${slug}_${Date.now().toString(36)}`;
  const payload = {
    id,
    name: cleanName,
    slug,
    description: description.trim().slice(0, 300),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'categories', id), payload);
    const snap = await getDoc(doc(db, 'categories', id));
    return snap.data() as Category;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `categories/${id}`);
  }
}

export async function updateCategory(
  id: string,
  name: string,
  description: string,
): Promise<void> {
  const cleanName = name.trim();
  const slug = slugify(cleanName);
  if (cleanName.length < 2 || slug.length < 2) {
    throw new Error('Category name must be at least 2 characters.');
  }
  try {
    await updateDoc(doc(db, 'categories', id), {
      name: cleanName,
      slug,
      description: description.trim().slice(0, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `categories/${id}`);
  }
}

export async function deleteCategory(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'categories', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `categories/${id}`);
  }
}

export async function fetchSiteSettings(): Promise<SiteSettings> {
  try {
    const snap = await getDoc(doc(db, 'site_settings', 'homepage'));
    if (snap.exists()) {
      return snap.data() as SiteSettings;
    }
    return DEFAULT_SITE_SETTINGS;
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}

export async function saveSiteSettings(
  settings: Omit<SiteSettings, 'id' | 'updatedAt'>,
): Promise<void> {
  const refDoc = doc(db, 'site_settings', 'homepage');
  try {
    const snap = await getDoc(refDoc);
    if (snap.exists()) {
      await updateDoc(refDoc, {
        ...settings,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(refDoc, {
        id: 'homepage',
        ...settings,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'site_settings/homepage');
  }
}

function matchesClientFilters(clip: Clip, options: ClipsQueryOptions): boolean {
  if (options.searchQuery && options.searchQuery.trim().length > 0) {
    const needle = options.searchQuery.trim().toLowerCase();
    const haystack = [
      clip.title,
      clip.description,
      clip.categoryName,
      clip.rightsHolder,
      ...(clip.tags || []),
    ]
      .join(' ')
      .toLowerCase();
    if (!haystack.includes(needle)) return false;
  }

  if (options.durationFilter && options.durationFilter !== 'all') {
    if (options.durationFilter === 'short' && clip.durationSeconds >= 60) return false;
    if (
      options.durationFilter === 'medium' &&
      (clip.durationSeconds < 60 || clip.durationSeconds > 300)
    ) {
      return false;
    }
    if (options.durationFilter === 'long' && clip.durationSeconds <= 300) return false;
  }

  if (options.dateFilter && options.dateFilter !== 'all' && clip.createdAt) {
    const createdMs = clip.createdAt.toMillis();
    const nowMs = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;
    if (options.dateFilter === '24h' && nowMs - createdMs > dayMs) return false;
    if (options.dateFilter === '7d' && nowMs - createdMs > 7 * dayMs) return false;
    if (options.dateFilter === '30d' && nowMs - createdMs > 30 * dayMs) return false;
  }

  if (options.resolutionFilter && options.resolutionFilter !== 'all') {
    if (clip.resolution !== options.resolutionFilter) return false;
  }

  if (options.licenseFilter && options.licenseFilter !== 'all') {
    if (clip.licenseType !== options.licenseFilter) return false;
  }

  return true;
}

export async function fetchClipsPage(options: ClipsQueryOptions = {}): Promise<ClipsPageResult> {
  const pageSize = options.pageSize ?? 12;
  const hasSecondaryFilters = Boolean(
    options.searchQuery?.trim() ||
      (options.durationFilter && options.durationFilter !== 'all') ||
      (options.dateFilter && options.dateFilter !== 'all') ||
      (options.resolutionFilter && options.resolutionFilter !== 'all') ||
      (options.licenseFilter && options.licenseFilter !== 'all'),
  );

  // Fetch slightly larger batch when secondary client-side text/duration filtering is active
  const batchLimit = hasSecondaryFilters ? Math.min(pageSize * 4, 100) : pageSize + 1;
  const constraints: QueryConstraint[] = [];

  if (!options.includeNonPublished) {
    constraints.push(where('status', '==', 'published'));
  }

  if (options.categorySlug && options.categorySlug !== 'all') {
    constraints.push(where('categorySlug', '==', options.categorySlug));
  }

  switch (options.sortBy) {
    case 'popular':
      constraints.push(orderBy('views', 'desc'));
      break;
    case 'title':
      constraints.push(orderBy('titleLower', 'asc'));
      break;
    case 'duration':
      constraints.push(orderBy('durationSeconds', 'desc'));
      break;
    case 'latest':
    default:
      constraints.push(orderBy('createdAt', 'desc'));
      break;
  }

  if (options.cursor) {
    constraints.push(startAfter(options.cursor));
  }

  constraints.push(limit(batchLimit));

  try {
    const snap = await getDocs(query(collection(db, 'clips'), ...constraints));
    const docs = snap.docs;
    const rawClips = docs.map((d) => d.data() as Clip);
    const filtered = hasSecondaryFilters
      ? rawClips.filter((clip) => matchesClientFilters(clip, options))
      : rawClips;

    const sliced = filtered.slice(0, pageSize);
    const hasMore = hasSecondaryFilters
      ? docs.length === batchLimit
      : docs.length > pageSize;
    const lastDoc = docs.length > 0 ? docs[Math.min(docs.length - 1, pageSize - 1)] : null;

    return {
      clips: sliced,
      lastCursor: lastDoc,
      hasMore,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'clips');
  }
}

export async function fetchHomepageData(): Promise<{
  featured: Clip[];
  trending: Clip[];
  latest: Clip[];
  mostViewed: Clip[];
  recommended: Clip[];
  categories: Category[];
  settings: SiteSettings;
}> {
  try {
    const [latestSnap, popularSnap, categories, settings] = await Promise.all([
      getDocs(
        query(
          collection(db, 'clips'),
          where('status', '==', 'published'),
          orderBy('createdAt', 'desc'),
          limit(24),
        ),
      ),
      getDocs(
        query(
          collection(db, 'clips'),
          where('status', '==', 'published'),
          orderBy('views', 'desc'),
          limit(24),
        ),
      ),
      fetchCategories(),
      fetchSiteSettings(),
    ]);

    const latestClips = latestSnap.docs.map((d) => d.data() as Clip);
    const popularClips = popularSnap.docs.map((d) => d.data() as Clip);

    const featured = latestClips.filter(
      (c) => c.isFeatured || c.homepageSection === 'featured',
    );
    const trending = popularClips.filter(
      (c) => c.homepageSection === 'trending' || c.views >= 0,
    );
    const recommended = latestClips.filter(
      (c) => c.homepageSection === 'recommended' || c.isFeatured,
    );

    return {
      featured: featured.slice(0, 6),
      trending: trending.slice(0, 8),
      latest: latestClips.slice(0, 8),
      mostViewed: popularClips.slice(0, 8),
      recommended: (recommended.length > 0 ? recommended : latestClips).slice(0, 8),
      categories,
      settings,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'clips');
  }
}

export async function fetchClipById(clipId: string): Promise<Clip | null> {
  try {
    const snap = await getDoc(doc(db, 'clips', clipId));
    if (!snap.exists()) return null;
    return snap.data() as Clip;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `clips/${clipId}`);
  }
}

export async function fetchClipsByIds(clipIds: string[]): Promise<Clip[]> {
  if (clipIds.length === 0) return [];
  const results: Clip[] = [];
  // Fetch individually in bounded batches of up to 30 favorites
  const limited = clipIds.slice(0, 30);
  await Promise.all(
    limited.map(async (id) => {
      try {
        const snap = await getDoc(doc(db, 'clips', id));
        if (snap.exists()) {
          const clip = snap.data() as Clip;
          if (clip.status === 'published') {
            results.push(clip);
          }
        }
      } catch {
        // Ignore unavailable or draft clips in user favorites
      }
    }),
  );
  return results;
}

export async function recordClipView(clipId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;

  try {
    await updateDoc(doc(db, 'clips', clipId), {
      views: increment(1),
    });

    const viewId = `v_${user.uid.slice(0, 12)}_${clipId.slice(0, 16)}_${Date.now().toString(36)}`;
    await setDoc(doc(db, 'views', viewId), {
      id: viewId,
      userId: user.uid,
      clipId,
      viewedAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking playback view tracking
  }
}

export interface ClipInputPayload {
  title: string;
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
  isFeatured: boolean;
  homepageSection: HomepageSectionKey;
  status: ClipStatus;
}

export async function createClip(input: ClipInputPayload): Promise<Clip> {
  const user = auth.currentUser;
  if (!user) throw new Error('Authentication required.');
  if (!isSafeMediaUrl(input.thumbnailUrl) || !isSafeMediaUrl(input.videoUrl)) {
    throw new Error('Thumbnail and video URLs must use HTTPS or valid asset paths.');
  }

  const clipId = `clip_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  const payload = {
    id: clipId,
    title: input.title.trim(),
    titleLower: input.title.trim().toLowerCase(),
    description: input.description.trim(),
    categoryId: input.categoryId,
    categoryName: input.categoryName,
    categorySlug: input.categorySlug,
    thumbnailUrl: input.thumbnailUrl.trim(),
    videoUrl: input.videoUrl.trim(),
    embedType: input.embedType,
    durationSeconds: Math.max(1, Math.round(input.durationSeconds)),
    resolution: input.resolution,
    tags: input.tags.slice(0, 12),
    licenseType: input.licenseType,
    rightsHolder: input.rightsHolder.trim(),
    views: 0,
    isFeatured: input.isFeatured,
    homepageSection: input.homepageSection,
    status: input.status,
    createdBy: user.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'clips', clipId), payload);
    const snap = await getDoc(doc(db, 'clips', clipId));
    return snap.data() as Clip;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `clips/${clipId}`);
  }
}

export async function updateClip(clipId: string, input: ClipInputPayload): Promise<void> {
  if (!isSafeMediaUrl(input.thumbnailUrl) || !isSafeMediaUrl(input.videoUrl)) {
    throw new Error('Thumbnail and video URLs must use HTTPS or valid asset paths.');
  }
  try {
    await updateDoc(doc(db, 'clips', clipId), {
      title: input.title.trim(),
      titleLower: input.title.trim().toLowerCase(),
      description: input.description.trim(),
      categoryId: input.categoryId,
      categoryName: input.categoryName,
      categorySlug: input.categorySlug,
      thumbnailUrl: input.thumbnailUrl.trim(),
      videoUrl: input.videoUrl.trim(),
      embedType: input.embedType,
      durationSeconds: Math.max(1, Math.round(input.durationSeconds)),
      resolution: input.resolution,
      tags: input.tags.slice(0, 12),
      licenseType: input.licenseType,
      rightsHolder: input.rightsHolder.trim(),
      isFeatured: input.isFeatured,
      homepageSection: input.homepageSection,
      status: input.status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `clips/${clipId}`);
  }
}

export async function deleteClip(clipId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'clips', clipId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `clips/${clipId}`);
  }
}

export async function fetchAdminAnalytics(): Promise<{
  totalClips: number;
  totalCategories: number;
  totalUsers: number;
  totalViews: number;
}> {
  try {
    const [clipsCountSnap, catsCountSnap, usersCountSnap, clipsSampleSnap] = await Promise.all([
      getCountFromServer(collection(db, 'clips')),
      getCountFromServer(collection(db, 'categories')),
      getCountFromServer(collection(db, 'users')),
      getDocs(query(collection(db, 'clips'), orderBy('views', 'desc'), limit(200))),
    ]);

    let totalViews = 0;
    clipsSampleSnap.forEach((d) => {
      const v = d.data().views;
      if (typeof v === 'number') totalViews += v;
    });

    return {
      totalClips: clipsCountSnap.data().count,
      totalCategories: catsCountSnap.data().count,
      totalUsers: usersCountSnap.data().count,
      totalViews,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'clips');
  }
}

export interface AdminUserRow {
  uid: string;
  username: string;
  email: string;
  role: 'viewer' | 'admin';
  avatarUrl?: string;
}

export async function fetchAdminUsers(): Promise<AdminUserRow[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users'), limit(100)));
    const rows = await Promise.all(
      snap.docs.map(async (d) => {
        const pub = d.data() as UserPublicProfile;
        let priv: UserPrivateProfile | null = null;
        try {
          const privSnap = await getDoc(doc(db, 'users', pub.uid, 'private', 'info'));
          if (privSnap.exists()) {
            priv = privSnap.data() as UserPrivateProfile;
          }
        } catch {
          priv = null;
        }
        return {
          uid: pub.uid,
          username: pub.username,
          email: priv?.email || 'Hidden',
          role: priv?.role || 'viewer',
          avatarUrl: pub.avatarUrl,
        } satisfies AdminUserRow;
      }),
    );
    return rows;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

export async function setUserAdminRole(
  targetUid: string,
  email: string,
  makeAdmin: boolean,
): Promise<void> {
  try {
    const adminRef = doc(db, 'admins', targetUid);
    const privRef = doc(db, 'users', targetUid, 'private', 'info');

    if (makeAdmin) {
      await setDoc(adminRef, {
        uid: targetUid,
        email,
        grantedAt: serverTimestamp(),
      });
    } else {
      await deleteDoc(adminRef);
    }

    const privSnap = await getDoc(privRef);
    if (privSnap.exists()) {
      await updateDoc(privRef, {
        role: makeAdmin ? 'admin' : 'viewer',
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `admins/${targetUid}`);
  }
}

export async function uploadStorageAsset(
  file: File,
  bucket: 'thumbnails' | 'authorized-videos' | 'avatars',
  onProgress?: (pct: number) => void,
): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('Authentication required for uploads.');

  const validationError =
    bucket === 'authorized-videos'
      ? validateVideoUpload(file)
      : validateImageUpload(file, bucket === 'thumbnails' ? 'thumbnail' : 'avatar');

  if (validationError) {
    throw new Error(validationError);
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
  const path = `${bucket}/${user.uid}/${Date.now()}_${safeName}`;
  const storageRef = ref(storage, path);

  return new Promise<string>((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, file, {
      contentType: file.type,
    });

    task.on(
      'state_changed',
      (snapshot) => {
        if (onProgress && snapshot.totalBytes > 0) {
          const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
          onProgress(pct);
        }
      },
      (error) => {
        reject(new Error(error.message || 'File upload failed.'));
      },
      async () => {
        try {
          const url = await getDownloadURL(task.snapshot.ref);
          resolve(url);
        } catch (err) {
          reject(err);
        }
      },
    );
  });
}
