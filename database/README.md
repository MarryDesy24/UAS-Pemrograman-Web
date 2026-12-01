# FUSION LMS — Database

Folder ini memiliki **dua jalur skema** yang tidak boleh dicampur dalam satu database:

| Jalur | Untuk | File utama | Nama tabel |
|---|---|---|---|
| **Legacy runtime** | Database yang dipakai aplikasi saat ini | `schema.sql` + `migration-01` … `migration-05` | `users`, `classroom_members`, `modules` (lama) |
| **Canonical PRD v3.1** | Instalasi baru / environment bersih | `schema-v3.sql` | `profiles`, `class_members`, `academic_events`, dll. |

> Aplikasi Next.js saat ini masih memakai **jalur legacy**.
> `schema-v3.sql` adalah target akhir (cutover) dan belum dipakai runtime.

---

## A. Instalasi baru dengan skema PRD v3.1 (disarankan untuk project baru)

1. Buat project Supabase.
2. Buka SQL Editor, jalankan **hanya** `schema-v3.sql`.
3. Konfigurasi environment:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
# server-only
SUPABASE_SERVICE_ROLE_KEY=
ADMIN_REGISTER_SECRET=
```

`schema-v3.sql` sudah memuat:
- 54 tabel PRD 3.1 + constraint, unique, check, FK, index;
- helper functions RLS (`current_role_name`, `is_admin`, `teacher_owns_learning_class`, dll.);
- RLS policy per tabel;
- 9 view analytics (`v_*`, `security_invoker`);
- trigger `updated_at`, sinkronisasi `auth.users` → `profiles`, audit `academic_grades`;
- seed `departments` RPL, `levels`, dan `badges`.

> Catatan: role pada skema v3 memakai nilai PRD: `admin`, `kajur`, `teacher`, `student`, `external_mentor`.

---

## B. Database legacy yang sudah berjalan (aplikasi saat ini)

Jalankan sesuai urutan. Semua file migrasi bersifat idempoten sebisanya,
tetapi **backup database sebelum eksekusi**.

1. `schema-minimal.sql` / `schema.sql` — struktur awal (hanya jika belum ada tabel)
2. `trigger.sql`
3. `migration-calendar.sql`
4. `fix-assessment-questions.sql`
5. `fix-student-answers.sql`
6. `fix-assessment-module-id.sql`
7. `fix-users-join.sql`
8. `migration-materials-classroom.sql`
9. `migration-materials-progress.sql`
10. `migration-rubric.sql`
11. `migration-server-rules.sql`
12. `migration-v2.sql`
13. `restore-rls.sql`
14. `migration-rls-hardening.sql`
15. `migration-01-roles-profiles.sql`
16. `migration-02-identity.sql`
17. `migration-03-academic-master.sql`
18. `migration-04-class-model.sql`
19. `migration-05-prd-compat.sql` — **baru**: kolom & tabel PRD v3.1 yang belum ada, compatibility view, seed levels/badges
20. `migration-06-actor-roles.sql` — peran `kajur`/`admin` dikenal trigger `auth.users`
21. `seed-data.sql` — **baru**: tahun ajaran 2026/2027, semester, 7 mapel RPL, relasi prasyarat
22. `migration-07-gamification.sql` — **baru**: trigger XP server-side, RLS baca, view leaderboard
23. `migration-08-account-status.sql` — **baru**: validasi akun via `account_status` metadata
24. `migration-09-subject-visibility.sql` — **baru**: Guru/Kajur/Siswa bisa membaca master mata pelajaran (sebelumnya hanya mapel milik sendiri)
25. `migration-10-project-rls.sql` — **baru**: policy RLS terarah untuk modul Sobat Project pada tabel yang sudah ada (Guru mengelola projeknya, Siswa membaca projek/anggota timnya). Self-contained: fungsi bantu identitas didefinisikan di file ini, tidak bergantung pada `current_teacher_id()`/`current_student_id()` dari migration-04. Tidak membuat tabel baru dan tidak mengubah relasi.
26. `migration-11-class-join.sql` — **baru**: perbaikan join kelas siswa. Menambah lookup kode kelas terbatas via fungsi `SECURITY DEFINER` dan policy INSERT scoped pada `classroom_members`. RLS `classrooms` tetap dipertahankan; tidak ada tabel/relasi baru.

> Shortcut lama: `apply-all.sql` mencakup langkah 8–14.
> `migration-05-prd-compat.sql` **tidak** melakukan rename/drop. Aplikasi lama tetap jalan.
>
> Catatan: `migration-05-prd-compat.sql` sekarang **self-contained**. Jika tabel
> dari migration-01..04 belum ada, file ini akan membuatnya otomatis bagian
> bootstrap (departments, students, teachers, academic_years, semesters,
> teaching_assignments, learning_classes, dll.) sebelum menambah tabel PRD.
> Oleh karena itu tetap disarankan menjalankan `migration-06-actor-roles.sql`
> setelahnya agar trigger `auth.users` mengenali peran `kajur`/`admin`.

### Apa yang dilakukan `migration-05-prd-compat.sql`

- Menambah kolom PRD pada tabel lama (`modules`, `assessments`, `submissions`, `materials`, `announcements`, dll.).
- Membuat tabel PRD yang belum ada: `mentors`, `lab_schedules`, `questions`, `question_options`, `quiz_attempts`, `quiz_answers`, `xp_logs`, `levels`, `badges`, `user_badges`, `gamification_settings`, `case_studies`, `projects`, `project_teams`, `team_members`, `milestones`, `milestone_submissions`, `rubrics`, `rubric_scores`, `portfolios`, `industry_partners`, `industry_events`, `event_registrations`, `industry_case_studies`, `mentor_assignments`, `mentor_sessions`, `mentor_notes`, `qa_threads`, `qa_posts`, `grading_configurations`, `academic_grades`, `academic_events`, `class_schedules`, `audit_logs`.
- Backfill `academic_events` dari `calendar_events` dan `class_schedules` dari `schedules`.
- Compatibility view read-only: `profiles`, `class_members`, `module_progress`.
- RLS dasar untuk tabel baru: Admin penuh, Kajur baca, referensi umum baca semua.

### Mapping nama legacy → PRD

| Legacy | PRD v3.1 | Keterangan |
|---|---|---|
| `users` | `profiles` | `nama`→`full_name`, `avatar_url`→`photo_url`, `guru`→`teacher`, `siswa`→`student` |
| `classroom_members` | `class_members` | `student_id` legacy = `users.id`; view memetakan ke `students.id` |
| `materials_progress` | `module_progress` | view mengagregasi per modul |
| `calendar_events` | `academic_events` | di-backfill, bukan view |
| `schedules` | `class_schedules` | di-backfill via `teaching_assignments` |
| `modules` (lama) | `modules` (PRD) | legacy berbasis `subject_id`/`classroom_id`; kolom `learning_class_id` ditambahkan |
| `assessment_questions` | `questions` + `assessment_questions` | model bank soal berbeda; lihat catatan |
| `rubric_criteria` | `rubrics` + `rubric_scores` | model rubrik projek berbeda |
| `notifications.user_id` | `notifications.recipient_id` | belum di-rename |

### Batasan yang diketahui

- `assessments.type` legacy memakai `post-test`/`tugas`; migrasi memperluas check
  agar menerima istilah lama **dan** PRD (`posttest`/`assignment`). Normalisasi data
  dilakukan saat cutover.
- `submissions` legacy memiliki unique `(assessment_id, student_id)`, sehingga
  multi-attempt baru efektif setelah cutover.
- `modules` legacy tidak memiliki semua kolom PRD (mis. `main_material`,
  `triggering_questions`) dengan nama yang sama; gunakan pemetaan saat cutover.
- `learning_classes.status` legacy: `active/inactive/archived`; PRD: `draft/active/archived`.
- Compatibility view `profiles`, `class_members`, `module_progress` bersifat
  **read-only** dan hanya ada pada jalur legacy.

---

## C. Cutover legacy → PRD v3.1

Lakukan hanya setelah kode aplikasi siap. Langkah aman:

1. Backup penuh database.
2. Siapkan environment staging dengan `schema-v3.sql`.
3. Migrasikan data dengan ETL (bukan rename langsung) dan normalisasi:
   - role `guru`/`siswa` → `teacher`/`student`;
   - `users.nama` → `profiles.full_name`;
   - `users.avatar_url` → `profiles.photo_url`;
   - `classroom_members` → `class_members` (join `students`);
   - `materials_progress` → `module_progress`;
   - `calendar_events` → `academic_events`;
   - `schedules` → `class_schedules`;
   - `assessments.type` `post-test`→`posttest`, `tugas`→`assignment`;
   - `assessment_questions` (JSONB) → `questions` + `question_options` + `assessment_questions`;
   - `rubric_criteria` → `rubrics` + `rubric_scores`.
4. Update aplikasi ke nama/kolom PRD.
5. Hapus compatibility view legacy.

---

## D. Trigger `auth.users` (legacy)

Saat pengguna mendaftar lewat Supabase Auth, trigger `on_auth_user_created`
menjalankan `public.handle_new_user()` dan menyalin `id`, `nama`, `email`, `role`
ke `public.users`. Fungsi memakai `ON CONFLICT (id) DO UPDATE`, sehingga aman
jika aplikasi juga melakukan upsert.

Pada `schema-v3.sql`, trigger yang sama menulis ke `profiles` dengan status
awal `pending` (validasi Admin).

---

## E. Catatan keamanan

- RLS wajib aktif di database, bukan hanya di frontend.
- Penulisan `xp_logs`, `notifications`, `activity_logs`, dan `audit_logs`
  dilakukan proses server/service role.
- `activity_logs` dan `audit_logs` bersifat append-only.
- Jangan memakai `SUPABASE_SERVICE_ROLE_KEY` di browser; simpan hanya di server.
- `schema-v3.sql` memakai helper `SECURITY DEFINER` untuk mencegah rekursi RLS.
