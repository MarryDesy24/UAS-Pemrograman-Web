-- ============================================================
-- FUSION LMS — M8: Validasi akun (PRD 2.3 / 9.1)
--
-- Trigger auth.users menghormati account_status dari metadata
-- pendaftaran. Jika tidak diberikan, tetap 'active' (kompatibel
-- dengan akun lama dan akun Admin/Kajur).
-- ============================================================

begin;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_role text;
  v_status text;
begin
  v_role := case
    when new.raw_user_meta_data->>'role' in ('admin', 'kajur', 'external_mentor')
      then new.raw_user_meta_data->>'role'
    when new.raw_user_meta_data->>'role' in ('guru', 'teacher')
      then 'guru'
    when new.raw_user_meta_data->>'role' in ('siswa', 'student')
      then 'siswa'
    else 'siswa'
  end;

  v_status := coalesce(new.raw_user_meta_data->>'account_status',
    case when v_role = 'external_mentor' then 'pending' else 'active' end);

  insert into public.users (id, nama, email, role, account_status)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'nama', split_part(new.email, '@', 1)),
    new.email,
    v_role,
    v_status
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

commit;
