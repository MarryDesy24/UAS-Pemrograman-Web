-- ============================================================
-- FUSION LMS — M4: Model Kelas Akademik & Kelas Pembelajaran
-- Memisahkan kelas akademik, penugasan guru, dan kelas digital:
--   classrooms -> teaching_assignments -> learning_classes
--   classroom_members (akademik) -> learning_class_members (digital)
--
-- Aditif + backfill. Tidak menghapus tabel/kolom lama.
-- Jalankan setelah M3. Backup database sebelum menjalankan.
-- ============================================================

BEGIN;

-- 1. Kolom baru pada classrooms
ALTER TABLE public.classrooms ADD COLUMN IF NOT EXISTS department_id UUID
  REFERENCES public.departments(id) ON DELETE SET NULL;
ALTER TABLE public.classrooms ADD COLUMN IF NOT EXISTS academic_year_id UUID
  REFERENCES public.academic_years(id) ON DELETE SET NULL;
ALTER TABLE public.classrooms ADD COLUMN IF NOT EXISTS grade_level SMALLINT
  CHECK (grade_level IN (10, 11, 12));
ALTER TABLE public.classrooms ADD COLUMN IF NOT EXISTS homeroom_teacher_id UUID
  REFERENCES public.teachers(id) ON DELETE SET NULL;
ALTER TABLE public.classrooms ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'active';
ALTER TABLE public.classrooms ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

UPDATE public.classrooms SET status = 'active' WHERE status IS NULL;

ALTER TABLE public.classrooms DROP CONSTRAINT IF EXISTS classrooms_status_check;
ALTER TABLE public.classrooms
  ADD CONSTRAINT classrooms_status_check CHECK (status IN ('active', 'inactive', 'archived'));

-- 2. Status keanggotaan kelas akademik
ALTER TABLE public.classroom_members ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'active';
UPDATE public.classroom_members SET status = 'active' WHERE status IS NULL;
ALTER TABLE public.classroom_members DROP CONSTRAINT IF EXISTS classroom_members_status_check;
ALTER TABLE public.classroom_members
  ADD CONSTRAINT classroom_members_status_check CHECK (status IN ('active', 'inactive', 'left'));

-- 3. Backfill tahun ajaran dari classrooms.tahun_ajaran
INSERT INTO public.academic_years (year_name, is_active)
SELECT DISTINCT TRIM(c.tahun_ajaran), FALSE
FROM public.classrooms c
WHERE c.tahun_ajaran IS NOT NULL AND TRIM(c.tahun_ajaran) <> ''
ON CONFLICT (year_name) DO NOTHING;

-- 4. Backfill semester dari classrooms.semester
INSERT INTO public.semesters (academic_year_id, semester_name)
SELECT ay.id, LOWER(TRIM(c.semester))
FROM public.classrooms c
JOIN public.academic_years ay ON ay.year_name = TRIM(c.tahun_ajaran)
WHERE LOWER(TRIM(c.semester)) IN ('ganjil', 'genap')
GROUP BY ay.id, LOWER(TRIM(c.semester))
ON CONFLICT (academic_year_id, semester_name) DO NOTHING;

-- 5. Lengkapi kolom classrooms
UPDATE public.classrooms c
SET academic_year_id = ay.id
FROM public.academic_years ay
WHERE c.academic_year_id IS NULL AND ay.year_name = TRIM(c.tahun_ajaran);

UPDATE public.classrooms
SET department_id = (SELECT id FROM public.departments WHERE code = 'RPL')
WHERE department_id IS NULL;

UPDATE public.classrooms
SET grade_level = CASE
  WHEN nama ~* '\mXII\M' THEN 12
  WHEN nama ~* '\mXI\M' THEN 11
  WHEN nama ~* '\mX\M' THEN 10
  ELSE NULL
END
WHERE grade_level IS NULL;

-- 6. Pastikan setiap guru pada classrooms memiliki baris teachers
INSERT INTO public.teachers (profile_id)
SELECT DISTINCT c.guru_id
FROM public.classrooms c
JOIN public.users u ON u.id = c.guru_id
ON CONFLICT (profile_id) DO NOTHING;

-- 7. Penugasan guru
CREATE TABLE IF NOT EXISTS public.teaching_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    teacher_id UUID NOT NULL REFERENCES public.teachers(id) ON DELETE CASCADE,
    subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
    classroom_id UUID NOT NULL REFERENCES public.classrooms(id) ON DELETE CASCADE,
    semester_id UUID REFERENCES public.semesters(id) ON DELETE SET NULL,
    assignment_status TEXT NOT NULL DEFAULT 'active'
      CHECK (assignment_status IN ('active', 'inactive', 'completed')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_teaching_assignments_with_semester
  ON public.teaching_assignments(teacher_id, subject_id, classroom_id, semester_id)
  WHERE semester_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_teaching_assignments_without_semester
  ON public.teaching_assignments(teacher_id, subject_id, classroom_id)
  WHERE semester_id IS NULL;

-- 8. Kelas pembelajaran digital
CREATE TABLE IF NOT EXISTS public.learning_classes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    teaching_assignment_id UUID NOT NULL REFERENCES public.teaching_assignments(id) ON DELETE CASCADE,
    classroom_id UUID NOT NULL REFERENCES public.classrooms(id) ON DELETE CASCADE,
    teacher_id UUID NOT NULL REFERENCES public.teachers(id) ON DELETE CASCADE,
    subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
    class_name VARCHAR(255) NOT NULL,
    class_code VARCHAR(50) UNIQUE,
    description TEXT,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'archived')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 9. Keanggotaan kelas pembelajaran
