-- ============================================================
-- FUSION LMS — M2: Identitas Siswa, Guru, Kajur, dan Jurusan
-- Menambah tabel departments, students, teachers,
-- department_managers, serta backfill dari users/classrooms.
--
-- Idempoten. Jalankan setelah M1 dan sebelum M3.
-- Backup database sebelum menjalankan.
-- ============================================================

BEGIN;

-- 1. Jurusan
CREATE TABLE IF NOT EXISTS public.departments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(20) NOT NULL UNIQUE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.departments (code, name, description)
VALUES ('RPL', 'Rekayasa Perangkat Lunak', 'Program Keahlian Rekayasa Perangkat Lunak')
ON CONFLICT (code) DO NOTHING;

-- 2. Siswa
CREATE TABLE IF NOT EXISTS public.students (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id UUID NOT NULL UNIQUE REFERENCES public.users(id) ON DELETE CASCADE,
    nisn VARCHAR(20) UNIQUE,
    nis VARCHAR(20) UNIQUE,
    entry_year INTEGER,
    student_status TEXT NOT NULL DEFAULT 'active'
      CHECK (student_status IN ('active', 'inactive', 'graduated', 'transferred')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Guru
CREATE TABLE IF NOT EXISTS public.teachers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id UUID NOT NULL UNIQUE REFERENCES public.users(id) ON DELETE CASCADE,
    nip VARCHAR(30) UNIQUE,
    expertise TEXT,
    teacher_status TEXT NOT NULL DEFAULT 'active'
      CHECK (teacher_status IN ('active', 'inactive')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Kajur
CREATE TABLE IF NOT EXISTS public.department_managers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id UUID NOT NULL UNIQUE REFERENCES public.users(id) ON DELETE CASCADE,
    employee_number VARCHAR(30) UNIQUE,
    department_id UUID REFERENCES public.departments(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Backfill identitas dari data yang sudah ada
INSERT INTO public.students (profile_id)
SELECT u.id FROM public.users u WHERE u.role = 'siswa'
ON CONFLICT (profile_id) DO NOTHING;

INSERT INTO public.teachers (profile_id)
SELECT u.id FROM public.users u WHERE u.role = 'guru'
ON CONFLICT (profile_id) DO NOTHING;

-- 6. Sinkronisasi auth.users -> users + identitas
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  v_role TEXT;
  v_status TEXT;
BEGIN
  v_role := CASE
    WHEN NEW.raw_user_meta_data->>'role' IN ('guru', 'siswa')
      THEN NEW.raw_user_meta_data->>'role'
    WHEN NEW.raw_user_meta_data->>'role' = 'external_mentor'
      THEN 'external_mentor'
    ELSE 'siswa'
  END;

  v_status := CASE
    WHEN v_role = 'external_mentor' THEN 'pending'
    ELSE 'active'
  END;

  INSERT INTO public.users (id, nama, email, role, account_status)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'nama', split_part(NEW.email, '@', 1)),
    NEW.email,
    v_role,
    v_status
  )
  ON CONFLICT (id) DO UPDATE SET
    nama = EXCLUDED.nama,
    email = EXCLUDED.email;

  IF v_role = 'guru' THEN
    INSERT INTO public.teachers (profile_id) VALUES (NEW.id)
    ON CONFLICT (profile_id) DO NOTHING;
  ELSIF v_role = 'siswa' THEN
    INSERT INTO public.students (profile_id) VALUES (NEW.id)
    ON CONFLICT (profile_id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 7. Index
CREATE INDEX IF NOT EXISTS idx_students_entry_year ON public.students(entry_year);
CREATE INDEX IF NOT EXISTS idx_students_status ON public.students(student_status);
CREATE INDEX IF NOT EXISTS idx_teachers_status ON public.teachers(teacher_status);
CREATE INDEX IF NOT EXISTS idx_department_managers_department ON public.department_managers(department_id);

-- 8. Updated_at trigger
DROP TRIGGER IF EXISTS update_departments_updated_at ON public.departments;
CREATE TRIGGER update_departments_updated_at BEFORE UPDATE ON public.departments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_students_updated_at ON public.students;
CREATE TRIGGER update_students_updated_at BEFORE UPDATE ON public.students
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_teachers_updated_at ON public.teachers;
CREATE TRIGGER update_teachers_updated_at BEFORE UPDATE ON public.teachers
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_department_managers_updated_at ON public.department_managers;
CREATE TRIGGER update_department_managers_updated_at BEFORE UPDATE ON public.department_managers
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 9. RLS
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teachers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.department_managers ENABLE ROW LEVEL SECURITY;

-- departments
DROP POLICY IF EXISTS "Authenticated can view departments" ON public.departments;
CREATE POLICY "Authenticated can view departments" ON public.departments
  FOR SELECT USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Admin can manage departments" ON public.departments;
CREATE POLICY "Admin can manage departments" ON public.departments
  FOR ALL USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

-- students
DROP POLICY IF EXISTS "Admin can manage students" ON public.students;
CREATE POLICY "Admin can manage students" ON public.students
  FOR ALL USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "Kajur can view students" ON public.students;
CREATE POLICY "Kajur can view students" ON public.students
  FOR SELECT USING (public.current_user_role() = 'kajur');

DROP POLICY IF EXISTS "Student can view own record" ON public.students;
CREATE POLICY "Student can view own record" ON public.students
  FOR SELECT USING (profile_id = auth.uid());

DROP POLICY IF EXISTS "Teacher can view students in own classrooms" ON public.students;
CREATE POLICY "Teacher can view students in own classrooms" ON public.students
  FOR SELECT USING (
    EXISTS (
      SELECT 1
      FROM public.classroom_members cm
      JOIN public.classrooms c ON c.id = cm.classroom_id
      WHERE cm.student_id = students.profile_id AND c.guru_id = auth.uid()
    )
  );

-- teachers
DROP POLICY IF EXISTS "Admin can manage teachers" ON public.teachers;
CREATE POLICY "Admin can manage teachers" ON public.teachers
  FOR ALL USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "Kajur can view teachers" ON public.teachers;
CREATE POLICY "Kajur can view teachers" ON public.teachers
  FOR SELECT USING (public.current_user_role() = 'kajur');

DROP POLICY IF EXISTS "Teacher can view own record" ON public.teachers;
CREATE POLICY "Teacher can view own record" ON public.teachers
  FOR SELECT USING (profile_id = auth.uid());

DROP POLICY IF EXISTS "Student can view teachers of joined classrooms" ON public.teachers;
CREATE POLICY "Student can view teachers of joined classrooms" ON public.teachers
  FOR SELECT USING (
    EXISTS (
      SELECT 1
      FROM public.classrooms c
      JOIN public.classroom_members cm ON cm.classroom_id = c.id
      WHERE c.guru_id = teachers.profile_id AND cm.student_id = auth.uid()
    )
  );

-- department_managers
DROP POLICY IF EXISTS "Admin can manage department managers" ON public.department_managers;
CREATE POLICY "Admin can manage department managers" ON public.department_managers
  FOR ALL USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "Kajur can view department managers" ON public.department_managers;
CREATE POLICY "Kajur can view department managers" ON public.department_managers
  FOR SELECT USING (public.current_user_role() = 'kajur');

DROP POLICY IF EXISTS "Manager can view own record" ON public.department_managers;
CREATE POLICY "Manager can view own record" ON public.department_managers
  FOR SELECT USING (profile_id = auth.uid());

COMMIT;
