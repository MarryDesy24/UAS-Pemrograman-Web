-- ============================================================
-- FUSION LMS — M6: Penentuan Aktor (role) lengkap
--
-- Menghilangkan bug: trigger auth.users memaksa semua peran baru
-- menjadi 'siswa' kecuali guru/external_mentor, sehingga Kajur dan
-- Admin tidak pernah terbentuk lewat metadata pendaftaran.
--
-- Aman dijalankan berulang (idempoten).
-- ============================================================

begin;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.users (id, nama, email, role, account_status)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'nama', split_part(new.email, '@', 1)),
    new.email,
    case
      when new.raw_user_meta_data->>'role' in ('admin', 'kajur', 'external_mentor')
        then new.raw_user_meta_data->>'role'
      when new.raw_user_meta_data->>'role' in ('guru', 'teacher')
        then 'guru'
      when new.raw_user_meta_data->>'role' in ('siswa', 'student')
        then 'siswa'
      else 'siswa'
    end,
    case
      when new.raw_user_meta_data->>'role' = 'external_mentor'
        then 'pending'
      else 'active'
    end
  )
  on conflict (id) do update set
    nama = excluded.nama,
    email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

alter table public.users drop constraint if exists users_role_check;
alter table public.users
  add constraint users_role_check
  check (role in ('admin', 'kajur', 'guru', 'siswa', 'external_mentor'));

commit;
