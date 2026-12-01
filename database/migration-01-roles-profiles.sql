-- ============================================================
-- FUSION LMS — M1: Role & Profil Pengguna
-- Menambah role kajur dan external_mentor, kolom profil,
-- policy baca lintas program untuk Kajur, serta memperbarui
-- trigger sinkronisasi auth.users.
--
-- Idempoten. Backup database sebelum menjalankan.
-- ============================================================

BEGIN;

-- 1. Role pengguna
ALTER TABLE public.users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE public.users
  ADD CONSTRAINT users_role_check
  CHECK (role IN ('admin', 'kajur', 'guru', 'siswa', 'external_mentor'));

-- 2. Kolom profil tambahan
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS account_status TEXT NOT NULL DEFAULT 'active';
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS show_in_leaderboard BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE public.users DROP CONSTRAINT IF EXISTS users_account_status_check;
ALTER TABLE public.users
  ADD CONSTRAINT users_account_status_check
  CHECK (account_status IN ('pending', 'active', 'suspended', 'rejected'));

-- 3. Trigger auth.users -> public.users
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, nama, email, role, account_status)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'nama', split_part(NEW.email, '@', 1)),
    NEW.email,
    CASE
      WHEN NEW.raw_user_meta_data->>'role' IN ('guru', 'siswa')
        THEN NEW.raw_user_meta_data->>'role'
      WHEN NEW.raw_user_meta_data->>'role' = 'external_mentor'
        THEN 'external_mentor'
      ELSE 'siswa'
    END,
    CASE
      WHEN NEW.raw_user_meta_data->>'role' = 'external_mentor'
        THEN 'pending'
      ELSE 'active'
    END
  )
  ON CONFLICT (id) DO UPDATE SET
    nama = EXCLUDED.nama,
    email = EXCLUDED.email;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 4. Index
CREATE INDEX IF NOT EXISTS idx_users_account_status ON public.users(account_status);

-- 5. RLS: Kajur dapat melihat seluruh pengguna program
DROP POLICY IF EXISTS "Kajur can view all users" ON public.users;
CREATE POLICY "Kajur can view all users" ON public.users
  FOR SELECT USING (public.current_user_role() = 'kajur');

COMMIT;
