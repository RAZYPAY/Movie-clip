# Movie Clip Hub

A dark, high-contrast movie clips discovery and library platform built with React, TypeScript, Vite, Tailwind CSS, and Firebase (Firestore, Authentication, Storage) — plus a complete PostgreSQL/Supabase SQL schema (`supabase/schema.sql`) and Vercel deployment configuration.

> **Copyright & Licensing Standard:** Movie Clip Hub indexes only legally licensed, public-domain, Creative Commons, and owner-uploaded clips. Never upload unauthorized copyrighted material.

## Key Features

- **Scalable 2,000+ Clip Catalog**: Cursor-based pagination, debounced search with live suggestions, category/duration/upload-date/resolution/license filters, and sorting (`latest`, `popular`, `title`, `duration`).
- **Custom Responsive Video Player**: Play/pause, timeline scrubbing, volume/mute, playback speed (`0.5x`–`2x`), fullscreen, thumbnail poster previews, and allowlisted HTTPS embed support (`youtube-nocookie.com`, `player.vimeo.com`, `archive.org`).
- **Authentication & User Profiles**: Google Sign-In, Email/Password registration with email verification, password reset, avatar uploads, and personal Favorites collection.
- **Protected Admin Studio (`/admin`)**: Real-time catalog metrics, add/edit/delete clips, thumbnail & authorized video uploads with file type/size validation, category management (including 15 standard genres), homepage section management, and user role controls.
- **Hardened Security Rules**: PII-isolated user profiles (`/users/{uid}/private/info`), strict schema validation in `firestore.rules`, and zero exposed admin secrets in frontend code.

## Local Development

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env` if needed. Firebase client config is loaded from `firebase-applet-config.json`.

3. **Start the dev server**:
   ```bash
   npm run dev
   ```

4. **TypeScript & production build check**:
   ```bash
   npm run lint
   npm run build
   ```

## Database Setup

### Active Runtime (Firebase Firestore + Auth + Storage)
- Security rules are defined in `firestore.rules` and schema definitions in `firebase-blueprint.json`.
- Deploy rules via Firebase CLI or the AI Studio Firebase integration:
  ```bash
  firebase deploy --only firestore:rules
  ```

### Reference PostgreSQL / Supabase SQL Schema
If deploying an external PostgreSQL/Supabase backend, execute `supabase/schema.sql` in your SQL Editor to provision `profiles`, `categories`, `clips`, `favorites`, `views`, GIN indexes, RLS policies, and storage buckets (`thumbnails`, `authorized-videos`, `avatars`).

## GitHub Push Instructions

```bash
git init
git add .
git commit -m "Initial release: Movie Clip Hub"
git branch -M main
git remote add origin https://github.com/<your-username>/movie-clip-hub.git
git push -u origin main
```

## Vercel Deployment Instructions

1. Push your repository to GitHub (ensuring `.env` and `node_modules/` are excluded by `.gitignore`).
2. Import the repository in **Vercel** (`Framework Preset: Vite`).
3. Keep the build settings:
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Add any required environment variables in **Vercel Project Settings -> Environment Variables** (never put `service_role` keys in `VITE_` variables).
5. `vercel.json` automatically handles SPA route fallbacks for `/clips/*`, `/admin/*`, and `/legal/*`.
