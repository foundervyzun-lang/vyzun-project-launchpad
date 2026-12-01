ALTER TABLE public.reels
  ADD COLUMN IF NOT EXISTS song_title TEXT,
  ADD COLUMN IF NOT EXISTS artist_name TEXT,
  ADD COLUMN IF NOT EXISTS cover_art TEXT,
  ADD COLUMN IF NOT EXISTS audio_preview_url TEXT;

CREATE INDEX IF NOT EXISTS idx_reels_song_title
  ON public.reels (lower(song_title))
  WHERE song_title IS NOT NULL;

GRANT SELECT, INSERT, DELETE ON public.social_connections TO authenticated;
GRANT ALL ON public.social_connections TO service_role;

GRANT SELECT, UPDATE, DELETE ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.reels TO authenticated;
GRANT SELECT ON public.reels TO anon;
GRANT ALL ON public.reels TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT SELECT ON public.profiles TO anon;
GRANT ALL ON public.profiles TO service_role;