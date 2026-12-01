-- ============================================================
-- FUSION LMS — SEED DATA (PRD 4.1, 4.2, 4.4, 6.2.4)
--
-- Jalankan SETELAH migration-05-prd-compat.sql dan
-- migration-06-actor-roles.sql.
-- Aman dijalankan berulang (ON CONFLICT DO NOTHING).
-- ============================================================

begin;

-- 1. Tahun ajaran aktif
insert into public.academic_years (year_name, start_date, end_date, is_active)
values ('2026/2027', date '2026-07-01', date '2027-06-30', true)
on conflict (year_name) do update set is_active = true;

-- 2. Semester
insert into public.semesters (academic_year_id, semester_name, start_date, end_date, is_active)
select ay.id, 'ganjil', date '2026-07-01', date '2026-12-31', true
from public.academic_years ay
where ay.year_name = '2026/2027'
on conflict (academic_year_id, semester_name) do update set is_active = true;

insert into public.semesters (academic_year_id, semester_name, start_date, end_date, is_active)
select ay.id, 'genap', date '2027-01-01', date '2027-06-30', false
from public.academic_years ay
where ay.year_name = '2026/2027'
on conflict (academic_year_id, semester_name) do nothing;

-- 3. Tujuh mata pelajaran awal RPL (PRD 4.2)
insert into public.subjects (kode, nama, deskripsi, department_id, grade_level, is_active)
select v.kode, v.nama, v.deskripsi, d.id, v.grade_level, true
from (values
    ('RPL-X-01',   'Dasar-dasar PPLG',                        'Dasar-dasar Pengembangan Perangkat Lunak dan Gim', 10),
    ('RPL-X-02',   'Pemrograman Dasar (C++)',                 'Dasar pemrograman menggunakan C++',                10),
    ('RPL-XI-01',  'Pemrograman Berorientasi Objek (Python)', 'Pemrograman berorientasi objek menggunakan Python', 11),
    ('RPL-XI-02',  'Basis Data',                              'Perancangan dan pengelolaan basis data',           11),
    ('RPL-XI-03',  'Pemrograman Web',                         'Pengembangan aplikasi web',                        11),
    ('RPL-XII-01', 'Produk Kreatif dan Kewirausahaan (PKK)',  'Produk kreatif dan kewirausahaan',                 12),
    ('RPL-XII-02', 'PKL dan Projek Akhir',                    'Praktik kerja lapangan dan projek akhir',          12)
) as v(kode, nama, deskripsi, grade_level)
join public.departments d on d.code = 'RPL'
on conflict (kode) do nothing;

-- 4. Prasyarat mata pelajaran (PRD 4.4)
insert into public.subject_prerequisites (subject_id, prerequisite_subject_id, requirement_note)
select
    (select id from public.subjects where kode = 'RPL-XI-01'),
    (select id from public.subjects where kode = 'RPL-X-02'),
    'Menguasai dasar pemrograman sebelum PBO'
where exists (select 1 from public.subjects where kode = 'RPL-XI-01')
  and exists (select 1 from public.subjects where kode = 'RPL-X-02')
on conflict (subject_id, prerequisite_subject_id) do nothing;

insert into public.subject_prerequisites (subject_id, prerequisite_subject_id, requirement_note)
select
    (select id from public.subjects where kode = 'RPL-XII-02'),
    s.id,
    'Seluruh mata pelajaran kejuruan harus dikuasai'
from public.subjects s
where s.kode in ('RPL-XI-01', 'RPL-XI-02', 'RPL-XI-03')
  and exists (select 1 from public.subjects where kode = 'RPL-XII-02')
on conflict (subject_id, prerequisite_subject_id) do nothing;

commit;

-- ============================================================
-- CEK CEPAT
-- ============================================================
-- select kode, nama, grade_level from public.subjects order by kode;
-- select year_name, is_active from public.academic_years;
-- select semester_name, is_active from public.semesters;
-- select count(*) from public.levels;
-- select count(*) from public.badges;
