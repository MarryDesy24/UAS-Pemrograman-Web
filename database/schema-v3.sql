-- ============================================================
-- FUSION LMS — CANONICAL SCHEMA v3.1 (PRD 3.1)
-- Target: Supabase / PostgreSQL 15+
--
-- Gunakan file ini untuk INSTALASI BARU / environment bersih.
-- Untuk database berjalan (nama lama users/classroom_members),
-- gunakan migration-05-prd-compat.sql (aditif, tanpa rename).
--
-- Isi:
--   1. Extensions
--   2. Identitas & autentikasi
--   3. Master akademik
--   4. Sobat Learn
--   5. Sobat Play
--   6. Sobat Project
--   7. Sobat Industry
--   8. Sobat Mentor
--   9. Akademik & layanan bersama
--  10. Index
--  11. Views analytics
--  12. Helper functions (RLS)
--  13. Row Level Security
--  14. Trigger
--  15. Seed data
-- ============================================================

create extension if not exists pgcrypto;

-- ============================================================
-- 1. IDENTITAS & AUTENTIKASI
-- ============================================================

create table if not exists public.profiles (
    id uuid primary key references auth.users(id) on delete cascade,
    full_name text not null,
    email text not null unique,
    phone text,
    photo_url text,
    role text not null default 'student'
        check (role in ('admin', 'kajur', 'teacher', 'student', 'external_mentor')),
    account_status text not null default 'pending'
        check (account_status in ('pending', 'active', 'suspended', 'rejected')),
    show_in_leaderboard boolean not null default false,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table if not exists public.students (
    id uuid primary key default gen_random_uuid(),
    profile_id uuid not null unique references public.profiles(id) on delete cascade,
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
    profile_id uuid not null unique references public.profiles(id) on delete cascade,
    nip varchar(30) unique,
    expertise text,
    teacher_status text not null default 'active'
        check (teacher_status in ('active', 'inactive')),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table if not exists public.department_managers (
    id uuid primary key default gen_random_uuid(),
    profile_id uuid not null unique references public.profiles(id) on delete cascade,
    employee_number varchar(30) unique,
    department_id uuid,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table if not exists public.mentors (
    id uuid primary key default gen_random_uuid(),
    profile_id uuid not null unique references public.profiles(id) on delete cascade,
    mentor_type text not null default 'external'
        check (mentor_type in ('internal', 'external')),
    institution text,
    expertise text,
    biography text,
    availability_status text not null default 'available'
        check (availability_status in ('available', 'busy', 'inactive')),
    verification_status text not null default 'pending'
        check (verification_status in ('pending', 'verified', 'rejected')),
    verified_by uuid references public.profiles(id) on delete set null,
    verified_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

-- ============================================================
-- 2. MASTER AKADEMIK
-- ============================================================

create table if not exists public.departments (
    id uuid primary key default gen_random_uuid(),
    code varchar(20) not null unique,
    name varchar(255) not null,
    description text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

alter table public.department_managers
    drop constraint if exists department_managers_department_id_fkey;
alter table public.department_managers
    add constraint department_managers_department_id_fkey
    foreign key (department_id) references public.departments(id) on delete set null;

create table if not exists public.academic_years (
    id uuid primary key default gen_random_uuid(),
    year_name varchar(20) not null unique,
    start_date date not null,
    end_date date not null,
    is_active boolean not null default false,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint academic_years_date_check check (end_date >= start_date)
);

create table if not exists public.semesters (
    id uuid primary key default gen_random_uuid(),
    academic_year_id uuid not null references public.academic_years(id) on delete cascade,
    semester_name varchar(20) not null,
    start_date date not null,
    end_date date not null,
    is_active boolean not null default false,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    unique (academic_year_id, semester_name),
    constraint semesters_date_check check (end_date >= start_date)
);

create table if not exists public.subjects (
    id uuid primary key default gen_random_uuid(),
    department_id uuid not null references public.departments(id) on delete restrict,
    subject_code varchar(30) not null unique,
    subject_name varchar(255) not null,
    grade_level smallint not null check (grade_level in (10, 11, 12)),
    description text,
    learning_outcomes text,
    is_active boolean not null default true,
    archived_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table if not exists public.subject_prerequisites (
    id uuid primary key default gen_random_uuid(),
    subject_id uuid not null references public.subjects(id) on delete cascade,
    prerequisite_subject_id uuid not null references public.subjects(id) on delete cascade,
    requirement_note text,
    created_at timestamptz not null default now(),
    unique (subject_id, prerequisite_subject_id),
    constraint subject_prerequisites_no_self check (subject_id <> prerequisite_subject_id)
);

create table if not exists public.classrooms (
    id uuid primary key default gen_random_uuid(),
    department_id uuid not null references public.departments(id) on delete restrict,
    academic_year_id uuid not null references public.academic_years(id) on delete restrict,
    class_name varchar(100) not null,
    grade_level smallint not null check (grade_level in (10, 11, 12)),
    homeroom_teacher_id uuid references public.teachers(id) on delete set null,
    status text not null default 'active' check (status in ('active', 'inactive')),
    archived_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    unique (academic_year_id, class_name)
);

create table if not exists public.class_members (
    id uuid primary key default gen_random_uuid(),
    classroom_id uuid not null references public.classrooms(id) on delete cascade,
    student_id uuid not null references public.students(id) on delete cascade,
    joined_at timestamptz not null default now(),
    status text not null default 'active' check (status in ('active', 'inactive')),
    unique (classroom_id, student_id)
);

create table if not exists public.teaching_assignments (
    id uuid primary key default gen_random_uuid(),
    teacher_id uuid not null references public.teachers(id) on delete cascade,
    subject_id uuid not null references public.subjects(id) on delete restrict,
    classroom_id uuid not null references public.classrooms(id) on delete cascade,
    semester_id uuid not null references public.semesters(id) on delete restrict,
    assignment_status text not null default 'active' check (assignment_status in ('active', 'inactive')),
    created_at timestamptz not null default now(),
    unique (teacher_id, subject_id, classroom_id, semester_id)
);

create table if not exists public.learning_classes (
    id uuid primary key default gen_random_uuid(),
    teaching_assignment_id uuid not null references public.teaching_assignments(id) on delete cascade,
    classroom_id uuid not null references public.classrooms(id) on delete cascade,
    teacher_id uuid not null references public.teachers(id) on delete cascade,
    subject_id uuid not null references public.subjects(id) on delete restrict,
    class_name varchar(255) not null,
    class_code varchar(50) not null unique,
    description text,
    status text not null default 'draft' check (status in ('draft', 'active', 'archived')),
    archived_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table if not exists public.learning_class_members (
    id uuid primary key default gen_random_uuid(),
    learning_class_id uuid not null references public.learning_classes(id) on delete cascade,
    student_id uuid not null references public.students(id) on delete cascade,
    joined_at timestamptz not null default now(),
    status text not null default 'active' check (status in ('active', 'inactive')),
    unique (learning_class_id, student_id)
);

-- ============================================================
-- 3. SOBAT LEARN
-- ============================================================

create table if not exists public.modules (
    id uuid primary key default gen_random_uuid(),
    learning_class_id uuid not null references public.learning_classes(id) on delete cascade,
    teacher_id uuid not null references public.teachers(id) on delete cascade,
    title varchar(255) not null,
    description text,
    learning_objectives text,
    prior_competencies text,
    main_material text,
    triggering_questions text,
    "references" text,
    order_no integer not null default 1,
    is_published boolean not null default false,
    qr_token varchar(64) not null unique default replace(gen_random_uuid()::text, '-', ''),
    phase text not null default 'independent'
        check (phase in ('before_lab', 'after_lab', 'independent')),
    archived_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    unique (learning_class_id, order_no)
);

create table if not exists public.materials (
    id uuid primary key default gen_random_uuid(),
    module_id uuid not null references public.modules(id) on delete cascade,
    title varchar(255) not null,
    description text,
    type text not null check (type in ('pdf', 'docx', 'ppt', 'youtube')),
    file_url text,
    youtube_url text,
    is_downloadable boolean not null default true,
    order_no integer not null default 1,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table if not exists public.module_progress (
    id uuid primary key default gen_random_uuid(),
    module_id uuid not null references public.modules(id) on delete cascade,
    student_id uuid not null references public.students(id) on delete cascade,
    is_completed boolean not null default false,
    completed_at timestamptz,
    progress_percent numeric(5,2) not null default 0 check (progress_percent between 0 and 100),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    unique (module_id, student_id)
);

create table if not exists public.assessments (
    id uuid primary key default gen_random_uuid(),
    module_id uuid not null references public.modules(id) on delete cascade,
    title varchar(255) not null,
    description text,
    type text not null
        check (type in ('pretest', 'posttest', 'quiz', 'lkpd', 'assignment', 'exam')),
    start_at timestamptz,
    deadline timestamptz,
    max_score numeric(6,2) not null default 100 check (max_score > 0),
    passing_score numeric(6,2) not null default 0 check (passing_score >= 0),
    time_limit_minutes integer check (time_limit_minutes is null or time_limit_minutes > 0),
    max_attempts integer not null default 1 check (max_attempts > 0),
    shuffle boolean not null default false,
    is_auto_graded boolean not null default false,
    points_enabled boolean not null default true,
    status text not null default 'draft' check (status in ('draft', 'published', 'closed')),
    archived_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint assessments_passing_score_check check (passing_score <= max_score)
);

create table if not exists public.submissions (
    id uuid primary key default gen_random_uuid(),
    assessment_id uuid not null references public.assessments(id) on delete cascade,
    student_id uuid not null references public.students(id) on delete cascade,
    attempt_no integer not null default 1 check (attempt_no > 0),
    file_url text,
    submission_text text,
    submitted_at timestamptz,
    status text not null default 'draft' check (status in ('draft', 'submitted', 'graded')),
    score numeric(6,2) check (score is null or score >= 0),
    feedback text,
    graded_by uuid references public.profiles(id) on delete set null,
    graded_at timestamptz,
    deadline_override_until timestamptz,
    override_granted_by uuid references public.profiles(id) on delete set null,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    unique (assessment_id, student_id, attempt_no)
);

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

-- ============================================================
-- 4. SOBAT PLAY
-- ============================================================

create table if not exists public.questions (
    id uuid primary key default gen_random_uuid(),
    subject_id uuid not null references public.subjects(id) on delete cascade,
    module_id uuid references public.modules(id) on delete set null,
    question_text text not null,
    question_type text not null
        check (question_type in ('multiple_choice', 'multiple_answer', 'true_false', 'short_answer', 'essay')),
    difficulty_level text not null default 'medium'
        check (difficulty_level in ('easy', 'medium', 'hard')),
    explanation text,
    media_url text,
    media_type text check (media_type in ('image', 'video', 'link')),
    created_by uuid references public.profiles(id) on delete set null,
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

create table if not exists public.assessment_questions (
    id uuid primary key default gen_random_uuid(),
    assessment_id uuid not null references public.assessments(id) on delete cascade,
    question_id uuid not null references public.questions(id) on delete restrict,
    order_no integer not null default 1,
    points numeric(6,2) not null default 1 check (points > 0),
    created_at timestamptz not null default now(),
    unique (assessment_id, question_id)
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

-- ============================================================
-- 5. SOBAT PROJECT
-- ============================================================

create table if not exists public.case_studies (
    id uuid primary key default gen_random_uuid(),
    title varchar(255) not null,
    description text,
    subject_id uuid references public.subjects(id) on delete set null,
    grade_level smallint check (grade_level in (10, 11, 12)),
    industry_category varchar(100),
    difficulty_level text not null default 'medium'
        check (difficulty_level in ('easy', 'medium', 'hard')),
    source_type text not null default 'internal'
        check (source_type in ('internal', 'industry', 'community', 'competition', 'other')),
    attachment_url text,
    created_by uuid references public.profiles(id) on delete set null,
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
    submitted_by uuid references public.profiles(id) on delete set null,
    file_url text,
    evidence_url text,
    status text not null default 'waiting_review'
        check (status in ('not_started', 'in_progress', 'waiting_review', 'revision', 'approved')),
    feedback text,
    reviewed_by uuid references public.profiles(id) on delete set null,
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
    assessed_by uuid references public.profiles(id) on delete set null,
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

-- ============================================================
-- 6. SOBAT INDUSTRY
-- ============================================================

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
    event_type text not null
        check (event_type in ('webinar', 'tour', 'workshop', 'bootcamp', 'other')),
    event_date date not null,
    start_time time,
    end_time time,
    quota integer check (quota is null or quota > 0),
    meeting_url text,
    recording_url text,
    created_by uuid references public.profiles(id) on delete set null,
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

-- ============================================================
-- 7. SOBAT MENTOR
-- ============================================================

create table if not exists public.mentor_assignments (
    id uuid primary key default gen_random_uuid(),
    mentor_id uuid not null references public.mentors(id) on delete cascade,
    student_id uuid references public.students(id) on delete cascade,
    project_team_id uuid references public.project_teams(id) on delete cascade,
    assigned_by uuid references public.profiles(id) on delete set null,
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
    sender_id uuid not null references public.profiles(id) on delete cascade,
    message text not null,
    attachment_url text,
    created_at timestamptz not null default now()
);

-- ============================================================
-- 8. AKADEMIK & LAYANAN BERSAMA
-- ============================================================

create table if not exists public.grading_configurations (
    id uuid primary key default gen_random_uuid(),
    scope_type text not null check (scope_type in ('department', 'subject', 'academic_year')),
    scope_id uuid not null,
    assignment_weight numeric(5,2) not null default 30,
    exam_weight numeric(5,2) not null default 40,
    practical_weight numeric(5,2) not null default 30,
    passing_score numeric(5,2) not null default 75 check (passing_score between 0 and 100),
    is_active boolean not null default true,
    created_by uuid references public.profiles(id) on delete set null,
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
    entered_by uuid references public.profiles(id) on delete set null,
    locked_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    unique (student_id, teaching_assignment_id, semester_id)
);

create table if not exists public.announcements (
    id uuid primary key default gen_random_uuid(),
    title varchar(255) not null,
    content text not null,
    target_role text not null default 'all'
        check (target_role in ('all', 'admin', 'kajur', 'teacher', 'student', 'external_mentor')),
    classroom_id uuid references public.classrooms(id) on delete cascade,
    created_by uuid references public.profiles(id) on delete set null,
    published_at timestamptz,
    created_at timestamptz not null default now()
);

create table if not exists public.academic_events (
    id uuid primary key default gen_random_uuid(),
    title varchar(255) not null,
    description text,
    event_category text not null default 'academic'
        check (event_category in ('academic', 'exam', 'holiday', 'activity', 'other')),
    start_date date not null,
    end_date date not null,
    created_by uuid references public.profiles(id) on delete set null,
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

create table if not exists public.notifications (
    id uuid primary key default gen_random_uuid(),
    recipient_id uuid not null references public.profiles(id) on delete cascade,
    title varchar(255) not null,
    message text not null,
    notification_type text not null default 'info'
        check (notification_type in ('info', 'assignment', 'deadline', 'grade', 'system')),
    reference_id uuid,
    is_read boolean not null default false,
    created_at timestamptz not null default now()
);

create table if not exists public.activity_logs (
    id uuid primary key default gen_random_uuid(),
    user_id uuid references public.profiles(id) on delete set null,
    program text not null
        check (program in ('learn', 'play', 'project', 'industry', 'mentor', 'analytics', 'siakad')),
    action varchar(100) not null,
    reference_id uuid,
    metadata jsonb not null default '{}'::jsonb,
    created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
    id uuid primary key default gen_random_uuid(),
    user_id uuid references public.profiles(id) on delete set null,
    table_name varchar(100) not null,
    record_id uuid not null,
    action text not null check (action in ('insert', 'update', 'delete')),
    old_data jsonb,
    new_data jsonb,
    created_at timestamptz not null default now()
);

-- ============================================================
-- 9. INDEX
-- ============================================================

create index if not exists idx_profiles_role on public.profiles(role);
create index if not exists idx_profiles_account_status on public.profiles(account_status);
create index if not exists idx_students_profile on public.students(profile_id);
create index if not exists idx_teachers_profile on public.teachers(profile_id);
create index if not exists idx_mentors_profile on public.mentors(profile_id);
create index if not exists idx_subjects_department on public.subjects(department_id);
create index if not exists idx_subjects_grade on public.subjects(grade_level);
create index if not exists idx_classrooms_year on public.classrooms(academic_year_id);
create index if not exists idx_class_members_student on public.class_members(student_id);
create index if not exists idx_teaching_assignments_teacher on public.teaching_assignments(teacher_id);
create index if not exists idx_teaching_assignments_classroom on public.teaching_assignments(classroom_id);
create index if not exists idx_learning_classes_teacher on public.learning_classes(teacher_id);
create index if not exists idx_lcm_student on public.learning_class_members(student_id);
create index if not exists idx_modules_class on public.modules(learning_class_id);
create index if not exists idx_materials_module on public.materials(module_id);
create index if not exists idx_module_progress_student on public.module_progress(student_id);
create index if not exists idx_assessments_module on public.assessments(module_id);
create index if not exists idx_submissions_student on public.submissions(student_id);
create index if not exists idx_assessment_questions_assessment on public.assessment_questions(assessment_id);
create index if not exists idx_quiz_attempts_student on public.quiz_attempts(student_id);
create index if not exists idx_xp_logs_student_date on public.xp_logs(student_id, event_date);
create index if not exists idx_user_badges_student on public.user_badges(student_id);
create index if not exists idx_projects_class on public.projects(learning_class_id);
create index if not exists idx_project_teams_project on public.project_teams(project_id);
create index if not exists idx_team_members_student on public.team_members(student_id);
create index if not exists idx_milestones_project on public.milestones(project_id);
create index if not exists idx_milestone_submissions_team on public.milestone_submissions(team_id);
create index if not exists idx_rubric_scores_rubric on public.rubric_scores(rubric_id);
create index if not exists idx_portfolios_student on public.portfolios(student_id);
create index if not exists idx_industry_events_date on public.industry_events(event_date);
create index if not exists idx_event_registrations_student on public.event_registrations(student_id);
create index if not exists idx_mentor_assignments_mentor on public.mentor_assignments(mentor_id);
create index if not exists idx_mentor_assignments_student on public.mentor_assignments(student_id);
create index if not exists idx_mentor_sessions_mentor on public.mentor_sessions(mentor_id);
create index if not exists idx_qa_threads_student on public.qa_threads(student_id);
create index if not exists idx_academic_grades_student on public.academic_grades(student_id);
create index if not exists idx_announcements_published on public.announcements(published_at);
create index if not exists idx_notifications_recipient on public.notifications(recipient_id, is_read);
create index if not exists idx_activity_logs_program on public.activity_logs(program, created_at);
create index if not exists idx_audit_logs_table on public.audit_logs(table_name, created_at);

-- ============================================================
-- 10. VIEWS ANALYTICS (menghormati RLS pemanggil)
-- ============================================================

create or replace view public.v_student_learning_progress
with (security_invoker = true) as
select
    s.id as student_id,
    lc.subject_id,
    count(distinct m.id) as total_modules,
    count(distinct mp.module_id) filter (where mp.is_completed) as completed_modules,
    coalesce(round(
        100.0 * count(distinct mp.module_id) filter (where mp.is_completed)
        / nullif(count(distinct m.id), 0), 2), 0) as progress_percent
from public.students s
join public.learning_class_members lcm on lcm.student_id = s.id and lcm.status = 'active'
join public.learning_classes lc on lc.id = lcm.learning_class_id
join public.modules m on m.learning_class_id = lc.id and m.is_published and m.archived_at is null
left join public.module_progress mp on mp.module_id = m.id and mp.student_id = s.id
group by s.id, lc.subject_id;

create or replace view public.v_class_learning_progress
with (security_invoker = true) as
select
    lc.id as learning_class_id,
    lc.class_name,
    count(distinct lcm.student_id) as total_students,
    count(distinct m.id) as total_modules,
    count(distinct mp.module_id) filter (where mp.is_completed) as completed_module_rows,
    coalesce(round(
        100.0 * count(distinct mp.module_id) filter (where mp.is_completed)
        / nullif(count(distinct lcm.student_id) * count(distinct m.id), 0), 2), 0) as progress_percent
from public.learning_classes lc
left join public.learning_class_members lcm on lcm.learning_class_id = lc.id and lcm.status = 'active'
left join public.modules m on m.learning_class_id = lc.id and m.archived_at is null
left join public.module_progress mp on mp.module_id = m.id and mp.student_id = lcm.student_id
group by lc.id, lc.class_name;

create or replace view public.v_subject_statistics
with (security_invoker = true) as
select
    sub.id as subject_id,
    sub.subject_name,
    sub.grade_level,
    count(distinct lc.id) as total_learning_classes,
    count(distinct lcm.student_id) as total_students,
    coalesce(round(avg(g.final_score), 2), 0) as average_final_score
from public.subjects sub
left join public.learning_classes lc on lc.subject_id = sub.id
left join public.learning_class_members lcm on lcm.learning_class_id = lc.id and lcm.status = 'active'
left join public.teaching_assignments ta on ta.subject_id = sub.id
left join public.academic_grades g on g.teaching_assignment_id = ta.id
group by sub.id, sub.subject_name, sub.grade_level;

create or replace view public.v_student_grade_summary
with (security_invoker = true) as
select
    g.student_id,
    g.semester_id,
    count(*) as total_grades,
    coalesce(round(avg(g.final_score), 2), 0) as average_final_score,
    count(*) filter (where g.final_score >= gc.passing_score) as passed_count
from public.academic_grades g
left join public.teaching_assignments ta on ta.id = g.teaching_assignment_id
left join public.grading_configurations gc
    on gc.scope_type = 'subject' and gc.scope_id = ta.subject_id and gc.is_active
group by g.student_id, g.semester_id, gc.passing_score;

create or replace view public.v_teacher_class_summary
with (security_invoker = true) as
select
    t.id as teacher_id,
    count(distinct lc.id) as total_learning_classes,
    count(distinct lcm.student_id) as total_students,
    count(distinct m.id) as total_modules,
    count(distinct a.id) as total_assessments
from public.teachers t
left join public.learning_classes lc on lc.teacher_id = t.id
left join public.learning_class_members lcm on lcm.learning_class_id = lc.id and lcm.status = 'active'
left join public.modules m on m.learning_class_id = lc.id
left join public.assessments a on a.module_id = m.id
group by t.id;

create or replace view public.v_project_progress
with (security_invoker = true) as
select
    p.id as project_id,
    p.learning_class_id,
    p.status,
    count(distinct ms.id) as total_milestones,
    count(distinct ms.id) filter (where ms.status = 'approved') as approved_milestones,
    coalesce(round(
        100.0 * count(distinct ms.id) filter (where ms.status = 'approved')
        / nullif(count(distinct ms.id), 0), 2), 0) as progress_percent
from public.projects p
left join public.milestones ms on ms.project_id = p.id
group by p.id, p.learning_class_id, p.status;

create or replace view public.v_industry_participation
with (security_invoker = true) as
select
    e.id as event_id,
    e.title,
    e.event_type,
    count(distinct r.student_id) as total_registered,
    count(distinct r.student_id) filter (where r.attendance_status = 'present') as total_present
from public.industry_events e
left join public.event_registrations r on r.event_id = e.id and r.registration_status <> 'cancelled'
group by e.id, e.title, e.event_type;

create or replace view public.v_mentor_activity
with (security_invoker = true) as
select
    m.id as mentor_id,
    count(distinct ma.student_id) as total_assigned_students,
    count(distinct ms.id) as total_sessions,
    count(distinct ms.id) filter (where ms.status = 'completed') as completed_sessions
from public.mentors m
left join public.mentor_assignments ma on ma.mentor_id = m.id and ma.status = 'active'
left join public.mentor_sessions ms on ms.mentor_id = m.id
group by m.id;

create or replace view public.v_program_analytics
with (security_invoker = true) as
select
    program,
    action,
    count(*) as total_events,
    count(distinct user_id) as unique_users,
    max(created_at) as last_activity
from public.activity_logs
group by program, action;

-- ============================================================
-- 11. HELPER FUNCTIONS (RLS)
-- Semua SECURITY DEFINER agar tidak rekursif terhadap RLS.
-- ============================================================

create or replace function public.current_role_name()
returns text language sql stable security definer set search_path = public as $$
    select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
    select coalesce(public.current_role_name() = 'admin', false);
$$;

create or replace function public.is_kajur()
returns boolean language sql stable security definer set search_path = public as $$
    select coalesce(public.current_role_name() = 'kajur', false);
$$;

create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = public as $$
    select coalesce(public.current_role_name() in ('admin', 'kajur'), false);
$$;

create or replace function public.current_teacher_id()
returns uuid language sql stable security definer set search_path = public as $$
    select id from public.teachers where profile_id = auth.uid();
$$;

create or replace function public.current_student_id()
returns uuid language sql stable security definer set search_path = public as $$
    select id from public.students where profile_id = auth.uid();
$$;

create or replace function public.current_mentor_id()
returns uuid language sql stable security definer set search_path = public as $$
    select id from public.mentors where profile_id = auth.uid();
$$;

create or replace function public.teacher_owns_learning_class(p_learning_class uuid)
returns boolean language sql stable security definer set search_path = public as $$
    select exists (
        select 1 from public.learning_classes
        where id = p_learning_class and teacher_id = public.current_teacher_id()
    );
$$;

create or replace function public.student_in_learning_class(p_learning_class uuid)
returns boolean language sql stable security definer set search_path = public as $$
    select exists (
        select 1 from public.learning_class_members
        where learning_class_id = p_learning_class
          and student_id = public.current_student_id()
          and status = 'active'
    );
$$;

create or replace function public.teacher_in_classroom(p_classroom uuid)
returns boolean language sql stable security definer set search_path = public as $$
    select exists (
        select 1 from public.teaching_assignments
        where classroom_id = p_classroom and teacher_id = public.current_teacher_id()
    );
$$;

create or replace function public.student_in_classroom(p_classroom uuid)
returns boolean language sql stable security definer set search_path = public as $$
    select exists (
        select 1 from public.class_members
        where classroom_id = p_classroom
          and student_id = public.current_student_id()
          and status = 'active'
    );
$$;

create or replace function public.teacher_can_view_student(p_student uuid)
returns boolean language sql stable security definer set search_path = public as $$
    select exists (
        select 1
        from public.learning_class_members lcm
        join public.learning_classes lc on lc.id = lcm.learning_class_id
        where lcm.student_id = p_student
          and lc.teacher_id = public.current_teacher_id()
    );
$$;

create or replace function public.teacher_owns_module(p_module uuid)
returns boolean language sql stable security definer set search_path = public as $$
    select exists (
        select 1
        from public.modules m
        join public.learning_classes lc on lc.id = m.learning_class_id
        where m.id = p_module and lc.teacher_id = public.current_teacher_id()
    );
$$;

create or replace function public.student_has_module(p_module uuid)
returns boolean language sql stable security definer set search_path = public as $$
    select exists (
        select 1
        from public.modules m
        join public.learning_class_members lcm on lcm.learning_class_id = m.learning_class_id
        where m.id = p_module
          and lcm.student_id = public.current_student_id()
          and lcm.status = 'active'
    );
$$;

create or replace function public.teacher_owns_assessment(p_assessment uuid)
returns boolean language sql stable security definer set search_path = public as $$
    select exists (
        select 1
        from public.assessments a
        join public.modules m on m.id = a.module_id
        join public.learning_classes lc on lc.id = m.learning_class_id
        where a.id = p_assessment and lc.teacher_id = public.current_teacher_id()
    );
$$;

create or replace function public.student_has_assessment(p_assessment uuid)
returns boolean language sql stable security definer set search_path = public as $$
    select exists (
        select 1
        from public.assessments a
        join public.modules m on m.id = a.module_id
        join public.learning_class_members lcm on lcm.learning_class_id = m.learning_class_id
        where a.id = p_assessment
          and lcm.student_id = public.current_student_id()
          and lcm.status = 'active'
    );
$$;

create or replace function public.teacher_owns_project(p_project uuid)
returns boolean language sql stable security definer set search_path = public as $$
    select exists (
        select 1 from public.projects p
        where p.id = p_project and p.teacher_id = public.current_teacher_id()
    ) or exists (
        select 1 from public.project_teams pt
        where pt.project_id = p_project and pt.supervisor_teacher_id = public.current_teacher_id()
    );
$$;

create or replace function public.student_in_project(p_project uuid)
returns boolean language sql stable security definer set search_path = public as $$
    select exists (
        select 1
        from public.team_members tm
        join public.project_teams pt on pt.id = tm.team_id
        where pt.project_id = p_project and tm.student_id = public.current_student_id()
    );
$$;

create or replace function public.mentor_can_view_student(p_student uuid)
returns boolean language sql stable security definer set search_path = public as $$
    select exists (
        select 1 from public.mentor_assignments ma
        where ma.mentor_id = public.current_mentor_id()
          and ma.status = 'active'
          and (ma.student_id = p_student
               or exists (
                   select 1 from public.team_members tm
                   where tm.team_id = ma.project_team_id and tm.student_id = p_student
               ))
    );
$$;

create or replace function public.mentor_can_view_team(p_team uuid)
returns boolean language sql stable security definer set search_path = public as $$
    select exists (
        select 1 from public.mentor_assignments ma
        where ma.mentor_id = public.current_mentor_id()
          and ma.status = 'active'
          and ma.project_team_id = p_team
    );
$$;

-- ============================================================
-- 12. ROW LEVEL SECURITY
-- ============================================================

alter table public.profiles enable row level security;
alter table public.students enable row level security;
alter table public.teachers enable row level security;
alter table public.department_managers enable row level security;
alter table public.mentors enable row level security;
alter table public.departments enable row level security;
alter table public.academic_years enable row level security;
alter table public.semesters enable row level security;
alter table public.subjects enable row level security;
alter table public.subject_prerequisites enable row level security;
alter table public.classrooms enable row level security;
alter table public.class_members enable row level security;
alter table public.teaching_assignments enable row level security;
alter table public.learning_classes enable row level security;
alter table public.learning_class_members enable row level security;
alter table public.modules enable row level security;
alter table public.materials enable row level security;
alter table public.module_progress enable row level security;
alter table public.assessments enable row level security;
alter table public.submissions enable row level security;
alter table public.lab_schedules enable row level security;
alter table public.questions enable row level security;
alter table public.question_options enable row level security;
alter table public.assessment_questions enable row level security;
alter table public.quiz_attempts enable row level security;
alter table public.quiz_answers enable row level security;
alter table public.xp_logs enable row level security;
alter table public.levels enable row level security;
alter table public.badges enable row level security;
alter table public.user_badges enable row level security;
alter table public.gamification_settings enable row level security;
alter table public.case_studies enable row level security;
alter table public.projects enable row level security;
alter table public.project_teams enable row level security;
alter table public.team_members enable row level security;
alter table public.milestones enable row level security;
alter table public.milestone_submissions enable row level security;
alter table public.rubrics enable row level security;
alter table public.rubric_scores enable row level security;
alter table public.portfolios enable row level security;
alter table public.industry_partners enable row level security;
alter table public.industry_events enable row level security;
alter table public.event_registrations enable row level security;
alter table public.industry_case_studies enable row level security;
alter table public.mentor_assignments enable row level security;
alter table public.mentor_sessions enable row level security;
alter table public.mentor_notes enable row level security;
alter table public.qa_threads enable row level security;
alter table public.qa_posts enable row level security;
alter table public.grading_configurations enable row level security;
alter table public.academic_grades enable row level security;
alter table public.announcements enable row level security;
alter table public.academic_events enable row level security;
alter table public.class_schedules enable row level security;
alter table public.notifications enable row level security;
alter table public.activity_logs enable row level security;
alter table public.audit_logs enable row level security;

-- profiles
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
    using (id = auth.uid() or public.is_staff());
drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles for update to authenticated
    using (id = auth.uid() or public.is_admin())
    with check (id = auth.uid() or public.is_admin());
drop policy if exists profiles_admin_all on public.profiles;
create policy profiles_admin_all on public.profiles for all to authenticated
    using (public.is_admin()) with check (public.is_admin());

-- students / teachers
drop policy if exists students_select on public.students;
create policy students_select on public.students for select to authenticated
    using (profile_id = auth.uid() or public.is_staff() or public.teacher_can_view_student(id)
           or public.mentor_can_view_student(id));
drop policy if exists students_admin_write on public.students;
create policy students_admin_write on public.students for all to authenticated
    using (public.is_admin()) with check (public.is_admin());

drop policy if exists teachers_select on public.teachers;
create policy teachers_select on public.teachers for select to authenticated
    using (profile_id = auth.uid() or public.is_staff());
drop policy if exists teachers_admin_write on public.teachers;
create policy teachers_admin_write on public.teachers for all to authenticated
    using (public.is_admin()) with check (public.is_admin());

drop policy if exists department_managers_select on public.department_managers;
create policy department_managers_select on public.department_managers for select to authenticated
    using (profile_id = auth.uid() or public.is_staff());
drop policy if exists department_managers_admin on public.department_managers;
create policy department_managers_admin on public.department_managers for all to authenticated
    using (public.is_admin()) with check (public.is_admin());

-- mentors
drop policy if exists mentors_select on public.mentors;
create policy mentors_select on public.mentors for select to authenticated
    using (profile_id = auth.uid() or public.is_staff());
drop policy if exists mentors_admin_write on public.mentors;
create policy mentors_admin_write on public.mentors for all to authenticated
    using (public.is_admin()) with check (public.is_admin());
drop policy if exists mentors_update_self on public.mentors;
create policy mentors_update_self on public.mentors for update to authenticated
    using (profile_id = auth.uid()) with check (profile_id = auth.uid());

-- reference tables: read all authenticated, write admin
drop policy if exists departments_read on public.departments;
create policy departments_read on public.departments for select to authenticated using (true);
drop policy if exists departments_admin on public.departments;
create policy departments_admin on public.departments for all to authenticated
    using (public.is_admin()) with check (public.is_admin());

drop policy if exists academic_years_read on public.academic_years;
create policy academic_years_read on public.academic_years for select to authenticated using (true);
drop policy if exists academic_years_admin on public.academic_years;
create policy academic_years_admin on public.academic_years for all to authenticated
    using (public.is_admin()) with check (public.is_admin());

drop policy if exists semesters_read on public.semesters;
create policy semesters_read on public.semesters for select to authenticated using (true);
drop policy if exists semesters_admin on public.semesters;
create policy semesters_admin on public.semesters for all to authenticated
    using (public.is_admin()) with check (public.is_admin());

drop policy if exists subjects_read on public.subjects;
create policy subjects_read on public.subjects for select to authenticated using (true);
drop policy if exists subjects_admin on public.subjects;
create policy subjects_admin on public.subjects for all to authenticated
    using (public.is_admin()) with check (public.is_admin());

drop policy if exists prerequisites_read on public.subject_prerequisites;
create policy prerequisites_read on public.subject_prerequisites for select to authenticated using (true);
drop policy if exists prerequisites_admin on public.subject_prerequisites;
create policy prerequisites_admin on public.subject_prerequisites for all to authenticated
    using (public.is_admin()) with check (public.is_admin());

-- classrooms & members
drop policy if exists classrooms_select on public.classrooms;
create policy classrooms_select on public.classrooms for select to authenticated
    using (public.is_staff() or public.teacher_in_classroom(id) or public.student_in_classroom(id));
drop policy if exists classrooms_admin on public.classrooms;
create policy classrooms_admin on public.classrooms for all to authenticated
    using (public.is_admin()) with check (public.is_admin());

drop policy if exists class_members_select on public.class_members;
create policy class_members_select on public.class_members for select to authenticated
    using (public.is_staff() or student_id = public.current_student_id()
           or public.teacher_in_classroom(classroom_id));
drop policy if exists class_members_admin on public.class_members;
create policy class_members_admin on public.class_members for all to authenticated
    using (public.is_admin()) with check (public.is_admin());

-- teaching assignments
drop policy if exists teaching_assignments_select on public.teaching_assignments;
create policy teaching_assignments_select on public.teaching_assignments for select to authenticated
    using (public.is_staff() or teacher_id = public.current_teacher_id()
           or public.student_in_classroom(classroom_id));
drop policy if exists teaching_assignments_admin on public.teaching_assignments;
create policy teaching_assignments_admin on public.teaching_assignments for all to authenticated
    using (public.is_admin()) with check (public.is_admin());

-- learning classes
drop policy if exists learning_classes_select on public.learning_classes;
create policy learning_classes_select on public.learning_classes for select to authenticated
    using (public.is_staff() or teacher_id = public.current_teacher_id()
           or public.student_in_learning_class(id));
drop policy if exists learning_classes_teacher_write on public.learning_classes;
create policy learning_classes_teacher_write on public.learning_classes for all to authenticated
    using (teacher_id = public.current_teacher_id() or public.is_admin())
    with check (teacher_id = public.current_teacher_id() or public.is_admin());

drop policy if exists lcm_select on public.learning_class_members;
create policy lcm_select on public.learning_class_members for select to authenticated
    using (public.is_staff() or student_id = public.current_student_id()
           or public.teacher_owns_learning_class(learning_class_id));
drop policy if exists lcm_teacher_write on public.learning_class_members;
create policy lcm_teacher_write on public.learning_class_members for all to authenticated
    using (public.teacher_owns_learning_class(learning_class_id) or public.is_admin())
    with check (public.teacher_owns_learning_class(learning_class_id) or public.is_admin());

-- modules & materials
drop policy if exists modules_select on public.modules;
create policy modules_select on public.modules for select to authenticated
    using (public.is_staff() or public.teacher_owns_learning_class(learning_class_id)
           or (is_published and public.student_in_learning_class(learning_class_id)));
drop policy if exists modules_teacher_write on public.modules;
create policy modules_teacher_write on public.modules for all to authenticated
    using (public.teacher_owns_learning_class(learning_class_id) or public.is_admin())
    with check (public.teacher_owns_learning_class(learning_class_id) or public.is_admin());

drop policy if exists materials_select on public.materials;
create policy materials_select on public.materials for select to authenticated
    using (exists (
        select 1 from public.modules m
        where m.id = materials.module_id
          and (public.is_staff() or public.teacher_owns_learning_class(m.learning_class_id)
               or (m.is_published and public.student_in_learning_class(m.learning_class_id)))
    ));
drop policy if exists materials_teacher_write on public.materials;
create policy materials_teacher_write on public.materials for all to authenticated
    using (public.teacher_owns_module(module_id) or public.is_admin())
    with check (public.teacher_owns_module(module_id) or public.is_admin());

drop policy if exists module_progress_select on public.module_progress;
create policy module_progress_select on public.module_progress for select to authenticated
    using (public.is_staff() or student_id = public.current_student_id()
           or public.teacher_owns_module(module_id) or public.mentor_can_view_student(student_id));
drop policy if exists module_progress_student_write on public.module_progress;
create policy module_progress_student_write on public.module_progress for all to authenticated
    using (student_id = public.current_student_id())
    with check (student_id = public.current_student_id());

-- assessments & submissions
drop policy if exists assessments_select on public.assessments;
create policy assessments_select on public.assessments for select to authenticated
    using (public.is_staff() or public.teacher_owns_module(module_id)
           or (status = 'published' and public.student_has_module(module_id)));
drop policy if exists assessments_teacher_write on public.assessments;
create policy assessments_teacher_write on public.assessments for all to authenticated
    using (public.teacher_owns_module(module_id) or public.is_admin())
    with check (public.teacher_owns_module(module_id) or public.is_admin());

drop policy if exists submissions_select on public.submissions;
create policy submissions_select on public.submissions for select to authenticated
    using (public.is_staff() or student_id = public.current_student_id()
           or public.teacher_owns_assessment(assessment_id));
drop policy if exists submissions_student_write on public.submissions;
create policy submissions_student_write on public.submissions for all to authenticated
    using (student_id = public.current_student_id() or public.teacher_owns_assessment(assessment_id))
    with check (student_id = public.current_student_id() or public.teacher_owns_assessment(assessment_id));

-- lab schedules
drop policy if exists lab_schedules_select on public.lab_schedules;
create policy lab_schedules_select on public.lab_schedules for select to authenticated
    using (public.is_staff() or teacher_id = public.current_teacher_id()
           or public.student_in_classroom(classroom_id));
drop policy if exists lab_schedules_admin on public.lab_schedules;
create policy lab_schedules_admin on public.lab_schedules for all to authenticated
    using (public.is_admin() or public.is_kajur()) with check (public.is_admin() or public.is_kajur());

-- bank soal
drop policy if exists questions_select on public.questions;
create policy questions_select on public.questions for select to authenticated
    using (public.is_staff() or public.current_role_name() = 'teacher');
drop policy if exists questions_teacher_write on public.questions;
create policy questions_teacher_write on public.questions for all to authenticated
    using (public.is_admin() or public.current_role_name() = 'teacher')
    with check (public.is_admin() or public.current_role_name() = 'teacher');

drop policy if exists question_options_select on public.question_options;
create policy question_options_select on public.question_options for select to authenticated
    using (public.is_staff() or public.current_role_name() = 'teacher');
drop policy if exists question_options_teacher_write on public.question_options;
create policy question_options_teacher_write on public.question_options for all to authenticated
    using (public.is_admin() or public.current_role_name() = 'teacher')
    with check (public.is_admin() or public.current_role_name() = 'teacher');

drop policy if exists assessment_questions_select on public.assessment_questions;
create policy assessment_questions_select on public.assessment_questions for select to authenticated
    using (public.is_staff() or public.teacher_owns_assessment(assessment_id));
drop policy if exists assessment_questions_teacher_write on public.assessment_questions;
create policy assessment_questions_teacher_write on public.assessment_questions for all to authenticated
    using (public.teacher_owns_assessment(assessment_id) or public.is_admin())
    with check (public.teacher_owns_assessment(assessment_id) or public.is_admin());

drop policy if exists quiz_attempts_select on public.quiz_attempts;
create policy quiz_attempts_select on public.quiz_attempts for select to authenticated
    using (public.is_staff() or student_id = public.current_student_id()
           or public.teacher_owns_assessment(assessment_id));
drop policy if exists quiz_attempts_student_write on public.quiz_attempts;
create policy quiz_attempts_student_write on public.quiz_attempts for all to authenticated
    using (student_id = public.current_student_id()) with check (student_id = public.current_student_id());

drop policy if exists quiz_answers_select on public.quiz_answers;
create policy quiz_answers_select on public.quiz_answers for select to authenticated
    using (exists (
        select 1 from public.quiz_attempts qa
        where qa.id = quiz_answers.quiz_attempt_id
          and (public.is_staff() or qa.student_id = public.current_student_id()
               or public.teacher_owns_assessment(qa.assessment_id))
    ));
drop policy if exists quiz_answers_student_write on public.quiz_answers;
create policy quiz_answers_student_write on public.quiz_answers for all to authenticated
    using (exists (
        select 1 from public.quiz_attempts qa
        where qa.id = quiz_answers.quiz_attempt_id and qa.student_id = public.current_student_id()
    ))
    with check (exists (
        select 1 from public.quiz_attempts qa
        where qa.id = quiz_answers.quiz_attempt_id and qa.student_id = public.current_student_id()
    ));

-- xp & gamification
drop policy if exists xp_logs_select on public.xp_logs;
create policy xp_logs_select on public.xp_logs for select to authenticated
    using (public.is_staff() or student_id = public.current_student_id()
           or public.teacher_can_view_student(student_id));

drop policy if exists levels_read on public.levels;
create policy levels_read on public.levels for select to authenticated using (true);
drop policy if exists levels_admin on public.levels;
create policy levels_admin on public.levels for all to authenticated
    using (public.is_admin()) with check (public.is_admin());

drop policy if exists badges_read on public.badges;
create policy badges_read on public.badges for select to authenticated using (true);
drop policy if exists badges_admin on public.badges;
create policy badges_admin on public.badges for all to authenticated
    using (public.is_admin()) with check (public.is_admin());

drop policy if exists user_badges_select on public.user_badges;
create policy user_badges_select on public.user_badges for select to authenticated
    using (public.is_staff() or student_id = public.current_student_id()
           or public.teacher_can_view_student(student_id));

drop policy if exists gamification_select on public.gamification_settings;
create policy gamification_select on public.gamification_settings for select to authenticated
    using (public.is_staff() or public.teacher_owns_learning_class(learning_class_id)
           or public.student_in_learning_class(learning_class_id));
drop policy if exists gamification_teacher_write on public.gamification_settings;
create policy gamification_teacher_write on public.gamification_settings for all to authenticated
    using (public.teacher_owns_learning_class(learning_class_id) or public.is_admin())
    with check (public.teacher_owns_learning_class(learning_class_id) or public.is_admin());

-- case studies & projects
drop policy if exists case_studies_select on public.case_studies;
create policy case_studies_select on public.case_studies for select to authenticated
    using (public.is_staff() or public.current_role_name() = 'teacher' or status = 'published');
drop policy if exists case_studies_write on public.case_studies;
create policy case_studies_write on public.case_studies for all to authenticated
    using (public.is_staff() or public.current_role_name() = 'teacher')
    with check (public.is_staff() or public.current_role_name() = 'teacher');

drop policy if exists projects_select on public.projects;
create policy projects_select on public.projects for select to authenticated
    using (public.is_staff() or public.teacher_owns_project(id) or public.student_in_project(id));
drop policy if exists projects_write on public.projects;
create policy projects_write on public.projects for all to authenticated
    using (public.is_admin() or public.teacher_owns_learning_class(learning_class_id))
    with check (public.is_admin() or public.teacher_owns_learning_class(learning_class_id));

drop policy if exists project_teams_select on public.project_teams;
create policy project_teams_select on public.project_teams for select to authenticated
    using (public.is_staff() or supervisor_teacher_id = public.current_teacher_id()
           or public.student_in_project(project_id)
           or public.mentor_can_view_team(id));
drop policy if exists project_teams_write on public.project_teams;
create policy project_teams_write on public.project_teams for all to authenticated
    using (public.is_admin() or public.teacher_owns_project(project_id))
    with check (public.is_admin() or public.teacher_owns_project(project_id));

drop policy if exists team_members_select on public.team_members;
create policy team_members_select on public.team_members for select to authenticated
    using (public.is_staff() or student_id = public.current_student_id()
           or exists (
               select 1 from public.project_teams pt
               where pt.id = team_members.team_id
                 and (pt.supervisor_teacher_id = public.current_teacher_id()
                      or public.mentor_can_view_team(pt.id))
           ));
drop policy if exists team_members_write on public.team_members;
create policy team_members_write on public.team_members for all to authenticated
    using (public.is_admin() or exists (
        select 1 from public.project_teams pt
        where pt.id = team_members.team_id and pt.supervisor_teacher_id = public.current_teacher_id()
    ))
    with check (public.is_admin() or exists (
        select 1 from public.project_teams pt
        where pt.id = team_members.team_id and pt.supervisor_teacher_id = public.current_teacher_id()
    ));

drop policy if exists milestones_select on public.milestones;
create policy milestones_select on public.milestones for select to authenticated
    using (public.is_staff() or public.teacher_owns_project(project_id) or public.student_in_project(project_id));
drop policy if exists milestones_write on public.milestones;
create policy milestones_write on public.milestones for all to authenticated
    using (public.is_admin() or public.teacher_owns_project(project_id))
    with check (public.is_admin() or public.teacher_owns_project(project_id));

drop policy if exists milestone_submissions_select on public.milestone_submissions;
create policy milestone_submissions_select on public.milestone_submissions for select to authenticated
    using (public.is_staff() or exists (
        select 1 from public.milestones ms
        where ms.id = milestone_submissions.milestone_id
          and (public.teacher_owns_project(ms.project_id) or public.student_in_project(ms.project_id)
               or public.mentor_can_view_team(milestone_submissions.team_id))
    ));
drop policy if exists milestone_submissions_write on public.milestone_submissions;
create policy milestone_submissions_write on public.milestone_submissions for all to authenticated
    using (exists (
        select 1 from public.milestones ms
        where ms.id = milestone_submissions.milestone_id
          and (public.teacher_owns_project(ms.project_id)
               or exists (
                   select 1 from public.team_members tm
                   where tm.team_id = milestone_submissions.team_id
                     and tm.student_id = public.current_student_id()
               ))
    ))
    with check (exists (
        select 1 from public.milestones ms
        where ms.id = milestone_submissions.milestone_id
          and (public.teacher_owns_project(ms.project_id)
               or exists (
                   select 1 from public.team_members tm
                   where tm.team_id = milestone_submissions.team_id
                     and tm.student_id = public.current_student_id()
               ))
    ));

drop policy if exists rubrics_select on public.rubrics;
create policy rubrics_select on public.rubrics for select to authenticated
    using (public.is_staff() or public.teacher_owns_project(project_id) or public.student_in_project(project_id));
drop policy if exists rubrics_write on public.rubrics;
create policy rubrics_write on public.rubrics for all to authenticated
    using (public.is_admin() or public.teacher_owns_project(project_id))
    with check (public.is_admin() or public.teacher_owns_project(project_id));

drop policy if exists rubric_scores_select on public.rubric_scores;
create policy rubric_scores_select on public.rubric_scores for select to authenticated
    using (public.is_staff() or student_id = public.current_student_id()
           or exists (
               select 1 from public.rubrics r
               where r.id = rubric_scores.rubric_id and public.teacher_owns_project(r.project_id)
           ));
drop policy if exists rubric_scores_write on public.rubric_scores;
create policy rubric_scores_write on public.rubric_scores for all to authenticated
    using (exists (
        select 1 from public.rubrics r
        where r.id = rubric_scores.rubric_id and public.teacher_owns_project(r.project_id)
    ))
    with check (exists (
        select 1 from public.rubrics r
        where r.id = rubric_scores.rubric_id and public.teacher_owns_project(r.project_id)
    ));

drop policy if exists portfolios_select on public.portfolios;
create policy portfolios_select on public.portfolios for select to authenticated
    using (public.is_staff() or student_id = public.current_student_id()
           or public.teacher_can_view_student(student_id)
           or public.mentor_can_view_student(student_id));
drop policy if exists portfolios_owner_write on public.portfolios;
create policy portfolios_owner_write on public.portfolios for all to authenticated
    using (student_id = public.current_student_id()) with check (student_id = public.current_student_id());

-- industry
drop policy if exists industry_partners_select on public.industry_partners;
create policy industry_partners_select on public.industry_partners for select to authenticated using (true);
drop policy if exists industry_partners_write on public.industry_partners;
create policy industry_partners_write on public.industry_partners for all to authenticated
    using (public.is_staff() or public.current_role_name() = 'teacher')
    with check (public.is_staff() or public.current_role_name() = 'teacher');

drop policy if exists industry_events_select on public.industry_events;
create policy industry_events_select on public.industry_events for select to authenticated
    using (public.is_staff() or public.current_role_name() = 'teacher' or status <> 'draft');
drop policy if exists industry_events_write on public.industry_events;
create policy industry_events_write on public.industry_events for all to authenticated
    using (public.is_staff() or public.current_role_name() = 'teacher')
    with check (public.is_staff() or public.current_role_name() = 'teacher');

drop policy if exists event_registrations_select on public.event_registrations;
create policy event_registrations_select on public.event_registrations for select to authenticated
    using (public.is_staff() or student_id = public.current_student_id()
           or public.current_role_name() = 'teacher');
drop policy if exists event_registrations_student_write on public.event_registrations;
create policy event_registrations_student_write on public.event_registrations for all to authenticated
    using (student_id = public.current_student_id() or public.is_staff() or public.current_role_name() = 'teacher')
    with check (student_id = public.current_student_id() or public.is_staff() or public.current_role_name() = 'teacher');

drop policy if exists industry_case_studies_select on public.industry_case_studies;
create policy industry_case_studies_select on public.industry_case_studies for select to authenticated
    using (public.is_staff() or public.current_role_name() = 'teacher');
drop policy if exists industry_case_studies_write on public.industry_case_studies;
create policy industry_case_studies_write on public.industry_case_studies for all to authenticated
    using (public.is_staff()) with check (public.is_staff());

-- mentor
drop policy if exists mentor_assignments_select on public.mentor_assignments;
create policy mentor_assignments_select on public.mentor_assignments for select to authenticated
    using (public.is_staff() or mentor_id = public.current_mentor_id()
           or student_id = public.current_student_id()
           or public.teacher_can_view_student(student_id));
drop policy if exists mentor_assignments_write on public.mentor_assignments;
create policy mentor_assignments_write on public.mentor_assignments for all to authenticated
    using (public.is_admin() or public.current_role_name() = 'teacher')
    with check (public.is_admin() or public.current_role_name() = 'teacher');

drop policy if exists mentor_sessions_select on public.mentor_sessions;
create policy mentor_sessions_select on public.mentor_sessions for select to authenticated
    using (public.is_staff() or mentor_id = public.current_mentor_id()
           or student_id = public.current_student_id());
drop policy if exists mentor_sessions_write on public.mentor_sessions;
create policy mentor_sessions_write on public.mentor_sessions for all to authenticated
    using (mentor_id = public.current_mentor_id() or student_id = public.current_student_id()
           or public.is_staff())
    with check (mentor_id = public.current_mentor_id() or student_id = public.current_student_id()
           or public.is_staff());

drop policy if exists mentor_notes_select on public.mentor_notes;
create policy mentor_notes_select on public.mentor_notes for select to authenticated
    using (public.is_staff() or mentor_id = public.current_mentor_id()
           or exists (
               select 1 from public.mentor_sessions ms
               where ms.id = mentor_notes.session_id and ms.student_id = public.current_student_id()
           ));
drop policy if exists mentor_notes_write on public.mentor_notes;
create policy mentor_notes_write on public.mentor_notes for all to authenticated
    using (mentor_id = public.current_mentor_id() or public.is_admin())
    with check (mentor_id = public.current_mentor_id() or public.is_admin());

drop policy if exists qa_threads_select on public.qa_threads;
create policy qa_threads_select on public.qa_threads for select to authenticated
    using (public.is_staff() or student_id = public.current_student_id()
           or mentor_id = public.current_mentor_id()
           or public.teacher_can_view_student(student_id));
drop policy if exists qa_threads_write on public.qa_threads;
create policy qa_threads_write on public.qa_threads for all to authenticated
    using (student_id = public.current_student_id() or mentor_id = public.current_mentor_id()
           or public.is_admin())
    with check (student_id = public.current_student_id() or mentor_id = public.current_mentor_id()
           or public.is_admin());

drop policy if exists qa_posts_select on public.qa_posts;
create policy qa_posts_select on public.qa_posts for select to authenticated
    using (exists (
        select 1 from public.qa_threads q
        where q.id = qa_posts.thread_id
          and (public.is_staff() or q.student_id = public.current_student_id()
               or q.mentor_id = public.current_mentor_id()
               or public.teacher_can_view_student(q.student_id))
    ));
drop policy if exists qa_posts_write on public.qa_posts;
create policy qa_posts_write on public.qa_posts for all to authenticated
    using (sender_id = auth.uid() and exists (
        select 1 from public.qa_threads q
        where q.id = qa_posts.thread_id
          and (q.student_id = public.current_student_id() or q.mentor_id = public.current_mentor_id()
               or public.is_staff())
    ))
    with check (sender_id = auth.uid() and exists (
        select 1 from public.qa_threads q
        where q.id = qa_posts.thread_id
          and (q.student_id = public.current_student_id() or q.mentor_id = public.current_mentor_id()
               or public.is_staff())
    ));

-- akademik
drop policy if exists grading_configurations_select on public.grading_configurations;
create policy grading_configurations_select on public.grading_configurations for select to authenticated
    using (public.is_staff() or public.current_role_name() = 'teacher');
drop policy if exists grading_configurations_admin on public.grading_configurations;
create policy grading_configurations_admin on public.grading_configurations for all to authenticated
    using (public.is_admin()) with check (public.is_admin());

drop policy if exists academic_grades_select on public.academic_grades;
create policy academic_grades_select on public.academic_grades for select to authenticated
    using (public.is_staff() or student_id = public.current_student_id()
           or exists (
               select 1 from public.teaching_assignments ta
               where ta.id = academic_grades.teaching_assignment_id
                 and ta.teacher_id = public.current_teacher_id()
           ));
drop policy if exists academic_grades_write on public.academic_grades;
create policy academic_grades_write on public.academic_grades for all to authenticated
    using (public.is_admin() or exists (
        select 1 from public.teaching_assignments ta
        where ta.id = academic_grades.teaching_assignment_id
          and ta.teacher_id = public.current_teacher_id()
    ))
    with check (public.is_admin() or exists (
        select 1 from public.teaching_assignments ta
        where ta.id = academic_grades.teaching_assignment_id
          and ta.teacher_id = public.current_teacher_id()
    ));

-- pengumuman, kalender, jadwal
drop policy if exists announcements_select on public.announcements;
create policy announcements_select on public.announcements for select to authenticated
    using (published_at is not null and (
        target_role = 'all' or target_role = public.current_role_name()
        or classroom_id is null or public.student_in_classroom(classroom_id)
        or public.teacher_in_classroom(classroom_id)
        or public.is_staff()
    ));
drop policy if exists announcements_write on public.announcements;
create policy announcements_write on public.announcements for all to authenticated
    using (public.is_admin()) with check (public.is_admin());

drop policy if exists academic_events_select on public.academic_events;
create policy academic_events_select on public.academic_events for select to authenticated using (true);
drop policy if exists academic_events_write on public.academic_events;
create policy academic_events_write on public.academic_events for all to authenticated
    using (public.is_staff() or public.current_role_name() = 'teacher')
    with check (public.is_staff() or public.current_role_name() = 'teacher');

drop policy if exists class_schedules_select on public.class_schedules;
create policy class_schedules_select on public.class_schedules for select to authenticated using (true);
drop policy if exists class_schedules_admin on public.class_schedules;
create policy class_schedules_admin on public.class_schedules for all to authenticated
    using (public.is_admin()) with check (public.is_admin());

drop policy if exists notifications_select on public.notifications;
create policy notifications_select on public.notifications for select to authenticated
    using (recipient_id = auth.uid());
drop policy if exists notifications_update_own on public.notifications;
create policy notifications_update_own on public.notifications for update to authenticated
    using (recipient_id = auth.uid()) with check (recipient_id = auth.uid());

drop policy if exists activity_logs_select on public.activity_logs;
create policy activity_logs_select on public.activity_logs for select to authenticated
    using (public.is_staff());

drop policy if exists audit_logs_select on public.audit_logs;
create policy audit_logs_select on public.audit_logs for select to authenticated
    using (public.is_admin());

-- ============================================================
-- 13. TRIGGER
-- ============================================================

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
    new.updated_at = now();
    return new;
end;
$$;

do $$
declare
    t text;
begin
    for t in
        select unnest(array[
            'profiles','students','teachers','department_managers','mentors',
            'departments','academic_years','semesters','subjects','classrooms',
            'learning_classes','modules','materials','module_progress','assessments',
            'submissions','case_studies','projects','milestones','industry_partners',
            'industry_events','mentor_sessions','qa_threads','gamification_settings',
            'grading_configurations','academic_grades'
        ])
    loop
        execute format('drop trigger if exists trg_%1$s_updated_at on public.%1$I', t);
        execute format('create trigger trg_%1$s_updated_at before update on public.%1$I
                        for each row execute function public.set_updated_at()', t);
    end loop;
end;
$$;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
    v_role text;
begin
    v_role := case
        when new.raw_user_meta_data->>'role' in ('teacher', 'guru') then 'teacher'
        when new.raw_user_meta_data->>'role' in ('student', 'siswa') then 'student'
        when new.raw_user_meta_data->>'role' = 'external_mentor' then 'external_mentor'
        else 'student'
    end;

    insert into public.profiles (id, full_name, email, role, account_status)
    values (
        new.id,
        coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'nama', split_part(new.email, '@', 1)),
        new.email,
        v_role,
        'pending'
    )
    on conflict (id) do update set
        full_name = excluded.full_name,
        email = excluded.email;
    return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
    after insert on auth.users
    for each row execute function public.handle_new_user();

create or replace function public.log_audit()
returns trigger language plpgsql security definer set search_path = public as $$
begin
    insert into public.audit_logs (user_id, table_name, record_id, action, old_data, new_data)
    values (
        auth.uid(),
        tg_table_name,
        coalesce((to_jsonb(new)->>'id')::uuid, (to_jsonb(old)->>'id')::uuid),
        lower(tg_op),
        case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) else null end,
        case when tg_op in ('UPDATE', 'INSERT') then to_jsonb(new) else null end
    );
    return coalesce(new, old);
end;
$$;

drop trigger if exists trg_academic_grades_audit on public.academic_grades;
create trigger trg_academic_grades_audit
    after insert or update or delete on public.academic_grades
    for each row execute function public.log_audit();

-- ============================================================
-- 14. SEED DATA
-- ============================================================

insert into public.departments (code, name, description)
values ('RPL', 'Rekayasa Perangkat Lunak', 'Program Keahlian Rekayasa Perangkat Lunak')
on conflict (code) do nothing;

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

-- ============================================================
-- SELESAI
-- ============================================================
