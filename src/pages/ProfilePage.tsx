import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Heart,
  LogOut,
  RefreshCw,
  Shield,
  Upload,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { ASSETS } from '../lib/constants';
import { uploadStorageAsset } from '../lib/firestoreApi';

export function ProfilePage() {
  const {
    user,
    publicProfile,
    privateProfile,
    isAdmin,
    favoriteIds,
    resendVerification,
    refreshProfile,
    updateUserProfile,
    signOutUser,
  } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState(
    publicProfile?.username || user?.displayName || '',
  );
  const [avatarUrl, setAvatarUrl] = useState(
    publicProfile?.avatarUrl || user?.photoURL || ASSETS.avatarCurator,
  );
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null,
  );

  useEffect(() => {
    setUsername(publicProfile?.username || user?.displayName || '');
    setAvatarUrl(publicProfile?.avatarUrl || user?.photoURL || ASSETS.avatarCurator);
  }, [publicProfile, user]);

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFeedback(null);
    setUploadingAvatar(true);
    try {
      const url = await uploadStorageAsset(file, 'avatars');
      setAvatarUrl(url);
      setFeedback({ type: 'ok', text: 'Avatar uploaded. Save profile to apply.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Avatar upload failed.',
      });
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setSaving(true);
    try {
      await updateUserProfile(username, avatarUrl);
      setFeedback({ type: 'ok', text: 'Profile updated successfully.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to update profile.',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleSignOut() {
    await signOutUser();
    navigate('/');
  }

  if (!user) return null;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white tracking-tight">
            Account Profile
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Manage your public display name, avatar, and account status.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {isAdmin && (
            <Link
              to="/admin"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <Shield className="w-4 h-4" />
              Admin Studio
            </Link>
          )}
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-white/15 hover:bg-white/5 text-zinc-200 text-xs font-medium transition-colors whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </div>

      {!user.emailVerified && (
        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3 text-xs text-amber-200">
            <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-white">Email Verification Pending</p>
              <p className="mt-0.5">
                Verify your email address ({user.email}) to unlock saving favorites and profile updates.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={async () => {
                try {
                  await resendVerification();
                  setFeedback({ type: 'ok', text: 'Verification email resent.' });
                } catch (err) {
                  setFeedback({
                    type: 'err',
                    text: err instanceof Error ? err.message : 'Unable to resend email.',
                  });
                }
              }}
              className="px-3 py-1.5 rounded-lg bg-amber-500 text-black text-xs font-semibold"
            >
              Resend Link
            </button>
            <button
              type="button"
              onClick={() => refreshProfile()}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-white/15 text-xs text-white"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh
            </button>
          </div>
        </div>
      )}

      {feedback && (
        <div
          className={`p-3.5 rounded-xl border flex items-center gap-2.5 text-xs ${
            feedback.type === 'ok'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        <div className="md:col-span-4 space-y-4">
          <div className="p-6 rounded-2xl bg-[#111117] border border-white/10 text-center space-y-4">
            <img
              src={avatarUrl || ASSETS.avatarCurator}
              alt={username || 'User avatar'}
              referrerPolicy="no-referrer"
              className="w-24 h-24 rounded-full object-cover mx-auto border border-white/15"
            />
            <div>
              <h2 className="font-display text-lg font-semibold text-white">
                {publicProfile?.username || user.displayName || 'Cinephile'}
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5 break-all">
                {privateProfile?.email || user.email}
              </p>
              <p className="text-xs text-violet-300 mt-1">
                Role: {isAdmin ? 'Administrator' : 'Member'}
              </p>
            </div>

            <label className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#181822] border border-white/15 hover:border-white/30 text-xs font-medium text-zinc-200 cursor-pointer transition-colors">
              <Upload className="w-3.5 h-3.5" />
              <span>{uploadingAvatar ? 'Uploading...' : 'Upload Avatar (Max 2MB)'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatarUpload}
                disabled={uploadingAvatar}
                className="sr-only"
              />
            </label>
          </div>

          <Link
            to="/favorites"
            className="block p-5 rounded-2xl bg-[#111117] border border-white/10 hover:border-rose-500/40 transition-colors"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5 text-sm font-medium text-white">
                <Heart className="w-4 h-4 text-rose-400 fill-current" />
                <span>Saved Favorites</span>
              </div>
              <span className="font-mono tabular-nums text-lg font-bold text-white">
                {favoriteIds.size}
              </span>
            </div>
          </Link>
        </div>

        <form
          onSubmit={handleSave}
          className="md:col-span-8 p-6 sm:p-8 rounded-2xl bg-[#111117] border border-white/10 space-y-5"
        >
          <h3 className="font-display text-lg font-semibold text-white">
            Profile Details
          </h3>

          <div className="space-y-1.5">
            <label htmlFor="profile-username" className="block text-xs font-medium text-zinc-300">
              Display Username
            </label>
            <input
              id="profile-username"
              type="text"
              required
              minLength={2}
              maxLength={60}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-[#181822] border border-white/10 focus:border-violet-500 text-sm text-white outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="profile-avatar-url" className="block text-xs font-medium text-zinc-300">
              Avatar URL (HTTPS)
            </label>
            <input
              id="profile-avatar-url"
              type="text"
              value={avatarUrl}
              onChange={(e) => setAvatarUrl(e.target.value)}
              placeholder="https://..."
              className="w-full h-11 px-3.5 rounded-xl bg-[#181822] border border-white/10 focus:border-violet-500 text-sm text-white outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={saving || !user.emailVerified}
            className="px-6 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold transition-colors disabled:opacity-50"
          >
            {saving ? 'Saving Changes...' : 'Save Profile'}
          </button>
        </form>
      </div>
    </div>
  );
}
