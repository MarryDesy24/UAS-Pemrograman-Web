-- ============================================================
-- FUSION LMS — M3: Master Akademik
-- Menambah academic_years, semesters, subject_prerequisites,
-- serta kolom master pada subjects (jurusan, tingkat, CP, status).
--
-- Idempoten. Jalankan setelah M2 dan sebelum M4.
-- ============================================================

BEGIN;

-- 1. Tahun ajaran
CREATE TABLE IF NOT EXISTS public.academic_years (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    year_name VARCHAR(20) NOT NULL UNIQUE,
    start_date DATE,
    end_date DATE,
    is_active BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Semester
CREATE TABLE IF NOT EXISTS public.semesters (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    academic_year_id UUID NOT NULL REFERENCES public.academic_years(id) ON DELETE CASCADE,
    semester_name VARCHAR(20) NOT NULL CHECK (semester_name IN ('ganjil', 'genap')),
    start_date DATE,
    end_date DATE,
    is_active BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (academic_year_id, semester_name)
);

-- 3. Kolom master mata pelajaran
ALTER TABLE public.subjects ADD COLUMN IF NOT EXISTS department_id UUID
  REFERENCES public.departments(id) ON DELETE SET NULL;
ALTER TABLE public.subjects ADD COLUMN IF NOT EXISTS grade_level SMALLINT
  CHECK (grade_level IN (10, 11, 12));
ALTER TABLE public.subjects ADD COLUMN IF NOT EXISTS learning_outcomes TEXT;
ALTER TABLE public.subjects ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE public.subjects ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

UPDATE public.subjects
SET department_id = (SELECT id FROM public.departments WHERE code = 'RPL')
WHERE department_id IS NULL;

-- 4. Prasyarat mata pelajaran
CREATE TABLE IF NOT EXISTS public.subject_prerequisites (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
    prerequisite_subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
    requirement_note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (subject_id, prerequisite_subject_id),
    CHECK (subject_id <> prerequisite_subject_id)
);

-- 5. Seed tujuh mata pelajaran awal RPL
INSERT INTO public.subjects (kode, nama, deskripsi, department_id, grade_level, is_active)
SELECT v.kode, v.nama, v.deskripsi, d.id, v.grade_level, TRUE
FROM (VALUES
    ('RPL-X-01',   'Dasar-dasar PPLG',                          'Dasar-dasar Pengembangan Perangkat Lunak dan Gim', 10),
    ('RPL-X-02',   'Pemrograman Dasar (C++)',                   'Dasar pemrograman menggunakan C++',                10),
    ('RPL-XI-01',  'Pemrograman Berorientasi Objek (Python)',   'PBO menggunakan Python',                           11),
    ('RPL-XI-02',  'Basis Data',                                'Perancangan dan pengelolaan basis data',           11),
    ('RPL-XI-03',  'Pemrograman Web',                           'Pengembangan aplikasi web',                        11),
    ('RPL-XII-01', 'Produk Kreatif dan Kewirausahaan (PKK)',    'Produk kreatif dan kewirausahaan',                 12),
    ('RPL-XII-02', 'PKL dan Projek Akhir',                      'Praktik kerja lapangan dan projek akhir',          12)
) AS v(kode, nama, deskripsi, grade_level)
JOIN public.departments d ON d.code = 'RPL'
ON CONFLICT (kode) DO NOTHING;

-- 6. Index
CREATE INDEX IF NOT EXISTS idx_subjects_department ON public.subjects(department_id);
CREATE INDEX IF NOT EXISTS idx_subjects_grade_level ON public.subjects(grade_level);
CREATE INDEX IF NOT EXISTS idx_subjects_is_active ON public.subjects(is_active);
CREATE INDEX IF NOT EXISTS idx_semesters_academic_year ON public.semesters(academic_year_id);
CREATE INDEX IF NOT EXISTS idx_subject_prerequisites_subject ON public.subject_prerequisites(subject_id);
CREATE INDEX IF NOT EXISTS idx_subject_prerequisites_prereq ON public.subject_prerequisites(prerequisite_subject_id);

-- 7. Updated_at trigger
DROP TRIGGER IF EXISTS update_academic_years_updated_at ON public.academic_years;
CREATE TRIGGER update_academic_years_updated_at BEFORE UPDATE ON public.academic_years
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_semesters_updated_at ON public.semesters;
CREATE TRIGGER update_semesters_updated_at BEFORE UPDATE ON public.semesters
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_subjects_updated_at ON public.subjects;
CREATE TRIGGER update_subjects_updated_at BEFORE UPDATE ON public.subjects
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 8. RLS
ALTER TABLE public.academic_years ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.semesters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subject_prerequisites ENABLE ROW LEVEL SECURITY;

-- academic_years
DROP POLICY IF EXISTS "Authenticated can view academic years" ON public.academic_years;
CREATE POLICY "Authenticated can view academic years" ON public.academic_years
  FOR SELECT USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Admin can manage academic years" ON public.academic_years;
CREATE POLICY "Admin can manage academic years" ON public.academic_years
  FOR ALL USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

-- semesters
DROP POLICY IF EXISTS "Authenticated can view semesters" ON public.semesters;
CREATE POLICY "Authenticated can view semesters" ON public.semesters
  FOR SELECT USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Admin can manage semesters" ON public.semesters;
CREATE POLICY "Admin can manage semesters" ON public.semesters
  FOR ALL USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

-- subject_prerequisites
DROP POLICY IF EXISTS "Authenticated can view subject prerequisites" ON public.subject_prerequisites;
CREATE POLICY "Authenticated can view subject prerequisites" ON public.subject_prerequisites
  FOR SELECT USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Admin can manage subject prerequisites" ON public.subject_prerequisites;
CREATE POLICY "Admin can manage subject prerequisites" ON public.subject_prerequisites
  FOR ALL USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "Guru can manage prerequisites of own subjects" ON public.subject_prerequisites;
CREATE POLICY "Guru can manage prerequisites of own subjects" ON public.subject_prerequisites
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.subjects s WHERE s.id = subject_id AND s.owner_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.subjects s WHERE s.id = subject_id AND s.owner_id = auth.uid())
  );

-- subjects: Kajur boleh melihat seluruh mata pelajaran RPL
DROP POLICY IF EXISTS "Kajur can view all subjects" ON public.subjects;
CREATE POLICY "Kajur can view all subjects" ON public.subjects
  FOR SELECT USING (public.current_user_role() = 'kajur');

COMMIT;
