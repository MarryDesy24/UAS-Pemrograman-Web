-- ============================================================
-- FUSION LMS — M5: Kompatibilitas PRD v3.1 pada database BERJALAN
--
-- SIFAT: ADITIF. Tidak ada rename atau drop tabel/kolom lama.
-- Tujuan:
--   1. Menambah kolom PRD yang belum ada pada tabel lama.
--   2. Membuat tabel PRD yang belum ada.
--   3. Menyediakan compatibility view bernama PRD untuk data lama.
--
-- PRASYARAT: migration-01 s.d. migration-04 sudah dijalankan.
-- JANGAN jalankan file ini pada database hasil schema-v3.sql.
--
-- Nama runtime aplikasi tetap users/classroom_members/modules lama.
-- Cutover ke nama PRD (profiles/class_members/...) dilakukan terpisah.
-- ============================================================

begin;

create extension if not exists pgcrypto;

-- ============================================================
-- 0. BOOTSTRAP PRASYARAT
-- File ini kini bisa dijalankan langsung meski migration-01 s.d. 04
-- belum pernah dijalankan. Semua pernyataan bersifat idempoten.
-- ============================================================

-- 0.1 Peran & kolom profil dasar (setara migration-01)
alter table public.users add column if not exists phone text;
alter table public.users add column if not exists account_status text not null default 'active';
alter table public.users add column if not exists show_in_leaderboard boolean not null default false;
update public.users set account_status = 'active' where account_status is null;
alter table public.users drop constraint if exists users_role_check;
alter table public.users
  add constraint users_role_check
  check (role in ('admin', 'kajur', 'guru', 'siswa', 'external_mentor'));
alter table public.users drop constraint if exists users_account_status_check;
alter table public.users
  add constraint users_account_status_check
  check (account_status in ('pending', 'active', 'suspended', 'rejected'));

-- 0.2 Helper peran (dipakai policy RLS di bagian 5)
do $do$
begin
  if not exists (
    select 1 from pg_proc
    where proname = 'current_user_role'
      and pronamespace = 'public'::regnamespace
  ) then
    execute $fn$
      create or replace function public.current_user_role()
      returns text language sql stable security definer set search_path = public as $body$
        select role from public.users where id = auth.uid();
      $body$
    $fn$;
  end if;
end
$do$;

