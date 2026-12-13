import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError } from '../lib/firebase';
import { ASSETS, BOOTSTRAP_ADMIN_EMAIL } from '../lib/constants';
import { isSafeMediaUrl } from '../lib/validation';
import {
  OperationType,
  type UserPrivateProfile,
  type UserPublicProfile,
} from '../types/index';

interface AuthContextValue {
  authReady: boolean;
  user: User | null;
  publicProfile: UserPublicProfile | null;
  privateProfile: UserPrivateProfile | null;
  isAdmin: boolean;
  favoriteIds: Set<string>;
  favoritesLoading: boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (username: string, email: string, password: string) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  resendVerification: () => Promise<void>;
  signOutUser: () => Promise<void>;
  toggleFavorite: (clipId: string) => Promise<boolean>;
  updateUserProfile: (username: string, avatarUrl: string) => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [publicProfile, setPublicProfile] = useState<UserPublicProfile | null>(null);
  const [privateProfile, setPrivateProfile] = useState<UserPrivateProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [favoritesLoading, setFavoritesLoading] = useState(false);

  const syncUserDocuments = useCallback(async (firebaseUser: User) => {
    const uid = firebaseUser.uid;
    const isBootstrap =
      firebaseUser.emailVerified &&
      firebaseUser.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();

    const publicRef = doc(db, 'users', uid);
    const privateRef = doc(db, 'users', uid, 'private', 'info');

    let pubData: UserPublicProfile | null = null;
    let privData: UserPrivateProfile | null = null;

    try {
      const [pubSnap, privSnap] = await Promise.all([getDoc(publicRef), getDoc(privateRef)]);

      if (pubSnap.exists()) {
        pubData = pubSnap.data() as UserPublicProfile;
      } else if (firebaseUser.emailVerified) {
        const cleanName = (
          firebaseUser.displayName ||
          firebaseUser.email?.split('@')[0] ||
          'Cinephile'
        )
          .trim()
          .slice(0, 60);
        const safeAvatar =
          firebaseUser.photoURL && isSafeMediaUrl(firebaseUser.photoURL)
            ? firebaseUser.photoURL
            : ASSETS.avatarCurator;

        await setDoc(publicRef, {
          uid,
          username: cleanName.length >= 2 ? cleanName : 'Cinephile',
          avatarUrl: safeAvatar,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        const createdSnap = await getDoc(publicRef);
        pubData = createdSnap.exists() ? (createdSnap.data() as UserPublicProfile) : null;
      }

      if (privSnap.exists()) {
        privData = privSnap.data() as UserPrivateProfile;
      } else if (firebaseUser.emailVerified && firebaseUser.email) {
        await setDoc(privateRef, {
          uid,
          email: firebaseUser.email,
          role: isBootstrap ? 'admin' : 'viewer',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        const createdPrivSnap = await getDoc(privateRef);
        privData = createdPrivSnap.exists() ? (createdPrivSnap.data() as UserPrivateProfile) : null;
      }
    } catch (error) {
      console.error('Profile sync issue:', error);
    }

    let adminFlag = Boolean(isBootstrap);
    if (!adminFlag && firebaseUser.emailVerified) {
      try {
        const adminSnap = await getDoc(doc(db, 'admins', uid));
        adminFlag = adminSnap.exists() || privData?.role === 'admin';
      } catch {
        adminFlag = privData?.role === 'admin';
      }
    }

    setPublicProfile(pubData);
    setPrivateProfile(privData);
    setIsAdmin(adminFlag);
  }, []);

  const loadFavorites = useCallback(async (uid: string) => {
    setFavoritesLoading(true);
    try {
      const q = query(
        collection(db, 'favorites'),
        where('userId', '==', uid),
        limit(200),
      );
      const snap = await getDocs(q);
      const next = new Set<string>();
      snap.forEach((d) => {
        const data = d.data();
        if (typeof data.clipId === 'string') {
          next.add(data.clipId);
        }
      });
      setFavoriteIds(next);
    } catch (error) {
      console.error('Failed to load favorites:', error);
      setFavoriteIds(new Set());
    } finally {
      setFavoritesLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      try {
        if (nextUser) {
          await syncUserDocuments(nextUser);
          await loadFavorites(nextUser.uid);
        } else {
          setPublicProfile(null);
          setPrivateProfile(null);
          setIsAdmin(false);
          setFavoriteIds(new Set());
        }
      } catch (err) {
        console.error('Auth state synchronization error:', err);
      } finally {
        setAuthReady(true);
      }
    });
    return unsubscribe;
  }, [loadFavorites, syncUserDocuments]);

  const signInWithGoogle = useCallback(async () => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    await signInWithPopup(auth, provider);
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  }, []);

  const registerWithEmail = useCallback(
    async (username: string, email: string, password: string) => {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(cred.user, { displayName: username.trim().slice(0, 60) });
      await sendEmailVerification(cred.user);
    },
    [],
  );

  const sendPasswordReset = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const resendVerification = useCallback(async () => {
    if (!auth.currentUser) throw new Error('No signed-in user found.');
    await sendEmailVerification(auth.currentUser);
  }, []);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
  }, []);

