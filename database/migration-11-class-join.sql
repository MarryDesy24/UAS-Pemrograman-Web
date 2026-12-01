-- ============================================================
-- MIGRATION 11: Perbaikan alur siswa bergabung ke kelas
-- ============================================================
-- RLS classrooms hanya mengizinkan siswa membaca kelas yang
-- sudah diikuti, sehingga pencarian kode sebelum join selalu
-- mengembalikan kosong. Fungsi SECURITY DEFINER di bawah
-- memberikan lookup terbatas (hanya kode aktif, hanya siswa)
-- tanpa melemahkan policy RLS classrooms.
-- Tidak membuat tabel baru dan tidak mengubah relasi.
-- ============================================================

create or replace function public.legacy_lookup_classroom_by_code(p_code text)
returns table (id uuid, nama text, kode text, status text)
language sql
stable
security definer
set search_path = public
as $$
  select c.id, c.nama::text, c.kode::text, c.status::text
  from public.classrooms c
  where upper(c.kode) = upper(btrim(p_code))
    and c.status = 'active'
    and public.current_user_role() = 'siswa'
  limit 1;
$$;

revoke all on function public.legacy_lookup_classroom_by_code(text) from public, anon;
grant execute on function public.legacy_lookup_classroom_by_code(text) to authenticated;

create or replace function public.legacy_classroom_is_active(p_classroom_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.classrooms
    where id = p_classroom_id and status = 'active'
  );
$$;

revoke all on function public.legacy_classroom_is_active(uuid) from public, anon;
grant execute on function public.legacy_classroom_is_active(uuid) to authenticated;

drop policy if exists "Siswa can join classroom" on public.classroom_members;
create policy "Siswa can join classroom" on public.classroom_members
  for insert to authenticated
  with check (
    student_id = auth.uid()
    and public.current_user_role() = 'siswa'
    and public.legacy_classroom_is_active(classroom_id)
  );