-- 0.3 Master akademik (setara migration-02 & 03)
create table if not exists public.departments (
    id uuid primary key default gen_random_uuid(),
    code varchar(20) not null unique,
    name varchar(255) not null,
    description text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

insert into public.departments (code, name, description)
values ('RPL', 'Rekayasa Perangkat Lunak', 'Program Keahlian Rekayasa Perangkat Lunak')
on conflict (code) do nothing;

create table if not exists public.academic_years (
    id uuid primary key default gen_random_uuid(),
    year_name varchar(20) not null unique,
    start_date date,
    end_date date,
    is_active boolean not null default false,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table if not exists public.semesters (
    id uuid primary key default gen_random_uuid(),
    academic_year_id uuid not null references public.academic_years(id) on delete cascade,
    semester_name varchar(20) not null,
    start_date date,
    end_date date,
    is_active boolean not null default false,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    unique (academic_year_id, semester_name)
);

create table if not exists public.students (
    id uuid primary key default gen_random_uuid(),
    profile_id uuid not null unique references public.users(id) on delete cascade,
    nisn varchar(20) unique,
    nis varchar(20) unique,
    entry_year integer,
    student_status text not null default 'active'
      check (student_status in ('active', 'inactive', 'graduated', 'transferred')),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table if not exists public.teachers (
    id uuid primary key default gen_random_uuid(),
    profile_id uuid not null unique references public.users(id) on delete cascade,
    nip varchar(30) unique,
    expertise text,
    teacher_status text not null default 'active'
      check (teacher_status in ('active', 'inactive')),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table if not exists public.department_managers (
    id uuid primary key default gen_random_uuid(),
    profile_id uuid not null unique references public.users(id) on delete cascade,
    employee_number varchar(30) unique,
    department_id uuid references public.departments(id) on delete set null,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

alter table public.subjects add column if not exists department_id uuid
  references public.departments(id) on delete set null;
alter table public.subjects add column if not exists grade_level smallint
  check (grade_level in (10, 11, 12));
alter table public.subjects add column if not exists learning_outcomes text;
alter table public.subjects add column if not exists is_active boolean not null default true;
alter table public.subjects add column if not exists updated_at timestamptz not null default now();
update public.subjects set department_id = (select id from public.departments where code = 'RPL')
where department_id is null;

create table if not exists public.subject_prerequisites (
    id uuid primary key default gen_random_uuid(),
    subject_id uuid not null references public.subjects(id) on delete cascade,
    prerequisite_subject_id uuid not null references public.subjects(id) on delete cascade,
    requirement_note text,
    created_at timestamptz not null default now(),
    unique (subject_id, prerequisite_subject_id),
    constraint subject_prerequisites_no_self check (subject_id <> prerequisite_subject_id)
);

-- 0.4 Kelas akademik & kelas pembelajaran (setara migration-04)
alter table public.classrooms add column if not exists department_id uuid
  references public.departments(id) on delete set null;
alter table public.classrooms add column if not exists academic_year_id uuid
  references public.academic_years(id) on delete set null;
alter table public.classrooms add column if not exists grade_level smallint
  check (grade_level in (10, 11, 12));
alter table public.classrooms add column if not exists homeroom_teacher_id uuid
  references public.teachers(id) on delete set null;
alter table public.classrooms add column if not exists status text not null default 'active';
alter table public.classrooms add column if not exists updated_at timestamptz not null default now();
update public.classrooms set status = 'active' where status is null;
update public.classrooms
set department_id = (select id from public.departments where code = 'RPL')
where department_id is null;

alter table public.classroom_members add column if not exists status text not null default 'active';
update public.classroom_members set status = 'active' where status is null;

insert into public.academic_years (year_name, is_active)
select distinct trim(c.tahun_ajaran), false
from public.classrooms c
where c.tahun_ajaran is not null and trim(c.tahun_ajaran) <> ''
on conflict (year_name) do nothing;

insert into public.semesters (academic_year_id, semester_name)
select ay.id, lower(trim(c.semester))
from public.classrooms c
join public.academic_years ay on ay.year_name = trim(c.tahun_ajaran)
where lower(trim(c.semester)) in ('ganjil', 'genap')
group by ay.id, lower(trim(c.semester))
on conflict (academic_year_id, semester_name) do nothing;

update public.classrooms c
set academic_year_id = ay.id
from public.academic_years ay
where c.academic_year_id is null and ay.year_name = trim(c.tahun_ajaran);

update public.classrooms
set grade_level = case
  when nama ~* '\mXII\M' then 12
  when nama ~* '\mXI\M' then 11
  when nama ~* '\mX\M' then 10
  else null
end
where grade_level is null;

insert into public.teachers (profile_id)
select distinct c.guru_id
from public.classrooms c
join public.users u on u.id = c.guru_id
on conflict (profile_id) do nothing;

insert into public.students (profile_id)
select distinct cm.student_id
from public.classroom_members cm
join public.users u on u.id = cm.student_id
where u.role = 'siswa'
on conflict (profile_id) do nothing;

create table if not exists public.teaching_assignments (
    id uuid primary key default gen_random_uuid(),
    teacher_id uuid not null references public.teachers(id) on delete cascade,
    subject_id uuid not null references public.subjects(id) on delete cascade,
    classroom_id uuid not null references public.classrooms(id) on delete cascade,
    semester_id uuid references public.semesters(id) on delete set null,
    assignment_status text not null default 'active'
      check (assignment_status in ('active', 'inactive', 'completed')),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create unique index if not exists uq_teaching_assignments_with_semester
  on public.teaching_assignments(teacher_id, subject_id, classroom_id, semester_id)
  where semester_id is not null;
create unique index if not exists uq_teaching_assignments_without_semester
  on public.teaching_assignments(teacher_id, subject_id, classroom_id)
  where semester_id is null;

insert into public.teaching_assignments (teacher_id, subject_id, classroom_id, semester_id)
select t.id, c.subject_id, c.id, s.id
from public.classrooms c
join public.teachers t on t.profile_id = c.guru_id
left join public.semesters s
  on s.academic_year_id = c.academic_year_id
 and s.semester_name = lower(trim(c.semester))
on conflict do nothing;

create table if not exists public.learning_classes (
    id uuid primary key default gen_random_uuid(),
    teaching_assignment_id uuid not null references public.teaching_assignments(id) on delete cascade,
    classroom_id uuid not null references public.classrooms(id) on delete cascade,
    teacher_id uuid not null references public.teachers(id) on delete cascade,
    subject_id uuid not null references public.subjects(id) on delete cascade,
    class_name varchar(255) not null,
    class_code varchar(50) unique,
    description text,
    status text not null default 'active' check (status in ('active', 'inactive', 'archived')),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table if not exists public.learning_class_members (
    id uuid primary key default gen_random_uuid(),
    learning_class_id uuid not null references public.learning_classes(id) on delete cascade,
    student_id uuid not null references public.students(id) on delete cascade,
    joined_at timestamptz not null default now(),
    status text not null default 'active' check (status in ('active', 'inactive', 'left')),
    unique (learning_class_id, student_id)
);

insert into public.learning_classes (
  teaching_assignment_id, classroom_id, teacher_id, subject_id,
  class_name, class_code, status
)
select ta.id, c.id, ta.teacher_id, c.subject_id, c.nama, c.kode, 'active'
from public.classrooms c
join public.teaching_assignments ta
  on ta.classroom_id = c.id and ta.subject_id = c.subject_id
on conflict (class_code) do nothing;

insert into public.learning_class_members (learning_class_id, student_id)
select lc.id, st.id
from public.classroom_members cm
join public.students st on st.profile_id = cm.student_id
join public.learning_classes lc on lc.classroom_id = cm.classroom_id
on conflict (learning_class_id, student_id) do nothing;

-- ============================================================
-- 1. KOLOM TAMBAHAN PADA TABEL LAMA
-- ============================================================

-- subjects
alter table public.subjects add column if not exists archived_at timestamptz;

-- classrooms
alter table public.classrooms add column if not exists archived_at timestamptz;

-- learning_classes
alter table public.learning_classes add column if not exists archived_at timestamptz;

-- modules: tambah kolom PRD yang belum ada
alter table public.modules add column if not exists learning_class_id uuid
    references public.learning_classes(id) on delete set null;
alter table public.modules add column if not exists prior_competencies text;
alter table public.modules add column if not exists order_no integer not null default 1;
alter table public.modules add column if not exists is_published boolean not null default false;
alter table public.modules add column if not exists qr_token varchar(64);
alter table public.modules add column if not exists phase text not null default 'independent';
alter table public.modules add column if not exists archived_at timestamptz;

update public.modules
set qr_token = replace(gen_random_uuid()::text, '-', '')
where qr_token is null;

alter table public.modules drop constraint if exists modules_phase_check;
alter table public.modules
    add constraint modules_phase_check
    check (phase in ('before_lab', 'after_lab', 'independent'));

create unique index if not exists uq_modules_qr_token on public.modules(qr_token);

-- materials
alter table public.materials add column if not exists order_no integer not null default 1;
alter table public.materials add column if not exists is_downloadable boolean not null default true;

-- assessments: kolom PRD + perluas nilai type agar mencakup istilah lama
alter table public.assessments add column if not exists start_at timestamptz;
alter table public.assessments add column if not exists passing_score numeric(6,2) not null default 0;
alter table public.assessments add column if not exists time_limit_minutes integer;
alter table public.assessments add column if not exists max_attempts integer not null default 1;
alter table public.assessments add column if not exists shuffle boolean not null default false;
alter table public.assessments add column if not exists is_auto_graded boolean not null default false;
alter table public.assessments add column if not exists points_enabled boolean not null default true;
alter table public.assessments add column if not exists status text not null default 'draft';
alter table public.assessments add column if not exists archived_at timestamptz;

alter table public.assessments drop constraint if exists assessments_type_check;
alter table public.assessments
    add constraint assessments_type_check
    check (type in ('pretest', 'posttest', 'post-test', 'quiz', 'lkpd', 'assignment', 'tugas', 'exam'));

alter table public.assessments drop constraint if exists assessments_status_check;
alter table public.assessments
    add constraint assessments_status_check
    check (status in ('draft', 'published', 'closed'));

-- submissions
alter table public.submissions add column if not exists attempt_no integer not null default 1;
alter table public.submissions add column if not exists submission_text text;
alter table public.submissions add column if not exists status text not null default 'submitted';
alter table public.submissions add column if not exists deadline_override_until timestamptz;
alter table public.submissions add column if not exists override_granted_by uuid
    references public.users(id) on delete set null;

alter table public.submissions drop constraint if exists submissions_status_check;
alter table public.submissions
    add constraint submissions_status_check
    check (status in ('draft', 'submitted', 'graded'));

-- announcements
alter table public.announcements add column if not exists target_role text not null default 'all';
alter table public.announcements add column if not exists published_at timestamptz;

update public.announcements set published_at = created_at where published_at is null;

alter table public.announcements drop constraint if exists announcements_target_role_check;
alter table public.announcements
    add constraint announcements_target_role_check
    check (target_role in ('all', 'admin', 'kajur', 'teacher', 'student', 'external_mentor'));

-- ============================================================
-- 2. TABEL PRD YANG BELUM ADA
-- FK memakai tabel runtime yang sudah ada (users/students/teachers).
-- ============================================================

-- mentors
create table if not exists public.mentors (
    id uuid primary key default gen_random_uuid(),
    profile_id uuid not null unique references public.users(id) on delete cascade,
    mentor_type text not null default 'external' check (mentor_type in ('internal', 'external')),
    institution text,
    expertise text,
    biography text,
    availability_status text not null default 'available'
        check (availability_status in ('available', 'busy', 'inactive')),
    verification_status text not null default 'pending'
        check (verification_status in ('pending', 'verified', 'rejected')),
    verified_by uuid references public.users(id) on delete set null,
    verified_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

-- lab schedules
create table if not exists public.lab_schedules (
    id uuid primary key default gen_random_uuid(),
    classroom_id uuid not null references public.classrooms(id) on delete cascade,
    teacher_id uuid not null references public.teachers(id) on delete cascade,
    laboratory_name varchar(100) not null,
    week_number integer not null check (week_number > 0),
    start_date date not null,
    end_date date not null,
    description text,
    created_at timestamptz not null default now(),
    constraint lab_schedules_date_check check (end_date >= start_date)
);

-- bank soal
create table if not exists public.questions (
    id uuid primary key default gen_random_uuid(),
    subject_id uuid not null references public.subjects(id) on delete cascade,
    module_id uuid references public.modules(id) on delete set null,
    question_text text not null,
    question_type text not null
        check (question_type in ('multiple_choice', 'multiple_answer', 'true_false', 'short_answer', 'essay')),
    difficulty_level text not null default 'medium' check (difficulty_level in ('easy', 'medium', 'hard')),
    explanation text,
    media_url text,
    media_type text check (media_type in ('image', 'video', 'link')),
    created_by uuid references public.users(id) on delete set null,
    archived_at timestamptz,
    created_at timestamptz not null default now()
);

create table if not exists public.question_options (
    id uuid primary key default gen_random_uuid(),
    question_id uuid not null references public.questions(id) on delete cascade,
    option_text text not null,
    is_correct boolean not null default false,
    order_no integer not null default 1,
    unique (question_id, order_no)
);

create table if not exists public.quiz_attempts (
    id uuid primary key default gen_random_uuid(),
    assessment_id uuid not null references public.assessments(id) on delete cascade,
    student_id uuid not null references public.students(id) on delete cascade,
    attempt_no integer not null default 1 check (attempt_no > 0),
    started_at timestamptz not null default now(),
    completed_at timestamptz,
    total_score numeric(6,2),
    status text not null default 'in_progress'
        check (status in ('in_progress', 'completed', 'expired')),
    created_at timestamptz not null default now(),
    unique (assessment_id, student_id, attempt_no)
);

create table if not exists public.quiz_answers (
    id uuid primary key default gen_random_uuid(),
    quiz_attempt_id uuid not null references public.quiz_attempts(id) on delete cascade,
    question_id uuid not null references public.questions(id) on delete cascade,
    selected_option_id uuid references public.question_options(id) on delete set null,
    answer_text text,
    is_correct boolean,
    score numeric(6,2),
    created_at timestamptz not null default now(),
    unique (quiz_attempt_id, question_id)
);

create table if not exists public.xp_logs (
    id uuid primary key default gen_random_uuid(),
    student_id uuid not null references public.students(id) on delete cascade,
    source_program text not null
        check (source_program in ('learn', 'play', 'project', 'industry', 'mentor', 'analytics', 'siakad')),
    source_type varchar(50) not null,
    reference_id text not null,
    points integer not null,
    event_date date not null default current_date,
    description text,
    created_at timestamptz not null default now(),
    unique (student_id, source_type, reference_id)
);

create table if not exists public.levels (
    id uuid primary key default gen_random_uuid(),
    level_name varchar(50) not null unique,
    minimum_xp integer not null unique check (minimum_xp >= 0),
    maximum_xp integer check (maximum_xp is null or maximum_xp > minimum_xp),
    title varchar(100),
    created_at timestamptz not null default now()
);

create table if not exists public.badges (
    id uuid primary key default gen_random_uuid(),
    badge_name varchar(100) not null unique,
    description text,
    icon_url text,
    criteria text,
    created_at timestamptz not null default now()
);

create table if not exists public.user_badges (
    id uuid primary key default gen_random_uuid(),
    student_id uuid not null references public.students(id) on delete cascade,
    badge_id uuid not null references public.badges(id) on delete cascade,
    earned_at timestamptz not null default now(),
    unique (student_id, badge_id)
);

create table if not exists public.gamification_settings (
    id uuid primary key default gen_random_uuid(),
    learning_class_id uuid not null unique references public.learning_classes(id) on delete cascade,
    is_enabled boolean not null default true,
    leaderboard_enabled boolean not null default false,
    daily_xp_limit integer not null default 100 check (daily_xp_limit >= 0),
    point_configuration jsonb not null default '{}'::jsonb,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

-- project
create table if not exists public.case_studies (
    id uuid primary key default gen_random_uuid(),
    title varchar(255) not null,
    description text,
    subject_id uuid references public.subjects(id) on delete set null,
    grade_level smallint check (grade_level in (10, 11, 12)),
    industry_category varchar(100),
    difficulty_level text not null default 'medium' check (difficulty_level in ('easy', 'medium', 'hard')),
    source_type text not null default 'internal'
        check (source_type in ('internal', 'industry', 'community', 'competition', 'other')),
    attachment_url text,
    created_by uuid references public.users(id) on delete set null,
    status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
    archived_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table if not exists public.projects (
    id uuid primary key default gen_random_uuid(),
    case_study_id uuid references public.case_studies(id) on delete set null,
    learning_class_id uuid not null references public.learning_classes(id) on delete cascade,
    title varchar(255) not null,
    description text,
    objectives text,
    teacher_id uuid not null references public.teachers(id) on delete restrict,
    start_date date,
    deadline date,
    status text not null default 'planning'
        check (status in ('planning', 'active', 'completed', 'archived')),
    archived_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table if not exists public.project_teams (
    id uuid primary key default gen_random_uuid(),
    project_id uuid not null references public.projects(id) on delete cascade,
    team_name varchar(100) not null,
    supervisor_teacher_id uuid not null references public.teachers(id) on delete restrict,
    created_at timestamptz not null default now(),
    unique (project_id, team_name)
);

create table if not exists public.team_members (
    id uuid primary key default gen_random_uuid(),
    team_id uuid not null references public.project_teams(id) on delete cascade,
    student_id uuid not null references public.students(id) on delete cascade,
    member_role text not null default 'programmer'
        check (member_role in ('analyst', 'programmer', 'tester', 'documenter')),
    joined_at timestamptz not null default now(),
    unique (team_id, student_id)
);

create table if not exists public.milestones (
    id uuid primary key default gen_random_uuid(),
    project_id uuid not null references public.projects(id) on delete cascade,
    title varchar(255) not null,
    description text,
    stage_number integer not null check (stage_number between 1 and 6),
    deadline date,
    status text not null default 'not_started'
        check (status in ('not_started', 'in_progress', 'waiting_review', 'revision', 'approved')),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    unique (project_id, stage_number)
);

create table if not exists public.milestone_submissions (
    id uuid primary key default gen_random_uuid(),
    milestone_id uuid not null references public.milestones(id) on delete cascade,
    team_id uuid not null references public.project_teams(id) on delete cascade,
    submitted_by uuid references public.users(id) on delete set null,
    file_url text,
    evidence_url text,
    status text not null default 'waiting_review'
        check (status in ('not_started', 'in_progress', 'waiting_review', 'revision', 'approved')),
    feedback text,
    reviewed_by uuid references public.users(id) on delete set null,
    reviewed_at timestamptz,
    submitted_at timestamptz not null default now(),
    constraint milestone_submissions_revision_feedback
        check (status <> 'revision' or feedback is not null)
);

create table if not exists public.rubrics (
    id uuid primary key default gen_random_uuid(),
    project_id uuid not null references public.projects(id) on delete cascade,
    rubric_name varchar(255) not null,
    criteria jsonb not null default '[]'::jsonb,
    max_score numeric(6,2) not null check (max_score > 0),
    created_at timestamptz not null default now()
);

create table if not exists public.rubric_scores (
    id uuid primary key default gen_random_uuid(),
    rubric_id uuid not null references public.rubrics(id) on delete cascade,
    team_id uuid references public.project_teams(id) on delete cascade,
    student_id uuid references public.students(id) on delete cascade,
    score numeric(6,2) not null check (score >= 0),
    feedback text,
    assessed_by uuid references public.users(id) on delete set null,
    assessed_at timestamptz not null default now(),
    constraint rubric_scores_target_check check (team_id is not null or student_id is not null)
);

create table if not exists public.portfolios (
    id uuid primary key default gen_random_uuid(),
    student_id uuid not null references public.students(id) on delete cascade,
    project_id uuid references public.projects(id) on delete set null,
    title varchar(255) not null,
    description text,
    repository_url text,
    demo_url text,
    attachment_url text,
    created_at timestamptz not null default now()
);

-- industry
create table if not exists public.industry_partners (
    id uuid primary key default gen_random_uuid(),
    company_name varchar(255) not null,
    description text,
    address text,
    contact_information text,
    logo_url text,
    status text not null default 'active' check (status in ('active', 'inactive', 'archived')),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table if not exists public.industry_events (
    id uuid primary key default gen_random_uuid(),
    partner_id uuid references public.industry_partners(id) on delete set null,
    title varchar(255) not null,
    description text,
    event_type text not null check (event_type in ('webinar', 'tour', 'workshop', 'bootcamp', 'other')),
    event_date date not null,
    start_time time,
    end_time time,
    quota integer check (quota is null or quota > 0),
    meeting_url text,
    recording_url text,
    created_by uuid references public.users(id) on delete set null,
    status text not null default 'draft'
        check (status in ('draft', 'published', 'completed', 'cancelled')),
    archived_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table if not exists public.event_registrations (
    id uuid primary key default gen_random_uuid(),
    event_id uuid not null references public.industry_events(id) on delete cascade,
    student_id uuid not null references public.students(id) on delete cascade,
    registration_status text not null default 'registered'
        check (registration_status in ('registered', 'confirmed', 'cancelled')),
    attendance_status text not null default 'absent'
        check (attendance_status in ('absent', 'present')),
    attendance_time timestamptz,
    qr_token varchar(64) not null unique default replace(gen_random_uuid()::text, '-', ''),
    created_at timestamptz not null default now(),
    unique (event_id, student_id)
);

create table if not exists public.industry_case_studies (
    id uuid primary key default gen_random_uuid(),
    partner_id uuid not null references public.industry_partners(id) on delete cascade,
    case_study_id uuid not null references public.case_studies(id) on delete cascade,
    approval_status text not null default 'pending'
        check (approval_status in ('pending', 'approved', 'rejected')),
    anonymization_status text not null default 'pending'
        check (anonymization_status in ('pending', 'anonymized', 'not_required')),
    created_at timestamptz not null default now(),
    unique (partner_id, case_study_id)
);

-- mentor
create table if not exists public.mentor_assignments (
    id uuid primary key default gen_random_uuid(),
    mentor_id uuid not null references public.mentors(id) on delete cascade,
    student_id uuid references public.students(id) on delete cascade,
    project_team_id uuid references public.project_teams(id) on delete cascade,
    assigned_by uuid references public.users(id) on delete set null,
    assigned_at timestamptz not null default now(),
    ended_at timestamptz,
    status text not null default 'active' check (status in ('active', 'inactive')),
    constraint mentor_assignments_target_check check (student_id is not null or project_team_id is not null)
);

create table if not exists public.mentor_sessions (
    id uuid primary key default gen_random_uuid(),
    mentor_id uuid not null references public.mentors(id) on delete cascade,
    student_id uuid not null references public.students(id) on delete cascade,
    project_id uuid references public.projects(id) on delete set null,
    mentor_assignment_id uuid not null references public.mentor_assignments(id) on delete restrict,
    topic varchar(255) not null,
    description text,
    session_date date not null,
    start_time time not null,
    end_time time not null,
    meeting_url text,
    status text not null default 'requested'
        check (status in ('requested', 'approved', 'rejected', 'completed', 'cancelled')),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint mentor_sessions_time_check check (end_time > start_time)
);

create table if not exists public.mentor_notes (
    id uuid primary key default gen_random_uuid(),
    session_id uuid not null references public.mentor_sessions(id) on delete cascade,
    mentor_id uuid not null references public.mentors(id) on delete cascade,
    notes text not null,
    follow_up text,
    created_at timestamptz not null default now()
);

create table if not exists public.qa_threads (
    id uuid primary key default gen_random_uuid(),
    student_id uuid not null references public.students(id) on delete cascade,
    mentor_id uuid not null references public.mentors(id) on delete cascade,
    subject_id uuid references public.subjects(id) on delete set null,
    project_id uuid references public.projects(id) on delete set null,
    title varchar(255) not null,
    description text,
    status text not null default 'open' check (status in ('open', 'in_progress', 'closed')),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table if not exists public.qa_posts (
    id uuid primary key default gen_random_uuid(),
    thread_id uuid not null references public.qa_threads(id) on delete cascade,
    sender_id uuid not null references public.users(id) on delete cascade,
    message text not null,
    attachment_url text,
    created_at timestamptz not null default now()
);

-- akademik & layanan bersama
create table if not exists public.grading_configurations (
    id uuid primary key default gen_random_uuid(),
    scope_type text not null check (scope_type in ('department', 'subject', 'academic_year')),
    scope_id uuid not null,
    assignment_weight numeric(5,2) not null default 30,
    exam_weight numeric(5,2) not null default 40,
    practical_weight numeric(5,2) not null default 30,
    passing_score numeric(5,2) not null default 75 check (passing_score between 0 and 100),
    is_active boolean not null default true,
    created_by uuid references public.users(id) on delete set null,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint grading_configurations_weight_check
        check (assignment_weight + exam_weight + practical_weight = 100)
);

create unique index if not exists uq_grading_configurations_active
    on public.grading_configurations (scope_type, scope_id)
    where is_active;

create table if not exists public.academic_grades (
    id uuid primary key default gen_random_uuid(),
    student_id uuid not null references public.students(id) on delete cascade,
    teaching_assignment_id uuid not null references public.teaching_assignments(id) on delete cascade,
    semester_id uuid not null references public.semesters(id) on delete restrict,
    assignment_score numeric(5,2) check (assignment_score between 0 and 100),
    exam_score numeric(5,2) check (exam_score between 0 and 100),
    practical_score numeric(5,2) check (practical_score between 0 and 100),
    final_score numeric(5,2) check (final_score between 0 and 100),
    grade_status text not null default 'draft' check (grade_status in ('draft', 'confirmed', 'locked')),
    entered_by uuid references public.users(id) on delete set null,
    locked_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    unique (student_id, teaching_assignment_id, semester_id)
);

create table if not exists public.academic_events (
    id uuid primary key default gen_random_uuid(),
    title varchar(255) not null,
    description text,
    event_category text not null default 'academic'
        check (event_category in ('academic', 'exam', 'holiday', 'activity', 'other')),
    start_date date not null,
    end_date date not null,
    created_by uuid references public.users(id) on delete set null,
    created_at timestamptz not null default now(),
    constraint academic_events_date_check check (end_date >= start_date)
);

create table if not exists public.class_schedules (
    id uuid primary key default gen_random_uuid(),
    teaching_assignment_id uuid not null references public.teaching_assignments(id) on delete cascade,
    day smallint not null check (day between 1 and 6),
    start_time time not null,
    end_time time not null,
    room varchar(100),
    created_at timestamptz not null default now(),
    unique (teaching_assignment_id, day, start_time),
    constraint class_schedules_time_check check (end_time > start_time)
);

create table if not exists public.audit_logs (
    id uuid primary key default gen_random_uuid(),
    user_id uuid references public.users(id) on delete set null,
    table_name varchar(100) not null,
    record_id uuid not null,
    action text not null check (action in ('insert', 'update', 'delete')),
    old_data jsonb,
    new_data jsonb,
    created_at timestamptz not null default now()
);

-- ============================================================
-- 3. INDEX TAMBAHAN
-- ============================================================

create index if not exists idx_modules_learning_class on public.modules(learning_class_id);
create index if not exists idx_questions_subject on public.questions(subject_id);
create index if not exists idx_quiz_attempts_student on public.quiz_attempts(student_id);
create index if not exists idx_xp_logs_student_date on public.xp_logs(student_id, event_date);
create index if not exists idx_user_badges_student on public.user_badges(student_id);
create index if not exists idx_projects_learning_class on public.projects(learning_class_id);
create index if not exists idx_project_teams_project on public.project_teams(project_id);
create index if not exists idx_team_members_student on public.team_members(student_id);
create index if not exists idx_milestones_project on public.milestones(project_id);
create index if not exists idx_industry_events_date on public.industry_events(event_date);
create index if not exists idx_event_registrations_student on public.event_registrations(student_id);
create index if not exists idx_mentor_assignments_mentor on public.mentor_assignments(mentor_id);
create index if not exists idx_mentor_assignments_student on public.mentor_assignments(student_id);
create index if not exists idx_mentor_sessions_mentor on public.mentor_sessions(mentor_id);
create index if not exists idx_qa_threads_student on public.qa_threads(student_id);
create index if not exists idx_academic_grades_student on public.academic_grades(student_id);

-- ============================================================
-- 4. COMPATIBILITY VIEW (nama PRD -> data lama)
--    Hanya untuk database legacy. Read-only.
-- ============================================================

create or replace view public.profiles as
select
    u.id,
    u.nama as full_name,
    u.email,
    u.phone,
    u.avatar_url as photo_url,
    case u.role
        when 'guru' then 'teacher'
        when 'siswa' then 'student'
        else u.role
    end as role,
    u.account_status,
    u.show_in_leaderboard,
    u.created_at,
    u.updated_at
from public.users u;

create or replace view public.class_members as
select
    cm.id,
    cm.classroom_id,
    s.id as student_id,
    cm.joined_at,
    cm.status
from public.classroom_members cm
join public.students s on s.profile_id = cm.student_id;

create or replace view public.module_progress as
select
    (array_agg(mp.id))[1] as id,
    m.module_id,
    s.id as student_id,
    true as is_completed,
    max(mp.completed_at) as completed_at,
    100.00::numeric as progress_percent
from public.materials_progress mp
join public.materials m on m.id = mp.material_id
join public.students s on s.profile_id = mp.student_id
where m.module_id is not null
group by m.module_id, s.id;

-- Backfill kalender akademik dari calendar_events (tanpa view agar tidak
-- bertabrakan dengan tabel academic_events yang baru dibuat).
insert into public.academic_events (title, description, event_category, start_date, end_date, created_by, created_at)
select
    ce.title,
    ce.description,
    case ce.event_type
        when 'exam' then 'exam'
        when 'holiday' then 'holiday'
        when 'academic' then 'academic'
        else 'activity'
    end,
    ce.event_date,
    ce.event_date,
    ce.created_by,
    ce.created_at
from public.calendar_events ce
where not exists (
    select 1 from public.academic_events ae
    where ae.title = ce.title and ae.start_date = ce.event_date
);

-- Backfill jadwal kelas dari schedules melalui teaching_assignments.
insert into public.class_schedules (teaching_assignment_id, day, start_time, end_time, room, created_at)
select distinct
    ta.id,
    sc.day_of_week,
    sc.start_time,
    sc.end_time,
    sc.room,
    sc.created_at
from public.schedules sc
join public.classrooms c on c.id = sc.classroom_id
join public.teachers t on t.profile_id = sc.teacher_id
join public.teaching_assignments ta
  on ta.classroom_id = c.id
 and ta.subject_id = sc.subject_id
 and ta.teacher_id = t.id
where sc.day_of_week between 1 and 6
on conflict (teaching_assignment_id, day, start_time) do nothing;

-- ============================================================
-- 5. RLS DASAR UNTUK TABEL BARU
--    Admin penuh + Kajur baca. Policy lengkap ada di schema-v3.sql.
-- ============================================================

do $$
declare
    t text;
begin
    for t in
        select unnest(array[
            'mentors','lab_schedules','questions','question_options','quiz_attempts','quiz_answers',
            'xp_logs','levels','badges','user_badges','gamification_settings','case_studies','projects',
            'project_teams','team_members','milestones','milestone_submissions','rubrics','rubric_scores',
            'portfolios','industry_partners','industry_events','event_registrations','industry_case_studies',
            'mentor_assignments','mentor_sessions','mentor_notes','qa_threads','qa_posts',
            'grading_configurations','academic_grades','academic_events','class_schedules','audit_logs'
        ])
    loop
        execute format('alter table public.%I enable row level security', t);
        execute format('drop policy if exists %I on public.%I', t || '_admin_all', t);
        execute format(
            'create policy %I on public.%I for all to authenticated
             using (public.current_user_role() = ''admin'')
             with check (public.current_user_role() = ''admin'')',
            t || '_admin_all', t
        );
        execute format('drop policy if exists %I on public.%I', t || '_kajur_read', t);
        execute format(
            'create policy %I on public.%I for select to authenticated
             using (public.current_user_role() = ''kajur'')',
            t || '_kajur_read', t
        );
    end loop;
end;
$$;

-- Referensi umum boleh dibaca seluruh pengguna terautentikasi.
do $$
declare
    t text;
begin
    for t in
        select unnest(array['levels','badges','industry_partners','academic_events','class_schedules'])
    loop
        execute format('drop policy if exists %I on public.%I', t || '_read_all', t);
        execute format(
            'create policy %I on public.%I for select to authenticated using (true)',
            t || '_read_all', t
        );
    end loop;
end;
$$;

-- ============================================================
-- 6. SEED
-- ============================================================

insert into public.levels (level_name, minimum_xp, maximum_xp, title) values
    ('Newbie', 0, 99, 'Newbie'),
    ('Coder Muda', 100, 299, 'Coder Muda'),
    ('Debugger', 300, 599, 'Debugger'),
    ('Developer', 600, 999, 'Developer'),
    ('Engineer', 1000, null, 'Engineer')
on conflict (level_name) do nothing;

insert into public.badges (badge_name, description, criteria) values
    ('Bug Hunter', 'Menemukan dan memperbaiki bug', 'Menyelesaikan 10 perbaikan bug'),
    ('SQL Master', 'Menguasai dasar basis data', 'Lulus seluruh kuis Basis Data'),
    ('Tim Kompak', 'Kolaborasi tim yang baik', 'Menyelesaikan seluruh milestone tim'),
    ('Rajin Bertanya', 'Aktif dalam bimbingan', 'Mengikuti 5 sesi bimbingan')
on conflict (badge_name) do nothing;

commit;

-- ============================================================
-- CATATAN CUTOVER
-- ============================================================
-- Setelah aplikasi siap memakai nama PRD:
--   1. Terapkan schema-v3.sql pada environment baru, ATAU
--   2. Lakukan rename terkontrol:
--        users -> profiles (kolom nama -> full_name, avatar_url -> photo_url,
--                            role guru/siswa -> teacher/student)
--        classroom_members -> class_members (student_id -> students.id)
--        materials_progress -> module_progress
--        calendar_events -> academic_events
--        schedules -> class_schedules
--      lalu hapus compatibility view pada file ini.
-- ============================================================
