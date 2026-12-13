-- Movie Clip Hub — Complete Supabase / PostgreSQL Schema & RLS Setup
-- Designed for 2,000+ licensed, public-domain, and owner-uploaded movie clips

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- 1. PROFILES TABLE
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT NOT NULL UNIQUE CHECK (char_length(username) BETWEEN 2 AND 60),
  email TEXT NOT NULL UNIQUE,
  avatar_url TEXT,
  role TEXT NOT NULL DEFAULT 'viewer' CHECK (role IN ('viewer', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. CATEGORIES TABLE
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE CHECK (char_length(name) BETWEEN 2 AND 60),
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]+$'),
  description TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. CLIPS TABLE (Indexed for 2,000+ records)
CREATE TABLE IF NOT EXISTS public.clips (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 2 AND 160),
  description TEXT NOT NULL DEFAULT '',
  category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  thumbnail_url TEXT NOT NULL,
  video_url TEXT NOT NULL,
  embed_type TEXT NOT NULL DEFAULT 'direct' CHECK (embed_type IN ('direct', 'embed')),
  duration INTEGER NOT NULL CHECK (duration >= 1 AND duration <= 36000),
  resolution TEXT NOT NULL DEFAULT '1080p' CHECK (resolution IN ('720p', '1080p', '2K', '4K')),
  tags TEXT[] NOT NULL DEFAULT '{}',
  license_type TEXT NOT NULL DEFAULT 'Public Domain' CHECK (license_type IN ('Public Domain', 'Creative Commons', 'Licensed Studio', 'Owner Upload')),
  rights_holder TEXT NOT NULL DEFAULT 'Verified Rights Holder',
  views BIGINT NOT NULL DEFAULT 0 CHECK (views >= 0),
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  homepage_section TEXT NOT NULL DEFAULT 'standard' CHECK (homepage_section IN ('featured', 'trending', 'latest', 'recommended', 'standard')),
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'draft', 'archived')),
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. FAVORITES TABLE
CREATE TABLE IF NOT EXISTS public.favorites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  clip_id UUID NOT NULL REFERENCES public.clips(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, clip_id)
);

-- 5. VIEWS TABLE
CREATE TABLE IF NOT EXISTS public.views (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  clip_id UUID NOT NULL REFERENCES public.clips(id) ON DELETE CASCADE,
  viewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- PERFORMANCE INDEXES FOR 2,000+ CLIPS
CREATE INDEX IF NOT EXISTS idx_clips_status_created_at ON public.clips (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_clips_status_views ON public.clips (status, views DESC);
CREATE INDEX IF NOT EXISTS idx_clips_category_id ON public.clips (category_id);
CREATE INDEX IF NOT EXISTS idx_clips_is_featured ON public.clips (is_featured) WHERE is_featured = TRUE;
CREATE INDEX IF NOT EXISTS idx_clips_tags_gin ON public.clips USING GIN (tags);
CREATE INDEX IF NOT EXISTS idx_clips_title_trgm ON public.clips USING GIN (title gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_favorites_user_id ON public.favorites (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_views_clip_id ON public.views (clip_id, viewed_at DESC);

-- ROW LEVEL SECURITY (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clips ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.views ENABLE ROW LEVEL SECURITY;

-- Helper function for admin check
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

-- Profiles policies
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id OR public.is_admin());

CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id AND role = (SELECT role FROM public.profiles WHERE id = auth.uid()));

-- Categories policies
CREATE POLICY "Categories are publicly readable" ON public.categories
  FOR SELECT USING (TRUE);

CREATE POLICY "Admins manage categories" ON public.categories
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Clips policies
CREATE POLICY "Published clips are publicly readable" ON public.clips
  FOR SELECT USING (status = 'published' OR public.is_admin());

CREATE POLICY "Admins manage clips" ON public.clips
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Favorites policies
CREATE POLICY "Users manage own favorites" ON public.favorites
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Views policies
CREATE POLICY "Users can log views" ON public.views
  FOR INSERT WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

CREATE POLICY "Admins read views" ON public.views
  FOR SELECT USING (public.is_admin() OR auth.uid() = user_id);

-- STORAGE BUCKETS
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('thumbnails', 'thumbnails', TRUE, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('authorized-videos', 'authorized-videos', FALSE, 524288000, ARRAY['video/mp4', 'video/webm', 'video/quicktime']),
  ('avatars', 'avatars', TRUE, 2097152, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO NOTHING;

-- STANDARD CATEGORIES SEED (Taxonomy Only — No Fake Clips)
INSERT INTO public.categories (name, slug, description) VALUES
  ('Action', 'action', 'High-intensity stunt work, chases, and kinetic sequences.'),
  ('Comedy', 'comedy', 'Timing-driven comedic scenes and satirical moments.'),
  ('Romance', 'romance', 'Intimate character moments and classic romantic arcs.'),
  ('Emotional', 'emotional', 'Deeply resonant dramatic performances and turning points.'),
  ('Sad', 'sad', 'Melancholic, reflective, and poignant cinema moments.'),
  ('Horror', 'horror', 'Atmospheric suspense, shadow play, and genre tension.'),
  ('Thriller', 'thriller', 'High-stakes intrigue, mystery, and psychological pacing.'),
  ('Motivation', 'motivation', 'Uplifting speeches, perseverance, and breakthrough scenes.'),
  ('Dialogue', 'dialogue', 'Sharp screenplay exchanges and memorable monologues.'),
  ('Cinematic', 'cinematic', 'Visually arresting framing, lighting, and landscape studies.'),
  ('Bollywood', 'bollywood', 'Licensed Hindi cinema musical and dramatic sequences.'),
  ('Hollywood', 'hollywood', 'Classic public-domain and licensed studio motion pictures.'),
  ('South Indian', 'south-indian', 'Licensed Tamil, Telugu, Malayalam, and Kannada sequences.'),
  ('Documentary', 'documentary', 'Archival non-fiction, nature, and historical footage.'),
  ('Other', 'other', 'Experimental shorts, archival reels, and uncategorized clips.')
ON CONFLICT (slug) DO NOTHING;