  const toggleFavorite = useCallback(
    async (clipId: string): Promise<boolean> => {
      if (!user) {
        throw new Error('Please sign in to save favorite clips.');
      }
      if (!user.emailVerified) {
        throw new Error('Please verify your email address before saving favorites.');
      }
      const favoriteId = `${user.uid}_${clipId}`;
      const favRef = doc(db, 'favorites', favoriteId);
      const currentlyFavorited = favoriteIds.has(clipId);

      try {
        if (currentlyFavorited) {
          await deleteDoc(favRef);
          setFavoriteIds((prev) => {
            const copy = new Set(prev);
            copy.delete(clipId);
            return copy;
          });
          return false;
        } else {
          await setDoc(favRef, {
            id: favoriteId,
            userId: user.uid,
            clipId,
            createdAt: serverTimestamp(),
          });
          setFavoriteIds((prev) => {
            const copy = new Set(prev);
            copy.add(clipId);
            return copy;
          });
          return true;
        }
      } catch (error) {
        handleFirestoreError(
          error,
          currentlyFavorited ? OperationType.DELETE : OperationType.CREATE,
          `favorites/${favoriteId}`,
        );
      }
    },
    [favoriteIds, user],
  );

  const updateUserProfile = useCallback(
    async (username: string, avatarUrl: string) => {
      if (!user) throw new Error('You must be signed in.');
      if (!user.emailVerified) {
        throw new Error('Please verify your email before updating your profile.');
      }
      const cleanName = username.trim();
      if (cleanName.length < 2 || cleanName.length > 60) {
        throw new Error('Username must be between 2 and 60 characters.');
      }
      const cleanAvatar = avatarUrl.trim() || ASSETS.avatarCurator;
      if (!isSafeMediaUrl(cleanAvatar)) {
        throw new Error('Avatar URL must use HTTPS or a valid local asset path.');
      }

      const publicRef = doc(db, 'users', user.uid);
      try {
        const snap = await getDoc(publicRef);
        if (snap.exists()) {
          await updateDoc(publicRef, {
            username: cleanName,
            avatarUrl: cleanAvatar,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(publicRef, {
            uid: user.uid,
            username: cleanName,
            avatarUrl: cleanAvatar,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        await updateProfile(user, { displayName: cleanName });
        await syncUserDocuments(user);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
      }
    },
    [syncUserDocuments, user],
  );

  const refreshProfile = useCallback(async () => {
    if (!auth.currentUser) return;
    await auth.currentUser.reload();
    await auth.currentUser.getIdToken(true);
    setUser(auth.currentUser);
    await syncUserDocuments(auth.currentUser);
    await loadFavorites(auth.currentUser.uid);
  }, [loadFavorites, syncUserDocuments]);

  return (
    <AuthContext.Provider
      value={{
        authReady,
        user,
        publicProfile,
        privateProfile,
        isAdmin,
        favoriteIds,
        favoritesLoading,
        signInWithGoogle,
        signInWithEmail,
        registerWithEmail,
        sendPasswordReset,
        resendVerification,
        signOutUser,
        toggleFavorite,
        updateUserProfile,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
