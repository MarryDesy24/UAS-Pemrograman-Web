-- ============================================================
-- FUSION LMS — M7: Gamifikasi (PRD 6.2.4 / 9.6)
--
-- XP hanya diberikan oleh proses server (trigger/function SECURITY DEFINER).
-- Constraint unik xp_logs mencegah poin dobel untuk aktivitas yang sama.
-- ============================================================

begin;

create or replace function public.award_xp(
    p_profile_id uuid,
    p_program text,
    p_source_type text,
    p_reference_id text,
    p_points integer,
    p_description text
)
returns void language plpgsql security definer set search_path = public as $$
declare
    v_student uuid;
    v_limit integer;
    v_today integer;
begin
    if p_profile_id is null then
        return;
    end if;

    select id into v_student from public.students where profile_id = p_profile_id;
    if v_student is null then
        return;
    end if;

    select coalesce(max(gs.daily_xp_limit), 999999) into v_limit
    from public.gamification_settings gs
    join public.learning_class_members lcm on lcm.learning_class_id = gs.learning_class_id
    where lcm.student_id = v_student and gs.is_enabled;

    select coalesce(sum(points), 0) into v_today
    from public.xp_logs
    where student_id = v_student and event_date = current_date and points > 0;

    if v_today + p_points > v_limit then
        return;
    end if;

    insert into public.xp_logs (
        student_id, source_program, source_type, reference_id,
        points, event_date, description
    )
    values (
        v_student, p_program, p_source_type, p_reference_id,
        p_points, current_date, p_description
    )
    on conflict (student_id, source_type, reference_id) do nothing;
end;
$$;

-- 1. Menyelesaikan materi/bab: +10 XP (PRD 6.2.4)
-- Catatan: module_progress pada database legacy adalah VIEW, sehingga trigger
-- dipasang pada tabel aslinya, yaitu materials_progress.
create or replace function public.trg_material_progress_xp()
returns trigger language plpgsql security definer set search_path = public as $$
declare
    v_module uuid;
begin
    if tg_op = 'INSERT' or (tg_op = 'UPDATE' and old.completed_at is null and new.completed_at is not null) then
        select m.module_id into v_module
        from public.materials m
        where m.id = new.material_id;

        if v_module is not null then
            perform public.award_xp(
                new.student_id,
                'learn', 'module_completed', v_module::text, 10,
                'Menyelesaikan satu bab'
            );
        end if;
    end if;
    return new;
end;
$$;

drop trigger if exists trg_material_progress_xp on public.materials_progress;
create trigger trg_material_progress_xp
    after insert or update of completed_at on public.materials_progress
    for each row execute function public.trg_material_progress_xp();

-- 2. Lulus assessment: +20 XP + bonus nilai maksimal 10 XP (PRD 6.2.4)
create or replace function public.trg_submission_xp()
returns trigger language plpgsql security definer set search_path = public as $$
declare
    v_passing numeric(6,2);
    v_bonus integer;
begin
    if new.status = 'graded' and (tg_op = 'INSERT' or old.status <> 'graded') and new.score is not null then
        select passing_score into v_passing from public.assessments where id = new.assessment_id;
        if v_passing is not null and new.score >= v_passing then
            perform public.award_xp(
                new.student_id,
                'play', 'assessment_passed', new.id::text, 20,
                'Lulus assessment'
            );
            v_bonus := least(10, greatest(0, round((new.score - v_passing) / 10))::integer);
            if v_bonus > 0 then
                perform public.award_xp(
                    new.student_id,
                    'play', 'assessment_bonus', new.id::text, v_bonus,
                    'Bonus nilai assessment'
                );
            end if;
        end if;
    end if;
    return new;
end;
$$;

drop trigger if exists trg_submission_xp on public.submissions;
create trigger trg_submission_xp
    after insert or update of status, score on public.submissions
    for each row execute function public.trg_submission_xp();

-- 3. Mengikuti webinar/tour: +15 XP (PRD 6.2.4)
create or replace function public.trg_event_attendance_xp()
returns trigger language plpgsql security definer set search_path = public as $$
begin
    if new.attendance_status = 'present' and (tg_op = 'INSERT' or old.attendance_status <> 'present') then
        perform public.award_xp(
            (select profile_id from public.students where id = new.student_id),
            'industry', 'industry_attended', new.id::text, 15,
            'Mengikuti kegiatan industri'
        );
    end if;
    return new;
end;
$$;

drop trigger if exists trg_event_attendance_xp on public.event_registrations;
create trigger trg_event_attendance_xp
    after insert or update of attendance_status on public.event_registrations
    for each row execute function public.trg_event_attendance_xp();

-- 4. Milestone disetujui: +25 XP (PRD 6.2.4)
create or replace function public.trg_milestone_xp()
returns trigger language plpgsql security definer set search_path = public as $$
begin
    if new.status = 'approved' and (tg_op = 'INSERT' or old.status <> 'approved') and new.submitted_by is not null then
        perform public.award_xp(
            new.submitted_by,
            'project', 'milestone_approved', new.id::text, 25,
            'Milestone projek disetujui'
        );
    end if;
    return new;
end;
$$;

drop trigger if exists trg_milestone_xp on public.milestone_submissions;
create trigger trg_milestone_xp
    after insert or update of status on public.milestone_submissions
    for each row execute function public.trg_milestone_xp();

-- 5. Sesi bimbingan selesai: +10 XP (PRD 6.2.4)
create or replace function public.trg_mentor_session_xp()
returns trigger language plpgsql security definer set search_path = public as $$
begin
    if new.status = 'completed' and (tg_op = 'INSERT' or old.status <> 'completed') then
        perform public.award_xp(
            (select profile_id from public.students where id = new.student_id),
            'mentor', 'mentor_session', new.id::text, 10,
            'Mengikuti sesi bimbingan'
        );
    end if;
    return new;
end;
$$;

drop trigger if exists trg_mentor_session_xp on public.mentor_sessions;
create trigger trg_mentor_session_xp
    after insert or update of status on public.mentor_sessions
    for each row execute function public.trg_mentor_session_xp();

-- 6. RLS baca untuk siswa
alter table public.xp_logs enable row level security;
drop policy if exists xp_logs_owner_read on public.xp_logs;
create policy xp_logs_owner_read on public.xp_logs for select to authenticated
    using (student_id in (select id from public.students where profile_id = auth.uid()));

alter table public.user_badges enable row level security;
drop policy if exists user_badges_owner_read on public.user_badges;
create policy user_badges_owner_read on public.user_badges for select to authenticated
    using (student_id in (select id from public.students where profile_id = auth.uid()));

alter table public.levels enable row level security;
drop policy if exists levels_read_all_users on public.levels;
create policy levels_read_all_users on public.levels for select to authenticated using (true);

alter table public.badges enable row level security;
drop policy if exists badges_read_all_users on public.badges;
create policy badges_read_all_users on public.badges for select to authenticated using (true);

-- 7. View leaderboard (security definer agar RLS xp_logs tidak memblokir agregasi)
create or replace view public.v_gamification_leaderboard as
select
    u.id as profile_id,
    u.nama,
    u.avatar_url,
    coalesce(sum(x.points), 0)::integer as total_xp
from public.users u
join public.students s on s.profile_id = u.id
left join public.xp_logs x on x.student_id = s.id
where u.role = 'siswa' and u.show_in_leaderboard = true
group by u.id, u.nama, u.avatar_url
order by total_xp desc;

commit;
