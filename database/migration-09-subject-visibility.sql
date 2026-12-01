-- ============================================================
-- FUSION LMS — M9: Akses baca mata pelajaran untuk Guru/Kajur/Siswa
--
-- Masalah: policy lama "Guru can manage own subjects" hanya mengizinkan
-- mapel dengan owner_id = auth.uid(). Mata pelajaran hasil seed memiliki
-- owner_id NULL, sehingga Guru tidak melihat mapel sama sekali dan tidak
-- bisa membuat kelas.
--
-- Perbaikan: tambah policy SELECT untuk semua pengguna terautentikasi.
-- Penulisan tetap dibatasi (Admin penuh, Guru hanya mapel miliknya).
-- ============================================================

begin;

alter table public.subjects enable row level security;

drop policy if exists "Authenticated can view subjects" on public.subjects;
create policy "Authenticated can view subjects" on public.subjects
  for select to authenticated using (true);

drop policy if exists "Kajur can view all subjects" on public.subjects;
create policy "Kajur can view all subjects" on public.subjects
  for select to authenticated
  using (public.current_user_role() = 'kajur');

commit;