CREATE TABLE IF NOT EXISTS public.learning_class_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    learning_class_id UUID NOT NULL REFERENCES public.learning_classes(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
    joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'left')),
    UNIQUE (learning_class_id, student_id)
);

-- 10. Trigger konsistensi referensi learning_classes
CREATE OR REPLACE FUNCTION public.set_learning_class_refs()
RETURNS TRIGGER AS $$
DECLARE
  ta RECORD;
BEGIN
  SELECT teacher_id, subject_id, classroom_id INTO ta
  FROM public.teaching_assignments
  WHERE id = NEW.teaching_assignment_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Teaching assignment tidak ditemukan';
  END IF;

  NEW.teacher_id := ta.teacher_id;
  NEW.subject_id := ta.subject_id;
  NEW.classroom_id := ta.classroom_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_set_learning_class_refs ON public.learning_classes;
CREATE TRIGGER trg_set_learning_class_refs
  BEFORE INSERT OR UPDATE OF teaching_assignment_id ON public.learning_classes
  FOR EACH ROW EXECUTE FUNCTION public.set_learning_class_refs();

-- 11. Backfill penugasan guru dari classrooms
INSERT INTO public.teaching_assignments (teacher_id, subject_id, classroom_id, semester_id)
SELECT t.id, c.subject_id, c.id, s.id
FROM public.classrooms c
JOIN public.teachers t ON t.profile_id = c.guru_id
LEFT JOIN public.semesters s
  ON s.academic_year_id = c.academic_year_id
 AND s.semester_name = LOWER(TRIM(c.semester))
ON CONFLICT DO NOTHING;

-- 12. Backfill kelas pembelajaran default (satu per kelas akademik)
INSERT INTO public.learning_classes (
  teaching_assignment_id, classroom_id, teacher_id, subject_id,
  class_name, class_code, status
)
SELECT ta.id, c.id, ta.teacher_id, c.subject_id, c.nama, c.kode, 'active'
FROM public.classrooms c
JOIN public.teaching_assignments ta
  ON ta.classroom_id = c.id AND ta.subject_id = c.subject_id
JOIN public.teachers t
  ON t.id = ta.teacher_id AND t.profile_id = c.guru_id
ON CONFLICT (class_code) DO NOTHING;

-- 13. Backfill anggota kelas pembelajaran dari classroom_members
INSERT INTO public.students (profile_id)
SELECT DISTINCT cm.student_id
FROM public.classroom_members cm
JOIN public.users u ON u.id = cm.student_id
WHERE u.role = 'siswa'
ON CONFLICT (profile_id) DO NOTHING;

INSERT INTO public.learning_class_members (learning_class_id, student_id)
SELECT lc.id, st.id
FROM public.classroom_members cm
JOIN public.students st ON st.profile_id = cm.student_id
JOIN public.learning_classes lc ON lc.classroom_id = cm.classroom_id
ON CONFLICT (learning_class_id, student_id) DO NOTHING;

-- 14. Index
CREATE INDEX IF NOT EXISTS idx_classrooms_department ON public.classrooms(department_id);
CREATE INDEX IF NOT EXISTS idx_classrooms_academic_year ON public.classrooms(academic_year_id);
CREATE INDEX IF NOT EXISTS idx_classrooms_grade_level ON public.classrooms(grade_level);
CREATE INDEX IF NOT EXISTS idx_classrooms_homeroom ON public.classrooms(homeroom_teacher_id);
CREATE INDEX IF NOT EXISTS idx_teaching_assignments_teacher ON public.teaching_assignments(teacher_id);
CREATE INDEX IF NOT EXISTS idx_teaching_assignments_subject ON public.teaching_assignments(subject_id);
CREATE INDEX IF NOT EXISTS idx_teaching_assignments_classroom ON public.teaching_assignments(classroom_id);
CREATE INDEX IF NOT EXISTS idx_teaching_assignments_semester ON public.teaching_assignments(semester_id);
CREATE INDEX IF NOT EXISTS idx_learning_classes_assignment ON public.learning_classes(teaching_assignment_id);
CREATE INDEX IF NOT EXISTS idx_learning_classes_classroom ON public.learning_classes(classroom_id);
CREATE INDEX IF NOT EXISTS idx_learning_classes_teacher ON public.learning_classes(teacher_id);
CREATE INDEX IF NOT EXISTS idx_learning_class_members_class ON public.learning_class_members(learning_class_id);
CREATE INDEX IF NOT EXISTS idx_learning_class_members_student ON public.learning_class_members(student_id);

