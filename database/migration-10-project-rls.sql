-- ============================================================
-- MIGRATION 10: Akses projek untuk Guru/Siswa (jalur legacy)
-- ============================================================
-- Menambah policy RLS terarah pada tabel projek yang sudah ada
-- di migration-05. Tidak membuat tabel baru dan tidak mengubah
-- relasi. Policy admin/kajur dari migration-05 tetap berlaku.
-- ============================================================

create or replace function public.legacy_current_teacher_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select id from public.teachers where profile_id = auth.uid();
$$;

create or replace function public.legacy_current_student_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select id from public.students where profile_id = auth.uid();
$$;

create or replace function public.legacy_project_owner(p_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.projects
    where id = p_project_id and teacher_id = public.legacy_current_teacher_id()
  );
$$;

create or replace function public.legacy_project_student(p_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.project_teams pt
    join public.team_members tm on tm.team_id = pt.id
    where pt.project_id = p_project_id
      and tm.student_id = public.legacy_current_student_id()
  );
$$;

create or replace function public.legacy_team_supervisor(p_team_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.project_teams
    where id = p_team_id and supervisor_teacher_id = public.legacy_current_teacher_id()
  );
$$;

create or replace function public.legacy_team_member(p_team_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.team_members
    where team_id = p_team_id and student_id = public.legacy_current_student_id()
  );
$$;

-- Studi kasus
drop policy if exists case_studies_guru_read on public.case_studies;
create policy case_studies_guru_read on public.case_studies
  for select to authenticated
  using (public.current_user_role() in ('guru', 'kajur') or status = 'published');

drop policy if exists case_studies_guru_write on public.case_studies;
create policy case_studies_guru_write on public.case_studies
  for all to authenticated
  using (public.current_user_role() = 'guru' and created_by = auth.uid())
  with check (public.current_user_role() = 'guru' and created_by = auth.uid());

-- Projek
drop policy if exists projects_guru_read on public.projects;
create policy projects_guru_read on public.projects
  for select to authenticated
  using (
    public.legacy_project_owner(id)
    or exists (
      select 1 from public.project_teams pt
      where pt.project_id = projects.id
        and pt.supervisor_teacher_id = public.legacy_current_teacher_id()
    )
  );

drop policy if exists projects_guru_write on public.projects;
create policy projects_guru_write on public.projects
  for all to authenticated
  using (public.legacy_project_owner(id))
  with check (public.current_user_role() = 'guru' and teacher_id = public.legacy_current_teacher_id());

drop policy if exists projects_siswa_read on public.projects;
create policy projects_siswa_read on public.projects
  for select to authenticated
  using (public.legacy_project_student(id));

-- Tim projek
drop policy if exists project_teams_guru_read on public.project_teams;
create policy project_teams_guru_read on public.project_teams
  for select to authenticated
  using (public.legacy_project_owner(project_id) or public.legacy_team_supervisor(id));

drop policy if exists project_teams_guru_write on public.project_teams;
create policy project_teams_guru_write on public.project_teams
  for all to authenticated
  using (public.legacy_project_owner(project_id) or public.legacy_team_supervisor(id))
  with check (public.legacy_project_owner(project_id) or public.legacy_team_supervisor(id));

drop policy if exists project_teams_siswa_read on public.project_teams;
create policy project_teams_siswa_read on public.project_teams
  for select to authenticated
  using (public.legacy_project_student(project_id) or public.legacy_team_member(id));

-- Anggota tim
drop policy if exists team_members_guru_read on public.team_members;
create policy team_members_guru_read on public.team_members
  for select to authenticated
  using (public.legacy_team_supervisor(team_id) or public.legacy_project_owner(
    (select project_id from public.project_teams where id = team_members.team_id)
  ));

drop policy if exists team_members_guru_write on public.team_members;
create policy team_members_guru_write on public.team_members
  for all to authenticated
  using (public.legacy_team_supervisor(team_id) or public.legacy_project_owner(
    (select project_id from public.project_teams where id = team_members.team_id)
  ))
  with check (public.legacy_team_supervisor(team_id) or public.legacy_project_owner(
    (select project_id from public.project_teams where id = team_members.team_id)
  ));