-- 15. Trigger updated_at
DROP TRIGGER IF EXISTS update_classrooms_updated_at ON public.classrooms;
CREATE TRIGGER update_classrooms_updated_at BEFORE UPDATE ON public.classrooms
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_teaching_assignments_updated_at ON public.teaching_assignments;
CREATE TRIGGER update_teaching_assignments_updated_at BEFORE UPDATE ON public.teaching_assignments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_learning_classes_updated_at ON public.learning_classes;
CREATE TRIGGER update_learning_classes_updated_at BEFORE UPDATE ON public.learning_classes
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 16. Helper akses tanpa rekursi RLS
CREATE OR REPLACE FUNCTION public.current_teacher_id()
RETURNS UUID AS $$
  SELECT id FROM public.teachers WHERE profile_id = auth.uid();
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.current_student_id()
RETURNS UUID AS $$
  SELECT id FROM public.students WHERE profile_id = auth.uid();
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.is_learning_class_teacher(p_learning_class_id UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.learning_classes
    WHERE id = p_learning_class_id AND teacher_id = public.current_teacher_id()
  );
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.is_learning_class_member(p_learning_class_id UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.learning_class_members
    WHERE learning_class_id = p_learning_class_id
      AND student_id = public.current_student_id()
  );
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

-- 17. RLS
ALTER TABLE public.teaching_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_class_members ENABLE ROW LEVEL SECURITY;

-- classrooms: Kajur melihat seluruh kelas RPL
DROP POLICY IF EXISTS "Kajur can view all classrooms" ON public.classrooms;
CREATE POLICY "Kajur can view all classrooms" ON public.classrooms
  FOR SELECT USING (public.current_user_role() = 'kajur');

-- classroom_members: Kajur melihat seluruh keanggotaan
DROP POLICY IF EXISTS "Kajur can view classroom members" ON public.classroom_members;
CREATE POLICY "Kajur can view classroom members" ON public.classroom_members
  FOR SELECT USING (public.current_user_role() = 'kajur');

-- teaching_assignments
DROP POLICY IF EXISTS "Admin can manage teaching assignments" ON public.teaching_assignments;
CREATE POLICY "Admin can manage teaching assignments" ON public.teaching_assignments
  FOR ALL USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "Kajur can view teaching assignments" ON public.teaching_assignments;
CREATE POLICY "Kajur can view teaching assignments" ON public.teaching_assignments
  FOR SELECT USING (public.current_user_role() = 'kajur');

DROP POLICY IF EXISTS "Teacher can view own teaching assignments" ON public.teaching_assignments;
CREATE POLICY "Teacher can view own teaching assignments" ON public.teaching_assignments
  FOR SELECT USING (teacher_id = public.current_teacher_id());

DROP POLICY IF EXISTS "Student can view teaching assignments of joined classrooms" ON public.teaching_assignments;
CREATE POLICY "Student can view teaching assignments of joined classrooms" ON public.teaching_assignments
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.classroom_members cm
      WHERE cm.classroom_id = teaching_assignments.classroom_id
        AND cm.student_id = auth.uid()
    )
  );

-- learning_classes
DROP POLICY IF EXISTS "Admin can manage learning classes" ON public.learning_classes;
CREATE POLICY "Admin can manage learning classes" ON public.learning_classes
  FOR ALL USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "Kajur can view learning classes" ON public.learning_classes;
CREATE POLICY "Kajur can view learning classes" ON public.learning_classes
  FOR SELECT USING (public.current_user_role() = 'kajur');

DROP POLICY IF EXISTS "Teacher can manage own learning classes" ON public.learning_classes;
CREATE POLICY "Teacher can manage own learning classes" ON public.learning_classes
  FOR ALL USING (teacher_id = public.current_teacher_id())
  WITH CHECK (teacher_id = public.current_teacher_id());

DROP POLICY IF EXISTS "Student can view joined learning classes" ON public.learning_classes;
CREATE POLICY "Student can view joined learning classes" ON public.learning_classes
  FOR SELECT USING (public.is_learning_class_member(id));

-- learning_class_members
DROP POLICY IF EXISTS "Admin can manage learning class members" ON public.learning_class_members;
CREATE POLICY "Admin can manage learning class members" ON public.learning_class_members
  FOR ALL USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "Kajur can view learning class members" ON public.learning_class_members;
CREATE POLICY "Kajur can view learning class members" ON public.learning_class_members
  FOR SELECT USING (public.current_user_role() = 'kajur');

DROP POLICY IF EXISTS "Teacher can manage members of own learning classes" ON public.learning_class_members;
CREATE POLICY "Teacher can manage members of own learning classes" ON public.learning_class_members
  FOR ALL USING (public.is_learning_class_teacher(learning_class_id))
  WITH CHECK (public.is_learning_class_teacher(learning_class_id));

DROP POLICY IF EXISTS "Student can view own learning class memberships" ON public.learning_class_members;
CREATE POLICY "Student can view own learning class memberships" ON public.learning_class_members
  FOR SELECT USING (student_id = public.current_student_id());

COMMIT;