drop policy if exists team_members_siswa_read on public.team_members;
create policy team_members_siswa_read on public.team_members
  for select to authenticated
  using (student_id = public.legacy_current_student_id() or public.legacy_team_member(team_id));

-- Milestone
drop policy if exists milestones_guru_read on public.milestones;
create policy milestones_guru_read on public.milestones
  for select to authenticated
  using (public.legacy_project_owner(project_id));

drop policy if exists milestones_guru_write on public.milestones;
create policy milestones_guru_write on public.milestones
  for all to authenticated
  using (public.legacy_project_owner(project_id))
  with check (public.legacy_project_owner(project_id));

drop policy if exists milestones_siswa_read on public.milestones;
create policy milestones_siswa_read on public.milestones
  for select to authenticated
  using (public.legacy_project_student(project_id));

-- Pengumpulan milestone
drop policy if exists milestone_submissions_guru_read on public.milestone_submissions;
create policy milestone_submissions_guru_read on public.milestone_submissions
  for select to authenticated
  using (
    public.legacy_team_supervisor(team_id)
    or public.legacy_project_owner((
      select project_id from public.milestones where id = milestone_submissions.milestone_id
    ))
  );

drop policy if exists milestone_submissions_guru_write on public.milestone_submissions;
create policy milestone_submissions_guru_write on public.milestone_submissions
  for all to authenticated
  using (
    public.legacy_team_supervisor(team_id)
    or public.legacy_project_owner((
      select project_id from public.milestones where id = milestone_submissions.milestone_id
    ))
  )
  with check (
    public.legacy_team_supervisor(team_id)
    or public.legacy_project_owner((
      select project_id from public.milestones where id = milestone_submissions.milestone_id
    ))
  );

drop policy if exists milestone_submissions_siswa_read on public.milestone_submissions;
create policy milestone_submissions_siswa_read on public.milestone_submissions
  for select to authenticated
  using (public.legacy_team_member(team_id) or submitted_by = auth.uid());

drop policy if exists milestone_submissions_siswa_write on public.milestone_submissions;
create policy milestone_submissions_siswa_write on public.milestone_submissions
  for all to authenticated
  using (public.legacy_team_member(team_id) and submitted_by = auth.uid())
  with check (public.legacy_team_member(team_id) and submitted_by = auth.uid());

-- Rubrik
drop policy if exists rubrics_guru_read on public.rubrics;
create policy rubrics_guru_read on public.rubrics
  for select to authenticated
  using (public.legacy_project_owner(project_id));

drop policy if exists rubrics_guru_write on public.rubrics;
create policy rubrics_guru_write on public.rubrics
  for all to authenticated
  using (public.legacy_project_owner(project_id))
  with check (public.legacy_project_owner(project_id));

drop policy if exists rubrics_siswa_read on public.rubrics;
create policy rubrics_siswa_read on public.rubrics
  for select to authenticated
  using (public.legacy_project_student(project_id));

drop policy if exists rubric_scores_guru_read on public.rubric_scores;
create policy rubric_scores_guru_read on public.rubric_scores
  for select to authenticated
  using (
    public.legacy_project_owner((
      select project_id from public.rubrics where id = rubric_scores.rubric_id
    ))
  );

drop policy if exists rubric_scores_guru_write on public.rubric_scores;
create policy rubric_scores_guru_write on public.rubric_scores
  for all to authenticated
  using (
    public.legacy_project_owner((
      select project_id from public.rubrics where id = rubric_scores.rubric_id
    ))
  )
  with check (
    public.legacy_project_owner((
      select project_id from public.rubrics where id = rubric_scores.rubric_id
    ))
  );

drop policy if exists rubric_scores_siswa_read on public.rubric_scores;
create policy rubric_scores_siswa_read on public.rubric_scores
  for select to authenticated
  using (student_id = public.legacy_current_student_id() or public.legacy_team_member(team_id));
