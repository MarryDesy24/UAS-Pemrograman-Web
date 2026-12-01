# PRODUCT REQUIREMENTS DOCUMENT (PRD)
# FUSION – RPL EDITION
### Future Unified School Integrated Online Network
### Integrated Learning Ecosystem for Software Engineering

| Informasi | Keterangan |
|---|---|
| Nama Produk | FUSION |
| Versi | 3.1 – Final Konsolidasi RPL (revisi spesifikasi DB, relasi, dan RLS) |
| Fokus Program | Rekayasa Perangkat Lunak (RPL) |
| Jenjang | X, XI, XII |
| Platform | Web Application |
| Frontend | Next.js |
| Backend | Supabase |
| Database | PostgreSQL |
| Authentication | Supabase Auth |
| Storage | Supabase Storage |
| Deployment | Vercel |
| Target Pengguna | Admin, Kajur, Guru, Siswa, Mentor Eksternal |
| Metode Pengembangan | Phased Development |

---

# BAB 1. PENDAHULUAN

## 1.1 Latar Belakang

FUSION (Future Unified School Integrated Online Network) merupakan platform pendidikan digital terintegrasi yang dikembangkan untuk mendukung pengelolaan akademik dan kegiatan pembelajaran di lingkungan sekolah.

Pada tahap pengembangan ini, FUSION difokuskan pada Program Keahlian Rekayasa Perangkat Lunak (RPL), dengan mengintegrasikan kegiatan pembelajaran teori, praktik pemrograman, evaluasi, pengembangan proyek, pengenalan industri, dan pendampingan siswa.

FUSION menggabungkan sistem informasi akademik (Siakad) dengan ekosistem pembelajaran digital melalui lima program utama SOBAT:

1. Sobat Learn.
2. Sobat Play.
3. Sobat Project.
4. Sobat Industry.
5. Sobat Mentor.

Selain itu, tersedia Sobat Analytics sebagai pusat pemantauan perkembangan dan analisis aktivitas pembelajaran.

Seluruh program menggunakan satu akun dan sumber data akademik yang sama sehingga siswa, guru, Kajur, dan Admin tidak perlu mengelola data secara terpisah pada setiap program.

## 1.2 Tujuan Produk

1. Mengintegrasikan pengelolaan akademik RPL dalam satu platform.
2. Memfasilitasi pembelajaran berdasarkan mata pelajaran dan tingkat kelas.
3. Mempermudah guru membuat dan mengelola kelas pembelajaran.
4. Menyediakan modul ajar digital yang terstruktur berdasarkan bab.
5. Memfasilitasi pembelajaran pemrograman melalui code playground.
6. Meningkatkan motivasi belajar melalui gamifikasi.
7. Mendukung pembelajaran berbasis proyek (Project-Based Learning).
8. Menghubungkan pembelajaran dengan aktivitas industri.
9. Menyediakan layanan bimbingan dengan guru dan mentor eksternal.
10. Menyediakan analisis perkembangan kompetensi siswa.
11. Mengintegrasikan nilai pembelajaran dengan sistem informasi akademik tanpa menduplikasi data.

## 1.3 Ruang Lingkup Pengembangan

FUSION difokuskan pada:

- Satu program keahlian: RPL.
- Tiga tingkat pendidikan: X, XI, dan XII.
- Tujuh mata pelajaran awal RPL.
- Lima program SOBAT.
- Satu pusat analitik pembelajaran.
- Lima role pengguna.

## 1.4 Teknologi

- Next.js sebagai frontend.
- Supabase sebagai backend.
- PostgreSQL sebagai database.
- Supabase Auth untuk autentikasi.
- Supabase Storage untuk penyimpanan dokumen.
- Vercel untuk deployment.
- YouTube Embed untuk video pembelajaran.
- GitHub untuk version control.

---

# BAB 2. STRUKTUR NAVIGASI DAN ALUR APLIKASI

## 2.1 Alur Pengguna

1. Pengguna membuka Landing Page FUSION.
2. Pengguna memilih Login atau Register.
3. Sistem memvalidasi akun.
4. Sistem membaca role pengguna.
5. Sistem mengarahkan pengguna ke Dashboard berdasarkan role.
6. Pengguna mengakses Dashboard, Siakad, dan Sobat sesuai kewenangan.
7. Pengguna mengakses profil melalui avatar di kanan atas.

## 2.2 Landing Page

Komponen:

- Logo FUSION.
- Navigasi.
- Hero section.
- Penjelasan FUSION.
- Pengenalan program SOBAT.
- Keunggulan sistem.
- Tombol Login.
- Tombol Register.

## 2.3 Authentication

### Login
- Email.
- Password.
- Lupa password.
- Tombol login.
- Navigasi register.

### Register
- Nama lengkap.
- Email.
- Password.
- Konfirmasi password.
- NISN atau NIP sesuai role.
- Kode registrasi atau undangan jika diperlukan.

Registrasi siswa dan guru harus melalui validasi Admin. Role Admin dan Kajur tidak dapat ditentukan sendiri oleh pengguna melalui formulir registrasi.

Mentor eksternal harus melalui proses verifikasi sebelum memperoleh akses aktif.

## 2.4 Navigasi Utama Setelah Login

### A. Dashboard

Menampilkan ringkasan informasi sesuai role.

### B. Siakad

Berisi:
- Data siswa.
- Data guru.
- Data kelas.
- Mata pelajaran RPL.
- Penugasan guru.
- Tahun ajaran.
- Semester.
- Jadwal pelajaran.
- Kalender akademik.
- Nilai akademik.

### C. Sobat

Menampilkan lima cards program:

1. Sobat Learn.
2. Sobat Play.
3. Sobat Project.
4. Sobat Industry.
5. Sobat Mentor.

### D. Analytics

Analytics menjadi pusat pemantauan yang dapat diakses melalui Dashboard atau kelompok menu Pantau. Analytics bukan card program pembelajaran keenam.

### E. Profil

Diakses melalui avatar kanan atas:
- Profil Saya.
- Pengaturan akun.
- Keamanan.
- Ganti password.
- Logout.

## 2.5 Pengelompokan Navigasi

Untuk menghindari sidebar terlalu panjang, menu dikelompokkan menjadi:

| Kelompok | Menu |
|---|---|
| Utama | Dashboard, Siakad |
| Belajar | Kelas Saya, Sobat Learn |
| Latihan | Sobat Play |
| Proyek | Sobat Project |
| Industri | Sobat Industry |
| Bimbingan | Sobat Mentor |
| Pantau | Progress Belajar, Statistik, Notifikasi |
| Informasi | Pengumuman, Kalender, Jadwal |

Menu ditampilkan berdasarkan role pengguna. Tidak semua kelompok harus muncul untuk setiap role.

---

# BAB 3. ROLE DAN HAK AKSES

FUSION menggunakan Role-Based Access Control (RBAC).

## 3.1 Admin

Admin bertanggung jawab atas pengelolaan sistem dan data utama.

Hak akses:

- Mengelola akun pengguna.
- Mengelola data siswa.
- Mengelola data guru.
- Mengelola data Kajur.
- Mengelola data mentor.
- Memverifikasi mentor eksternal.
- Mengelola data kelas akademik.
- Mengelola mata pelajaran.
- Mengelola tahun ajaran.
- Mengelola semester.
- Mengelola penugasan guru.
- Mengelola pengumuman sekolah.
- Mengelola kalender akademik.
- Mengimpor akun melalui CSV atau Excel.
- Monitoring seluruh program.
- Melihat laporan sistem.

## 3.2 Kajur (Ketua Program Keahlian)

Kajur bertanggung jawab atas monitoring dan koordinasi seluruh kegiatan Program Keahlian RPL.

Hak akses:

- Melihat seluruh kelas RPL.
- Melihat seluruh guru RPL.
- Melihat seluruh siswa RPL.
- Melihat seluruh mata pelajaran.
- Melihat Dashboard Program.
- Monitoring aktivitas pembelajaran.
- Monitoring perkembangan kompetensi siswa.
- Mengelola kalender webinar dan tour.
- Mengelola bank studi kasus industri.
- Mengelola jadwal blok laboratorium.
- Melihat laporan perkembangan seluruh angkatan.
- Memantau kegiatan guru dan siswa.

Kajur memiliki akses monitoring lintas kelas, tetapi perubahan data master tetap mengikuti kewenangan Admin.

## 3.3 Guru

Guru bertanggung jawab atas kegiatan pembelajaran.

Hak akses:

- Melihat kelas yang diampu.
- Melihat mata pelajaran yang ditugaskan.
- Membuat kelas pembelajaran.
- Mengelola materi pembelajaran.
- Mengelola bab dalam kursus.
- Mengelola assessment.
- Mengelola bank soal.
- Memeriksa tugas.
- Memberikan nilai dan feedback.
- Mengatur gamifikasi kelas.
- Membuat projek.
- Membentuk tim.
- Menentukan milestone.
- Membuat rubrik penilaian.
- Menjadi guru pembimbing.
- Mengelola jadwal konsultasi.
- Melihat progress siswa.

Guru hanya dapat mengelola kelas dan mata pelajaran yang menjadi penugasannya.

## 3.4 Siswa

Siswa merupakan peserta pembelajaran.

Hak akses:

- Melihat profil sendiri.
- Melihat kelas yang diikuti.
- Melihat mata pelajaran.
- Mengakses materi pembelajaran.
- Menyelesaikan bab.
- Mengikuti kuis.
- Mengikuti ujian.
- Mengumpulkan tugas.
- Melihat nilai.
- Melihat progress.
- Mengumpulkan poin dan lencana.
- Memilih studi kasus.
- Membentuk tim projek.
- Mengikuti kegiatan industri.
- Mengajukan bimbingan mentor.
- Melihat portofolio sendiri.

## 3.5 Mentor Eksternal

Mentor eksternal dapat berupa dosen atau praktisi industri.

Hak akses:

- Melihat profil sendiri.
- Mengatur ketersediaan jadwal.
- Melihat permintaan konsultasi yang ditujukan kepadanya.
- Menyetujui atau menolak konsultasi.
- Mengakses ruang bimbingan.
- Memberikan jawaban dan arahan.
- Mengisi catatan sesi.
- Memberikan tindak lanjut.
- Memberikan komentar projek jika ditugaskan pada tahap pengembangan berikutnya.

Mentor eksternal hanya dapat mengakses siswa atau tim yang menjadi tanggung jawabnya.

Akun mentor eksternal harus diverifikasi Admin sebelum aktif.

---

# BAB 4. MASTER DATA PROGRAM KEAHLIAN RPL

## 4.1 Struktur Program Keahlian

FUSION pada tahap awal menggunakan satu program keahlian, yaitu RPL.

Data utama:

- Nama program keahlian: Rekayasa Perangkat Lunak.
- Kode program: RPL.
- Tingkat kelas: X, XI, XII.
- Kode tingkat (`grade_level`): 10 = X, 11 = XI, 12 = XII.
- Tahun ajaran.
- Semester.

## 4.2 Master Data Mata Pelajaran

Mata pelajaran menjadi master data yang digunakan bersama oleh Siakad dan seluruh program SOBAT.

Berikut tujuh mata pelajaran awal.

| Kode | Tingkat | Mata Pelajaran | Prasyarat |
|---|---|---|---|
| RPL-X-01 | X | Dasar-dasar PPLG | Ditetapkan guru |
| RPL-X-02 | X | Pemrograman Dasar (C++) | Ditetapkan guru |
| RPL-XI-01 | XI | Pemrograman Berorientasi Objek (Python) | Pemrograman Dasar |
| RPL-XI-02 | XI | Basis Data | Ditetapkan guru |
| RPL-XI-03 | XI | Pemrograman Web | Ditetapkan guru |
| RPL-XII-01 | XII | Produk Kreatif dan Kewirausahaan (PKK) | Tidak ada |
| RPL-XII-02 | XII | PKL dan Projek Akhir | Seluruh mapel kejuruan |

Catatan: daftar tersebut merupakan data awal sesuai addendum. Mata pelajaran tambahan dapat dimasukkan oleh Admin apabila kurikulum sekolah mengharuskannya.

## 4.3 Detail Data Mata Pelajaran

Setiap mata pelajaran memiliki:

- Kode mata pelajaran.
- Nama mata pelajaran.
- Program keahlian.
- Tingkat kelas.
- Deskripsi.
- Capaian pembelajaran.
- Tujuan pembelajaran.
- Mata pelajaran prasyarat.
- Status aktif.

## 4.4 Peta Mata Pelajaran dan Prasyarat

Sistem menyediakan peta hubungan mata pelajaran.

Contoh:

Pemrograman Dasar (C++)
→ Pemrograman Berorientasi Objek (Python).

Mata pelajaran yang memiliki prasyarat dapat menampilkan informasi kompetensi yang perlu dikuasai siswa terlebih dahulu.

Ketentuan:

- Prasyarat ditentukan oleh guru atau Admin.
- Prasyarat tidak otomatis menghalangi akses siswa kecuali aturan pembelajaran mengharuskannya.
- Prasyarat dapat lebih dari satu.
- Relasi prasyarat harus mencegah hubungan melingkar melalui validasi saat insert/update (lihat 7.3 #10).

---

# BAB 5. SPESIFIKASI HALAMAN BERDASARKAN ROLE

## 5.1 Dashboard Admin

### Statistik Utama
- Total siswa RPL.
- Total guru RPL.
- Total kelas.
- Total mata pelajaran.
- Total mentor.
- Total pengguna aktif.

### Manajemen Sistem
- Akun terbaru.
- Akun belum diverifikasi.
- Aktivitas pengguna.
- Aktivitas pembelajaran.
- Status sistem.

### Monitoring Akademik
- Jumlah siswa kelas X.
- Jumlah siswa kelas XI.
- Jumlah siswa kelas XII.
- Jumlah kelas per tingkat.
- Jumlah guru pengampu.

### Monitoring SOBAT
- Modul ajar.
- Assessment.
- Submission.
- Projek.
- Kegiatan industri.
- Konsultasi mentor.

## 5.2 Dashboard Kajur

### Statistik Program
- Jumlah siswa RPL.
- Jumlah guru.
- Jumlah kelas.
- Jumlah mata pelajaran aktif.

### Monitoring Pembelajaran
- Progress setiap angkatan.
- Rata-rata nilai.
- Penyelesaian materi.
- Aktivitas assessment.

### Monitoring Kompetensi
- Kompetensi yang telah dikuasai.
- Kompetensi yang belum tercapai.
- Hasil projek siswa.
- Portofolio siswa.

### Aktivitas Industri
- Jadwal webinar.
- Jadwal tour.
- Kegiatan industri.
- Jumlah peserta.

### Jadwal Laboratorium
- Kelas yang menggunakan laboratorium.
- Minggu penggunaan.
- Jadwal blok.
- Guru penanggung jawab.

## 5.3 Dashboard Guru

- Jumlah kelas yang diampu.
- Mata pelajaran yang diajar.
- Jumlah siswa.
- Modul ajar aktif.
- Assessment aktif.
- Submission belum dinilai.
- Jadwal mengajar.
- Progress kelas.
- Siswa yang membutuhkan perhatian.

## 5.4 Dashboard Siswa

- Identitas siswa.
- Tingkat kelas.
- Mata pelajaran yang diikuti.
- Progress setiap mata pelajaran.
- Bab yang sudah diselesaikan.
- Bab yang belum diselesaikan.
- Kuis yang harus dikerjakan.
- Deadline tugas.
- Nilai terbaru.
- Total XP.
- Level.
- Lencana.
- Jadwal belajar.
- Aktivitas terbaru.

## 5.5 Dashboard Mentor Eksternal

- Jadwal konsultasi.
- Permintaan bimbingan.
- Sesi yang akan datang.
- Sesi selesai.
- Daftar siswa yang dibimbing.
- Catatan bimbingan.
- Status tindak lanjut.

---

# BAB 6. SPESIFIKASI PROGRAM SOBAT

# 6.1 SOBAT LEARN

## 6.1.1 Tujuan

Sobat Learn merupakan pusat pembelajaran digital yang menyediakan mata pelajaran, bab, materi, assessment, dan progress belajar siswa.

Struktur utama:

Program Keahlian
→ Tingkat Kelas
→ Mata Pelajaran
→ Kelas Pembelajaran
→ Bab (Modul Ajar)
→ Materi
→ Assessment.

**Ketentuan istilah:**

- Mata Pelajaran = Kursus (Course).
- Modul Ajar = Bab (Module).
- Materi = Konten pembelajaran (Material).

Tabel modules yang sudah dirancang digunakan sebagai bab dalam kursus. Tidak perlu membuat tabel bab terpisah.

## 6.1.2 Fitur Guru

### A. Peta Mata Pelajaran
- Melihat daftar mata pelajaran yang diampu.
- Membuat kelas pembelajaran berdasarkan penugasan.
- Mengelola prasyarat.
- Mengatur urutan bab.

### B. Manajemen Bab
- Membuat bab.
- Mengedit bab.
- Menghapus bab.
- Mengatur urutan.
- Publish/unpublish.
- Menentukan tujuan pembelajaran.
- Menentukan kompetensi awal.

### C. Manajemen Materi
- Mengunggah PDF.
- Mengunggah DOCX.
- Mengunggah PPT/PPTX.
- Menambahkan YouTube Embed.
- Mengatur jenis materi.
- Mengatur urutan materi.
- Menentukan apakah materi dapat diunduh.

### D. Assessment
Jenis assessment:

1. Pretest.
2. Post-test.
3. Kuis.
4. LKPD.
5. Tugas.

Guru dapat:
- Membuat assessment.
- Menentukan deadline.
- Mengatur nilai maksimum.
- Mengatur jumlah percobaan.
- Mengatur lampiran.
- Memeriksa submission.
- Memberikan feedback.
- Memberikan nilai.

### E. QR Learning
- Membuat QR otomatis untuk setiap bab.
- QR mengarah ke URL bab.
- Siswa memindai QR.
- Sistem memeriksa login.
- Sistem mengarahkan siswa ke bab terkait.

### F. Code Playground

Pada Phase 2, playground mendukung:

- HTML.
- CSS.
- JavaScript.

Fitur:
- Editor kode.
- Area preview.
- Tombol Run.
- Tombol Reset.
- Penyimpanan hasil jika diperlukan.

Eksekusi kode dilakukan pada lingkungan terisolasi, bukan melalui evaluasi kode langsung pada server aplikasi.

Python, C++, dan SQL ditunda ke Phase 6 karena membutuhkan infrastruktur eksekusi tambahan.

### G. Mode Persiapan Pembelajaran

Setiap bab memiliki kategori:

- Sebelum Lab.
- Setelah Lab.
- Mandiri.

Kategori ini membantu guru mengatur urutan pembelajaran teori dan praktik.

### H. Jadwal Blok Laboratorium

- Melihat jadwal penggunaan laboratorium.
- Menentukan kelas.
- Menentukan minggu penggunaan.
- Menentukan guru penanggung jawab.
- Menghindari jadwal penggunaan laboratorium yang bentrok.

## 6.1.3 Fitur Siswa

- Melihat mata pelajaran.
- Melihat daftar bab.
- Melihat prasyarat.
- Membuka materi.
- Mengunduh materi.
- Menonton video.
- Menandai bab selesai.
- Melihat persentase progress.
- Memindai QR pembelajaran.
- Mengakses playground.
- Mengerjakan assessment.
- Mengumpulkan tugas.
- Melihat feedback.

Setelah siswa menandai bab selesai, sistem menampilkan tombol Kerjakan Kuis Bab apabila kuis tersedia.

## 6.1.4 Struktur Tampilan Materi Siswa

Materi tidak ditampilkan sebagai daftar datar.

Susunan yang direkomendasikan:

Mata Pelajaran
- Bab 1: Pengenalan
  - Materi 1
  - Materi 2
  - Kuis Bab 1
- Bab 2: Konsep Dasar
  - Materi 1
  - Materi 2
  - Kuis Bab 2
- Bab 3: Praktik
  - Materi 1
  - Assessment.

Setiap kartu bab menampilkan:
- Nama bab.
- Nomor urutan.
- Jenis materi.
- Mode persiapan.
- Status selesai.
- Progress.
- Tombol Lihat.

---

# 6.2 SOBAT PLAY

## 6.2.1 Tujuan

Sobat Play menyediakan pembelajaran interaktif melalui kuis, ujian, tantangan, dan gamifikasi.

## 6.2.2 Fitur Guru

- Membuat bank soal.
- Mengelompokkan soal berdasarkan mata pelajaran.
- Mengelompokkan soal berdasarkan bab.
- Menentukan tingkat kesulitan.
- Membuat kuis bab.
- Membuat ujian terjadwal.
- Mengatur waktu.
- Mengacak soal.
- Mengatur batas percobaan.
- Mengaktifkan atau menonaktifkan gamifikasi.
- Mengatur bobot poin.
- Mengatur lencana.

## 6.2.3 Fitur Siswa

- Mengerjakan kuis bab.
- Mengerjakan ujian.
- Melihat feedback.
- Mengulang kuis sesuai batas.
- Mengumpulkan XP.
- Melihat level.
- Mendapatkan lencana.
- Melihat leaderboard jika diaktifkan.

## 6.2.4 Sistem Gamifikasi

Usulan poin awal:

| Aktivitas | Poin |
|---|---:|
| Menyelesaikan satu bab | 10 XP |
| Lulus kuis bab | 20 XP |
| Bonus nilai kuis | Maksimal 10 XP |
| Mengulang kuis hingga lulus | 10 XP |
| Tantangan koding mingguan | 30 XP |
| Mengikuti webinar atau tour | 15 XP |
| Milestone projek tepat waktu | 25 XP |
| Sesi bimbingan | 10 XP |
| Streak belajar 5 hari | 15 XP |

Poin merupakan motivasi, bukan nilai rapor.

### Level

| Total XP | Level |
|---:|---|
| 0 | Newbie |
| 100 | Coder Muda |
| 300 | Debugger |
| 600 | Developer |
| 1.000 | Engineer |

### Contoh Lencana

- Bug Hunter.
- SQL Master.
- Tim Kompak.
- Rajin Bertanya.

## 6.2.5 Aturan Gamifikasi

- XP hanya diberikan melalui proses server.
- Poin memiliki batas harian.
- Poin tidak boleh diberikan berulang untuk aktivitas yang sama.
- Poin tidak menentukan nilai rapor.
- Leaderboard dapat dinonaktifkan oleh guru.
- Nama siswa hanya ditampilkan apabila siswa memberikan izin.
- Kecepatan bukan satu-satunya dasar pemberian poin.

---

# 6.3 SOBAT ANALYTICS

## 6.3.1 Tujuan

Sobat Analytics merupakan pusat analisis data pembelajaran.

Analytics tidak mempunyai data transaksi pembelajaran sendiri. Data diperoleh dari tabel aktivitas, nilai, progress, projek, dan program lainnya melalui query atau database views.

## 6.3.2 Analytics Siswa

- Progress per mata pelajaran.
- Jumlah bab selesai.
- Rata-rata nilai.
- Total XP.
- Level.
- Lencana.
- Deadline.
- Riwayat aktivitas.
- Perkembangan kompetensi.

Siswa hanya dapat melihat data miliknya sendiri.

## 6.3.3 Analytics Guru

- Progress setiap siswa.
- Progress setiap kelas.
- Rata-rata nilai kelas.
- Tingkat penyelesaian tugas.
- Jumlah siswa belum aktif.
- Soal yang paling banyak salah.
- Materi yang belum diselesaikan.
- Siswa yang membutuhkan pendampingan.

## 6.3.4 Analytics Kajur

- Perbandingan progress kelas X, XI, XII.
- Rata-rata nilai per mata pelajaran.
- Perkembangan kompetensi.
- Aktivitas guru.
- Aktivitas siswa.
- Hasil projek.
- Kegiatan industri.
- Rekapitulasi perkembangan seluruh angkatan.

## 6.3.5 Laporan dan Ekspor

Format:
- CSV.
- Excel.
- PDF.

## 6.3.6 Peringatan Dini (Phase 6)

- Siswa tidak aktif selama 7 hari.
- Nilai menurun tiga kali berturut-turut.
- Milestone terlambat dua kali.
- Siswa belum menyelesaikan bab tertentu.

---

# 6.4 SOBAT PROJECT

## 6.4.1 Tujuan

Sobat Project mendukung pembelajaran berbasis proyek (Project-Based Learning) dengan menggunakan studi kasus yang berkaitan dengan kebutuhan industri dan pengembangan perangkat lunak.

## 6.4.2 Enam Tahap Projek

1. Memahami kasus.
2. Menganalisis kebutuhan.
3. Mendesain sistem.
4. Mengimplementasikan.
5. Menguji.
6. Presentasi dan refleksi.

## 6.4.3 Fitur Guru

- Membuat projek.
- Memilih studi kasus.
- Menentukan deskripsi projek.
- Menentukan tujuan.
- Membentuk tim.
- Menentukan peran anggota.
- Menentukan guru pembimbing.
- Menentukan milestone.
- Membuat rubrik.
- Menilai individu dan kelompok.
- Memberikan feedback.

## 6.4.4 Fitur Siswa

- Melihat daftar projek.
- Memilih studi kasus.
- Membentuk tim.
- Menentukan peran.
- Mengunggah dokumen.
- Mengunggah hasil implementasi.
- Melihat milestone.
- Mengumpulkan bukti kemajuan.
- Melihat feedback.
- Melihat hasil penilaian.
- Mengelola portofolio.

## 6.4.5 Peran dalam Tim

- Analis.
- Programmer.
- Tester.
- Dokumentator.

Satu projek dapat dikerjakan oleh lebih dari satu tim. Setiap tim memiliki tepat satu guru pembimbing utama pada `project_teams.supervisor_teacher_id`. `projects.teacher_id` adalah guru pembuat/penanggung jawab projek dan tidak otomatis menjadi pembimbing tim.

## 6.4.6 Milestone

Setiap milestone mempunyai:

- Nama.
- Deskripsi.
- Deadline.
- File atau URL bukti.
- Status pengumpulan.
- Status persetujuan.
- Feedback guru.

Status:
- Belum dimulai.
- Dalam pengerjaan.
- Menunggu pemeriksaan.
- Revisi.
- Disetujui.

## 6.4.7 Rubrik Penilaian

Penilaian mencakup:

- Analisis kebutuhan.
- Desain sistem.
- Kualitas kode.
- Fungsionalitas.
- Pengujian.
- Dokumentasi.
- Presentasi.
- Kerja sama tim.

---

# 6.5 SOBAT INDUSTRY

## 6.5.1 Tujuan

Sobat Industry menghubungkan kegiatan pembelajaran RPL dengan lingkungan industri melalui webinar, tour, studi kasus, dan kegiatan pengembangan kompetensi.

## 6.5.2 Fitur Guru dan Kajur

- Membuat kegiatan webinar.
- Membuat kegiatan tour.
- Mengelola kuota.
- Mengelola pendaftaran.
- Menambahkan tautan siaran langsung.
- Mengunggah rekaman.
- Mengunggah materi.
- Membuat kuis refleksi.
- Mengelola bank studi kasus.

## 6.5.3 Fitur Siswa

- Melihat kalender kegiatan.
- Mendaftar webinar.
- Mendaftar tour.
- Melihat kuota.
- Memindai QR kehadiran.
- Mengakses rekaman.
- Mengakses materi.
- Mengerjakan kuis refleksi.
- Melihat riwayat kegiatan.

## 6.5.4 Bank Studi Kasus

Studi kasus dikelompokkan berdasarkan:
- Mata pelajaran.
- Tingkat kelas.
- Kompetensi.
- Kategori industri.
- Tingkat kesulitan.

Studi kasus dapat digunakan kembali sebagai bahan Sobat Project.

Data industri yang bersifat rahasia wajib dianonimkan atau menggunakan data contoh.

## 6.5.5 Pengembangan Lanjutan (Phase 6)

- Tour virtual.
- PKL.
- Logbook.
- Sertifikasi.
- UKK.
- Informasi karier.
- Profil alumni.

Pada fase awal, mitra industri belum memperoleh akun sendiri. Data mitra dan kegiatan dikelola Admin, Kajur, atau Guru.

---

# 6.6 SOBAT MENTOR

## 6.6.1 Tujuan

Sobat Mentor menyediakan fasilitas bimbingan antara siswa dengan guru, dosen, atau praktisi industri.

## 6.6.2 Fitur Admin

- Menambah mentor eksternal.
- Memverifikasi mentor.
- Mengaktifkan akun.
- Menonaktifkan akun.
- Menetapkan mentor ke siswa atau tim.
- Melihat aktivitas mentor.

## 6.6.3 Fitur Guru dan Mentor

- Membuat ketersediaan jadwal.
- Melihat siswa atau tim yang ditugaskan.
- Melihat permintaan konsultasi.
- Menyetujui permintaan.
- Menolak permintaan.
- Mengelola sesi.
- Menjawab pertanyaan.
- Memberikan arahan.
- Mengisi catatan sesi.
- Menentukan tindak lanjut.

## 6.6.4 Fitur Siswa

- Melihat direktori mentor.
- Melihat bidang keahlian.
- Mengajukan konsultasi.
- Memilih jadwal.
- Mengikuti sesi bimbingan.
- Mengirim pertanyaan.
- Melihat catatan sesi.
- Melihat tindak lanjut.

## 6.6.5 Keamanan Bimbingan

- Mentor eksternal harus diverifikasi Admin.
- Komunikasi dilakukan melalui platform.
- Guru pembimbing dapat melihat riwayat bimbingan siswa sesuai kewenangannya.
- Mentor hanya dapat melihat siswa yang ditugaskan.
- Catatan sesi disimpan sebagai riwayat.

---

# BAB 7. STRUKTUR DATABASE

Database menggunakan PostgreSQL melalui Supabase.

## 7.1 Prinsip Database

1. Data siswa dan guru menjadi master data.
2. Semua program menggunakan satu identitas pengguna.
3. Mata pelajaran menjadi master data.
4. Kelas akademik dipisahkan dari kelas pembelajaran.
5. Guru membuat kelas pembelajaran berdasarkan penugasannya.
6. Modul ajar menjadi bab dalam mata pelajaran.
7. Nilai pembelajaran dipisahkan dari nilai rapor.
8. Analytics menggunakan query atau views, bukan menduplikasi data transaksi.
9. Seluruh tabel menerapkan RLS sesuai kewenangan.
10. Database disiapkan untuk seluruh program sejak awal, sedangkan implementasi fitur dilakukan bertahap.
11. Nilai pada kolom status dan enum mengikuti kamus pada 7.11.
12. Data lama diarsipkan menggunakan `archived_at` atau status `archived`, bukan dihapus fisik (lihat 7.11).

## 7.2 Tabel Authentication dan Pengguna

### 1. profiles

Menyimpan data dasar seluruh pengguna.

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK, FK auth.users |
| full_name | TEXT | Nama lengkap |
| email | TEXT | Email |
| phone | TEXT | Nomor telepon |
| photo_url | TEXT | Foto profil |
| role | ENUM | Role pengguna |
| account_status | TEXT | Status akun |
| show_in_leaderboard | BOOLEAN | Izin tampil di leaderboard |
| created_at | TIMESTAMPTZ | Tanggal dibuat |
| updated_at | TIMESTAMPTZ | Tanggal diperbarui |

Role:
- admin.
- kajur.
- teacher.
- student.
- external_mentor.

### 2. students

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| profile_id | UUID | FK profiles |
| nisn | VARCHAR | NISN |
| nis | VARCHAR | NIS |
| entry_year | INTEGER | Tahun masuk |
| student_status | TEXT | Status siswa |

### 3. teachers

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| profile_id | UUID | FK profiles |
| nip | VARCHAR | NIP |
| expertise | TEXT | Bidang keahlian |
| teacher_status | TEXT | Status guru |

### 4. department_managers

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| profile_id | UUID | FK profiles |
| employee_number | VARCHAR | Nomor identitas |
| department_id | UUID | FK departments |

### 5. mentors

Satu-satunya tabel data mentor, baik mentor eksternal maupun mentor internal. Tidak boleh dibuat tabel mentor terpisah di bagian program SOBAT.

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| profile_id | UUID | FK profiles |
| mentor_type | TEXT | Jenis mentor |
| institution | TEXT | Asal institusi |
| expertise | TEXT | Keahlian |
| biography | TEXT | Deskripsi mentor |
| availability_status | TEXT | Status ketersediaan |
| verification_status | TEXT | Status verifikasi |
| verified_by | UUID | FK profiles |
| verified_at | TIMESTAMPTZ | Waktu verifikasi |

Mentor eksternal wajib diverifikasi Admin sebelum akun memperoleh akses aktif (lihat 9.1 dan 9.9). Nilai `mentor_type`, `availability_status`, dan `verification_status` mengikuti kamus enum pada 7.11.

## 7.3 Tabel Master Akademik

### 6. departments

Menyimpan program keahlian.

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| code | VARCHAR | Kode program |
| name | VARCHAR | Nama program |
| description | TEXT | Deskripsi |

Data awal:
- RPL – Rekayasa Perangkat Lunak.

### 7. academic_years

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| year_name | VARCHAR | Tahun ajaran |
| start_date | DATE | Tanggal mulai |
| end_date | DATE | Tanggal selesai |
| is_active | BOOLEAN | Status aktif |

### 8. semesters

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| academic_year_id | UUID | FK academic_years |
| semester_name | VARCHAR | Ganjil/Genap |
| start_date | DATE | Mulai |
| end_date | DATE | Selesai |
| is_active | BOOLEAN | Status aktif |

### 9. subjects

Menyimpan tujuh mata pelajaran awal RPL.

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| department_id | UUID | FK departments |
| subject_code | VARCHAR | Kode mapel |
| subject_name | VARCHAR | Nama mapel |
| grade_level | SMALLINT | 10 = X, 11 = XI, 12 = XII |
| description | TEXT | Deskripsi |
| learning_outcomes | TEXT | Capaian pembelajaran |
| is_active | BOOLEAN | Status aktif |

### 10. subject_prerequisites

Menghubungkan mata pelajaran dengan mata pelajaran prasyarat.

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| subject_id | UUID | FK subjects |
| prerequisite_subject_id | UUID | FK subjects |
| requirement_note | TEXT | Keterangan |

Gunakan tabel relasi agar satu mata pelajaran dapat mempunyai lebih dari satu prasyarat. Setiap insert atau update divalidasi untuk mencegah rantai prasyarat melingkar (lihat 4.4).

### 11. classrooms

Menyimpan kelas akademik resmi.

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| department_id | UUID | FK departments |
| academic_year_id | UUID | FK academic_years |
| class_name | VARCHAR | Nama kelas |
| grade_level | SMALLINT | 10 = X, 11 = XI, 12 = XII |
| homeroom_teacher_id | UUID | FK teachers |
| status | TEXT | Status kelas |

### 12. class_members

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| classroom_id | UUID | FK classrooms |
| student_id | UUID | FK students |
| joined_at | TIMESTAMPTZ | Tanggal bergabung |
| status | TEXT | Status keanggotaan |

### 13. teaching_assignments

Menghubungkan guru dengan mata pelajaran dan kelas akademik.

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| teacher_id | UUID | FK teachers |
| subject_id | UUID | FK subjects |
| classroom_id | UUID | FK classrooms |
| semester_id | UUID | FK semesters |
| assignment_status | TEXT | Status penugasan |

### 14. learning_classes

Menyimpan kelas pembelajaran digital yang dibuat guru.

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| teaching_assignment_id | UUID | FK teaching_assignments |
| classroom_id | UUID | FK classrooms |
| teacher_id | UUID | FK teachers |
| subject_id | UUID | FK subjects |
| class_name | VARCHAR | Nama kelas pembelajaran |
| class_code | VARCHAR | Kode kelas |
| description | TEXT | Deskripsi |
| status | TEXT | Status kelas |
| created_at | TIMESTAMPTZ | Tanggal dibuat |

### 15. learning_class_members

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| learning_class_id | UUID | FK learning_classes |
| student_id | UUID | FK students |
| joined_at | TIMESTAMPTZ | Tanggal bergabung |
| status | TEXT | Status |

Aturan:
- Guru hanya dapat membuat kelas berdasarkan teaching_assignments miliknya.
- Daftar siswa dapat disalin dari classroom terkait.
- Satu kelas akademik dapat memiliki banyak kelas pembelajaran.
- Siswa hanya dapat mengikuti kelas pembelajaran yang sesuai.

## 7.4 Tabel Sobat Learn

### 16. modules

Modul ini berfungsi sebagai bab dalam mata pelajaran.

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| learning_class_id | UUID | FK learning_classes |
| teacher_id | UUID | FK teachers |
| title | VARCHAR | Judul bab |
| description | TEXT | Deskripsi |
| learning_objectives | TEXT | Tujuan pembelajaran |
| prior_competencies | TEXT | Kompetensi awal |
| main_material | TEXT | Bahan utama |
| triggering_questions | TEXT | Pertanyaan pemantik |
| references | TEXT | Referensi |
| order_no | INTEGER | Urutan bab |
| is_published | BOOLEAN | Status publikasi |
| qr_token | VARCHAR | Token QR unik |
| phase | ENUM | before_lab, after_lab, independent |
| created_at | TIMESTAMPTZ | Tanggal dibuat |

### 17. materials

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| module_id | UUID | FK modules |
| title | VARCHAR | Judul materi |
| description | TEXT | Deskripsi |
| type | ENUM | pdf, docx, ppt, youtube |
| file_url | TEXT | URL file |
| youtube_url | TEXT | URL video |
| is_downloadable | BOOLEAN | Izin unduh |
| order_no | INTEGER | Urutan materi |
| created_at | TIMESTAMPTZ | Tanggal dibuat |

### 18. module_progress

Menyimpan progress penyelesaian bab oleh siswa.

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| module_id | UUID | FK modules |
| student_id | UUID | FK students |
| is_completed | BOOLEAN | Status selesai |
| completed_at | TIMESTAMPTZ | Tanggal selesai |
| progress_percent | NUMERIC | Persentase progress |

Unique:
- module_id + student_id.

### 19. assessments

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| module_id | UUID | FK modules |
| title | VARCHAR | Judul |
| description | TEXT | Deskripsi |
| type | ENUM | pretest, posttest, quiz, lkpd, assignment, exam |
| start_at | TIMESTAMPTZ | Waktu mulai |
| deadline | TIMESTAMPTZ | Deadline |
| max_score | NUMERIC | Nilai maksimum |
| passing_score | NUMERIC | Nilai minimum untuk dinyatakan lulus |
| time_limit_minutes | INTEGER | Batas waktu |
| max_attempts | INTEGER | Maksimal percobaan |
| shuffle | BOOLEAN | Acak soal |
| is_auto_graded | BOOLEAN | Penilaian otomatis |
| points_enabled | BOOLEAN | Poin aktif |
| status | TEXT | Status assessment |
| archived_at | TIMESTAMPTZ | Waktu pengarsipan |

Kuis bab memakai `type = quiz` dan terhubung ke `module_id`; tidak ada tipe `quiz_bab` terpisah. Nilai `status` mengikuti 7.11.

### 20. submissions

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| assessment_id | UUID | FK assessments |
| student_id | UUID | FK students |
| attempt_no | INTEGER | Percobaan |
| file_url | TEXT | File jawaban |
| submission_text | TEXT | Jawaban teks |
| submitted_at | TIMESTAMPTZ | Waktu pengumpulan |
| status | TEXT | draft, submitted, graded |
| score | NUMERIC | Nilai |
| feedback | TEXT | Feedback |
| graded_by | UUID | FK profiles |
| graded_at | TIMESTAMPTZ | Waktu penilaian |
| deadline_override_until | TIMESTAMPTZ | Batas waktu pengumpulan ulang yang diberikan guru |
| override_granted_by | UUID | FK profiles, guru pemberi izin |

Tanpa `deadline_override_until` yang masih berlaku, submission tidak dapat diubah setelah `assessments.deadline` (lihat 9.4.7).

### 21. lab_schedules

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| classroom_id | UUID | FK classrooms |
| teacher_id | UUID | FK teachers |
| laboratory_name | VARCHAR | Nama laboratorium |
| week_number | INTEGER | Minggu |
| start_date | DATE | Mulai |
| end_date | DATE | Selesai |
| description | TEXT | Keterangan |

## 7.5 Tabel Sobat Play

### 22. questions

Bank soal yang dapat digunakan kembali lintas assessment.

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| subject_id | UUID | FK subjects |
| module_id | UUID | FK modules, nullable (soal lintas bab) |
| question_text | TEXT | Isi soal |
| question_type | TEXT | Enum 7.11 |
| difficulty_level | TEXT | Enum 7.11 |
| explanation | TEXT | Pembahasan jawaban |
| media_url | TEXT | Media pendukung, nullable |
| media_type | TEXT | image, video, link (nullable) |
| created_by | UUID | FK profiles |
| created_at | TIMESTAMPTZ | Tanggal dibuat |
| archived_at | TIMESTAMPTZ | Arsip, nullable |

Soal tidak menyimpan `assessment_id` secara langsung. Penghubungan soal ke assessment dilakukan melalui tabel `assessment_questions` (7.5 #23A) agar satu soal dapat dipakai pada banyak assessment tanpa duplikasi.

### 23. question_options

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| question_id | UUID | FK questions |
| option_text | TEXT | Isi opsi |
| is_correct | BOOLEAN | Opsi benar |
| order_no | INTEGER | Urutan opsi |

Unique:
- question_id + order_no.

Aturan:
- Hanya soal bertipe `multiple_choice` dan `multiple_answer` yang memiliki baris opsi.
- `multiple_choice` wajib memiliki tepat satu opsi `is_correct = TRUE`.

### 23A. assessment_questions

Tabel penghubung antara assessment dan bank soal.

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| assessment_id | UUID | FK assessments |
| question_id | UUID | FK questions |
| order_no | INTEGER | Urutan soal dalam assessment |
| points | NUMERIC | Bobot nilai soal |
| created_at | TIMESTAMPTZ | Tanggal dibuat |

Unique:
- assessment_id + question_id.

Aturan:
- Hanya assessment dengan `type` = pretest, posttest, quiz, atau exam yang boleh memiliki baris di tabel ini.
- Assessment dengan `type` = lkpd atau assignment tidak menggunakan bank soal (lihat 7.5 #23B).
- Jumlah soal tidak boleh nol saat assessment dipublikasikan.
- Total `points` seluruh soal menentukan nilai maksimum efektif dan tidak boleh melebihi `assessments.max_score`.

### 23B. Aturan Pemetaan Jenis Assessment

Untuk mencegah nilai tercatat ganda, jalur penyimpanan nilai ditentukan oleh `assessments.type`:

| `assessments.type` | Jalur penyimpanan nilai | Tabel nilai |
|---|---|---|
| pretest | attempt otomatis | quiz_attempts + quiz_answers |
| posttest | attempt otomatis | quiz_attempts + quiz_answers |
| quiz | attempt otomatis | quiz_attempts + quiz_answers |
| exam | attempt otomatis | quiz_attempts + quiz_answers |
| lkpd | submission manual | submissions |
| assignment | submission manual | submissions |

- Assessment bertipe otomatis wajib memiliki `is_auto_graded = TRUE` dan minimal satu baris `assessment_questions`.
- Assessment bertipe submission wajib memiliki `is_auto_graded = FALSE` dan tidak boleh memiliki baris `assessment_questions`.
- Satu assessment hanya boleh menghasilkan nilai melalui satu jalur; nilai tidak boleh ditulis ke `submissions` dan `quiz_attempts` sekaligus.
- Nilai akhir assessment otomatis diambil dari `quiz_attempts.total_score` pada attempt terbaik yang memenuhi `passing_score`, atau attempt terakhir bila tidak ada yang lulus, sesuai kebijakan `max_attempts`.

### 24. quiz_attempts

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| assessment_id | UUID | FK assessments |
| student_id | UUID | FK students |
| attempt_no | INTEGER | Nomor percobaan |
| started_at | TIMESTAMPTZ | Waktu mulai |
| completed_at | TIMESTAMPTZ | Waktu selesai |
| total_score | NUMERIC | Skor attempt |
| status | TEXT | Enum 7.11 |
| created_at | TIMESTAMPTZ | Tanggal dibuat |

Unique:
- assessment_id + student_id + attempt_no.

Aturan:
- `attempt_no` tidak boleh melebihi `assessments.max_attempts`.
- Attempt dengan `status = expired` tidak dihitung sebagai percobaan lulus.

### 25. quiz_answers

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| quiz_attempt_id | UUID | FK quiz_attempts |
| question_id | UUID | FK questions |
| selected_option_id | UUID | FK question_options, nullable |
| answer_text | TEXT | Jawaban teks, nullable |
| is_correct | BOOLEAN | Benar/salah |
| score | NUMERIC | Skor jawaban |
| created_at | TIMESTAMPTZ | Tanggal dibuat |

Unique:
- quiz_attempt_id + question_id.

### 26. xp_logs

Mencatat semua perolehan dan pengurangan XP.

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| student_id | UUID | FK students |
| source_program | TEXT | Enum 7.11 |
| source_type | VARCHAR | Jenis aktivitas |
| reference_id | UUID | ID aktivitas terkait |
| points | INTEGER | Poin, boleh negatif |
| event_date | DATE | Tanggal aktivitas |
| description | TEXT | Keterangan |
| created_at | TIMESTAMPTZ | Tanggal dibuat |

Unique:
- student_id + source_type + reference_id.

Constraint unik tersebut mencegah poin diberikan berulang untuk aktivitas yang sama (lihat 9.6). Penulisan XP hanya dilakukan oleh proses server.

Aturan:
- `points` boleh negatif untuk penalti atau koreksi; setiap penalti memakai `reference_id` peristiwa yang unik.
- Untuk aktivitas berulang harian (misalnya streak), `reference_id` wajib memuat identitas periode, contoh `streak:2026-11-24`, sehingga constraint unik tetap mencegah duplikasi pada periode yang sama.
- Batas harian dihitung dari `SUM(points)` positif dengan `event_date` = tanggal berjalan, lalu dibandingkan dengan `gamification_settings.daily_xp_limit`.
- Baris `xp_logs` bersifat append-only; koreksi dilakukan dengan baris baru bernilai negatif, bukan update atau delete.
- Hanya proses server (Edge Function atau trigger dengan service role) yang boleh menulis `xp_logs`; klien tidak memiliki izin INSERT/UPDATE/DELETE.

### 27. levels

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| level_name | VARCHAR | Nama level |
| minimum_xp | INTEGER | XP minimum level |
| maximum_xp | INTEGER | XP maksimum, nullable (null = tanpa batas) |
| title | VARCHAR | Gelar tampilan |

Unique:
- minimum_xp.

Data awal:
- Newbie: 0 XP.
- Coder Muda: 100 XP.
- Debugger: 300 XP.
- Developer: 600 XP.
- Engineer: 1.000 XP.

Aturan:
- Level ditentukan oleh `minimum_xp` terbesar yang tidak melebihi total XP siswa.
- `maximum_xp` tidak boleh tumpang tindih dengan `minimum_xp` level berikutnya.

### 28. badges

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| badge_name | VARCHAR | Nama lencana |
| description | TEXT | Deskripsi |
| icon_url | TEXT | Ikon lencana |
| criteria | TEXT | Kriteria perolehan |
| created_at | TIMESTAMPTZ | Tanggal dibuat |

Unique:
- badge_name.

### 29. user_badges

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| student_id | UUID | FK students |
| badge_id | UUID | FK badges |
| earned_at | TIMESTAMPTZ | Waktu diperoleh |

Unique:
- student_id + badge_id.

### 30. gamification_settings

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| learning_class_id | UUID | FK learning_classes |
| is_enabled | BOOLEAN | Gamifikasi aktif |
| leaderboard_enabled | BOOLEAN | Leaderboard aktif |
| daily_xp_limit | INTEGER | Batas XP harian |
| point_configuration | JSONB | Konfigurasi bobot poin |
| created_at | TIMESTAMPTZ | Tanggal dibuat |
| updated_at | TIMESTAMPTZ | Tanggal diperbarui |

Unique:
- learning_class_id.

## 7.6 Tabel Sobat Project

### 31. case_studies

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| title | VARCHAR | Judul studi kasus |
| description | TEXT | Deskripsi |
| subject_id | UUID | FK subjects |
| grade_level | SMALLINT | 10, 11, 12 |
| industry_category | VARCHAR | Kategori industri |
| difficulty_level | TEXT | Enum 7.11 |
| source_type | TEXT | Enum 7.11 |
| attachment_url | TEXT | Lampiran |
| created_by | UUID | FK profiles |
| status | TEXT | Enum 7.11 |
| created_at | TIMESTAMPTZ | Tanggal dibuat |
| archived_at | TIMESTAMPTZ | Arsip, nullable |

### 32. projects

Projek milik satu kelas pembelajaran. `teacher_id` adalah guru pembuat/penanggung jawab projek, bukan guru pembimbing tim (lihat 6.4.5).

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| case_study_id | UUID | FK case_studies, nullable |
| learning_class_id | UUID | FK learning_classes |
| title | VARCHAR | Judul projek |
| description | TEXT | Deskripsi |
| objectives | TEXT | Tujuan |
| teacher_id | UUID | FK teachers, pembuat/penanggung jawab |
| start_date | DATE | Tanggal mulai |
| deadline | DATE | Deadline |
| status | TEXT | Enum 7.11 |
| created_at | TIMESTAMPTZ | Tanggal dibuat |
| archived_at | TIMESTAMPTZ | Arsip, nullable |

### 33. project_teams

Tim pengerja projek. Setiap tim memiliki satu guru pembimbing utama.

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| project_id | UUID | FK projects |
| team_name | VARCHAR | Nama tim |
| supervisor_teacher_id | UUID | FK teachers, pembimbing utama |
| created_at | TIMESTAMPTZ | Tanggal dibuat |

Unique:
- project_id + team_name.

### 34. team_members

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| team_id | UUID | FK project_teams |
| student_id | UUID | FK students |
| member_role | TEXT | Enum 7.11 |
| joined_at | TIMESTAMPTZ | Tanggal bergabung |

Unique:
- team_id + student_id.

### 35. milestones

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| project_id | UUID | FK projects |
| title | VARCHAR | Nama milestone |
| description | TEXT | Deskripsi |
| stage_number | INTEGER | Tahap 1–6 |
| deadline | DATE | Deadline |
| status | TEXT | Enum 7.11 |
| created_at | TIMESTAMPTZ | Tanggal dibuat |

Unique:
- project_id + stage_number.

### 36. milestone_submissions

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| milestone_id | UUID | FK milestones |
| team_id | UUID | FK project_teams |
| submitted_by | UUID | FK profiles |
| file_url | TEXT | File bukti |
| evidence_url | TEXT | URL bukti |
| status | TEXT | Enum 7.11 |
| feedback | TEXT | Feedback guru |
| reviewed_by | UUID | FK profiles |
| reviewed_at | TIMESTAMPTZ | Waktu review |
| submitted_at | TIMESTAMPTZ | Waktu pengumpulan |

Aturan:
- Status `revision` wajib disertai `feedback`.
- Status `approved` wajib disertai `reviewed_by` dan `reviewed_at`.

### 37. rubrics

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| project_id | UUID | FK projects |
| rubric_name | VARCHAR | Nama rubrik |
| criteria | JSONB | Daftar kriteria dan deskriptor |
| max_score | NUMERIC | Skor maksimum |
| created_at | TIMESTAMPTZ | Tanggal dibuat |

### 38. rubric_scores

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| rubric_id | UUID | FK rubrics |
| team_id | UUID | FK project_teams, nullable |
| student_id | UUID | FK students, nullable |
| score | NUMERIC | Skor |
| feedback | TEXT | Feedback |
| assessed_by | UUID | FK profiles |
| assessed_at | TIMESTAMPTZ | Waktu penilaian |

Aturan:
- Minimal salah satu dari `team_id` atau `student_id` terisi.
- Penilaian kelompok mengisi `team_id`; penilaian individu mengisi `team_id` dan `student_id`.
- `score` tidak boleh melebihi `rubrics.max_score`.

### 39. portfolios

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| student_id | UUID | FK students |
| project_id | UUID | FK projects, nullable |
| title | VARCHAR | Judul portofolio |
| description | TEXT | Deskripsi |
| repository_url | TEXT | URL repositori |
| demo_url | TEXT | URL demo |
| attachment_url | TEXT | Lampiran |
| created_at | TIMESTAMPTZ | Tanggal dibuat |

## 7.7 Tabel Sobat Industry

### 40. industry_partners

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| company_name | VARCHAR | Nama mitra |
| description | TEXT | Deskripsi |
| address | TEXT | Alamat |
| contact_information | TEXT | Kontak |
| logo_url | TEXT | Logo |
| status | TEXT | Enum 7.11 |
| created_at | TIMESTAMPTZ | Tanggal dibuat |

### 41. industry_events

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| partner_id | UUID | FK industry_partners, nullable |
| title | VARCHAR | Judul kegiatan |
| description | TEXT | Deskripsi |
| event_type | TEXT | Enum 7.11 |
| event_date | DATE | Tanggal kegiatan |
| start_time | TIME | Waktu mulai |
| end_time | TIME | Waktu selesai |
| quota | INTEGER | Kuota peserta |
| meeting_url | TEXT | Tautan siaran langsung |
| recording_url | TEXT | Rekaman |
| created_by | UUID | FK profiles |
| status | TEXT | Enum 7.11 |
| created_at | TIMESTAMPTZ | Tanggal dibuat |
| archived_at | TIMESTAMPTZ | Arsip, nullable |

### 42. event_registrations

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| event_id | UUID | FK industry_events |
| student_id | UUID | FK students |
| registration_status | TEXT | Enum 7.11 |
| attendance_status | TEXT | Enum 7.11 |
| attendance_time | TIMESTAMPTZ | Waktu kehadiran |
| qr_token | VARCHAR | Token QR kehadiran |
| created_at | TIMESTAMPTZ | Tanggal dibuat |

Unique:
- event_id + student_id.
- qr_token.

Aturan:
- `qr_token` dibuat per registrasi, sekali pakai, dan kedaluwarsa saat `industry_events` selesai.
- Pendaftaran ditolak bila jumlah peserta aktif sudah mencapai `quota`.

### 43. industry_case_studies

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| partner_id | UUID | FK industry_partners |
| case_study_id | UUID | FK case_studies |
| approval_status | TEXT | Enum 7.11 |
| anonymization_status | TEXT | Enum 7.11 |
| created_at | TIMESTAMPTZ | Tanggal dibuat |

Unique:
- partner_id + case_study_id.

## 7.8 Tabel Sobat Mentor

Data mentor didefinisikan sekali pada tabel `mentors` (7.2 #5) dan tidak duplikat di bagian ini.

### 43A. mentor_assignments

Menentukan siswa atau tim yang menjadi tanggung jawab seorang mentor. Tanpa baris aktif pada tabel ini, mentor tidak boleh mengakses data siswa/tim (lihat 9.9).

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| mentor_id | UUID | FK mentors |
| student_id | UUID | FK students, nullable |
| project_team_id | UUID | FK project_teams, nullable |
| assigned_by | UUID | FK profiles, Admin/Guru pemberi penugasan |
| assigned_at | TIMESTAMPTZ | Waktu penugasan |
| ended_at | TIMESTAMPTZ | Waktu penugasan berakhir |
| status | TEXT | Status penugasan |

Aturan:
- Minimal salah satu dari `student_id` atau `project_team_id` terisi.
- Bila keduanya terisi, penugasan berlaku pada siswa tersebut di dalam tim tersebut.
- Kombinasi `mentor_id` + `student_id` + `project_team_id` harus unik selama `status = active`.
- Penugasan hanya dapat dibuat oleh Admin atau guru pembimbing terkait.

### 44. mentor_sessions

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| mentor_id | UUID | FK mentors |
| student_id | UUID | FK students |
| project_id | UUID | FK projects, nullable |
| mentor_assignment_id | UUID | FK mentor_assignments |
| topic | VARCHAR | Topik sesi |
| description | TEXT | Deskripsi |
| session_date | DATE | Tanggal sesi |
| start_time | TIME | Waktu mulai |
| end_time | TIME | Waktu selesai |
| meeting_url | TEXT | Tautan sesi |
| status | TEXT | Enum 7.11 |
| created_at | TIMESTAMPTZ | Tanggal dibuat |

Aturan:
- `mentor_assignment_id` wajib menunjuk penugasan aktif yang mencakup `student_id`.
- Sesi tidak boleh dibuat bila mentor tidak memiliki penugasan aktif untuk siswa tersebut.

### 45. mentor_notes

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| session_id | UUID | FK mentor_sessions |
| mentor_id | UUID | FK mentors |
| notes | TEXT | Catatan sesi |
| follow_up | TEXT | Tindak lanjut |
| created_at | TIMESTAMPTZ | Tanggal dibuat |

### 46. qa_threads

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| student_id | UUID | FK students |
| mentor_id | UUID | FK mentors |
| subject_id | UUID | FK subjects, nullable |
| project_id | UUID | FK projects, nullable |
| title | VARCHAR | Judul pertanyaan |
| description | TEXT | Isi pertanyaan |
| status | TEXT | Enum 7.11 |
| created_at | TIMESTAMPTZ | Tanggal dibuat |
| updated_at | TIMESTAMPTZ | Tanggal diperbarui |

### 47. qa_posts

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| thread_id | UUID | FK qa_threads |
| sender_id | UUID | FK profiles |
| message | TEXT | Pesan |
| attachment_url | TEXT | Lampiran |
| created_at | TIMESTAMPTZ | Tanggal dibuat |

## 7.9 Tabel Akademik dan Layanan Bersama

### 47A. grading_configurations

Menyimpan bobot komponen dan batas kelulusan untuk perhitungan nilai rapor. Nilai rapor tidak dihitung dari XP.

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| scope_type | TEXT | department, subject, atau academic_year |
| scope_id | UUID | FK sesuai `scope_type` |
| assignment_weight | NUMERIC | Bobot komponen tugas (persen) |
| exam_weight | NUMERIC | Bobot komponen ujian (persen) |
| practical_weight | NUMERIC | Bobot komponen praktik (persen) |
| passing_score | NUMERIC | Nilai minimum kelulusan (0–100) |
| is_active | BOOLEAN | Status konfigurasi |
| created_by | UUID | FK profiles |
| created_at | TIMESTAMPTZ | Tanggal dibuat |
| updated_at | TIMESTAMPTZ | Tanggal diperbarui |

Aturan:
- `assignment_weight + exam_weight + practical_weight` wajib sama dengan 100.
- Hanya satu konfigurasi aktif per kombinasi `scope_type` + `scope_id`.
- Bila tidak ada konfigurasi aktif, sistem memakai bobot default sekolah yang ditetapkan Admin.
- Perubahan konfigurasi hanya berlaku untuk perhitungan berikutnya dan tidak mengubah nilai yang sudah `locked`.

### 48. academic_grades

Menyimpan nilai rapor atau nilai akademik.

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| student_id | UUID | FK students |
| teaching_assignment_id | UUID | FK teaching_assignments |
| semester_id | UUID | FK semesters |
| assignment_score | NUMERIC | Nilai komponen tugas |
| exam_score | NUMERIC | Nilai komponen ujian |
| practical_score | NUMERIC | Nilai komponen praktik |
| final_score | NUMERIC | Nilai akhir terhitung |
| grade_status | TEXT | Enum 7.11 |
| entered_by | UUID | FK profiles |
| locked_at | TIMESTAMPTZ | Waktu finalisasi, nullable |
| created_at | TIMESTAMPTZ | Tanggal dibuat |

Unique:
- student_id + teaching_assignment_id + semester_id.

Rumus `final_score`:

```
final_score = (assignment_score * assignment_weight
             + exam_score * exam_weight
             + practical_score * practical_weight) / 100
```

- Bobot diambil dari `grading_configurations` aktif sesuai prioritas scope: subject → department → academic_year.
- `final_score` dibulatkan ke dua desimal dan dibatasi maksimum 100.
- `assignment_score` merupakan agregat nilai `submissions` bertipe `lkpd`/`assignment`; `exam_score` merupakan agregat nilai `quiz_attempts` untuk pretest, posttest, quiz, dan exam; `practical_score` berasal dari penilaian praktik/projek.
- Status `locked` mencegah perubahan setelah nilai rapor difinalkan.

### 49. announcements

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| title | VARCHAR | Judul |
| content | TEXT | Isi pengumuman |
| target_role | TEXT | Enum 7.11 (`all` untuk semua role) |
| classroom_id | UUID | FK classrooms, nullable |
| created_by | UUID | FK profiles |
| published_at | TIMESTAMPTZ | Waktu terbit, nullable |
| created_at | TIMESTAMPTZ | Tanggal dibuat |

Aturan:
- Bila `classroom_id` null dan `target_role = all`, pengumuman tampil untuk semua pengguna aktif.
- Pengumuman hanya terlihat oleh pengguna setelah `published_at` terisi.

### 50. academic_events

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| title | VARCHAR | Judul kegiatan |
| description | TEXT | Deskripsi |
| event_category | TEXT | Enum 7.11 |
| start_date | DATE | Tanggal mulai |
| end_date | DATE | Tanggal selesai |
| created_by | UUID | FK profiles |
| created_at | TIMESTAMPTZ | Tanggal dibuat |

Aturan:
- `end_date` tidak boleh lebih awal dari `start_date`.

### 51. class_schedules

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| teaching_assignment_id | UUID | FK teaching_assignments |
| day | SMALLINT | 1 = Senin … 6 = Sabtu |
| start_time | TIME | Waktu mulai |
| end_time | TIME | Waktu selesai |
| room | VARCHAR | Ruang |
| created_at | TIMESTAMPTZ | Tanggal dibuat |

Unique:
- teaching_assignment_id + day + start_time.

Aturan:
- `end_time` harus lebih besar dari `start_time`.
- Jadwal pada kelas dan hari yang sama tidak boleh tumpang tindih.

### 52. notifications

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| recipient_id | UUID | FK profiles |
| title | VARCHAR | Judul |
| message | TEXT | Pesan |
| notification_type | TEXT | Enum 7.11 |
| reference_id | UUID | Referensi objek terkait, nullable |
| is_read | BOOLEAN | Status baca |
| created_at | TIMESTAMPTZ | Tanggal dibuat |

Aturan:
- Notifikasi hanya dapat dibuat oleh proses server dan hanya dibaca/ditandai oleh `recipient_id`.

### 53. activity_logs

Menjadi sumber data Analytics.

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| user_id | UUID | FK profiles |
| program | TEXT | Enum 7.11 |
| action | VARCHAR | Nama aksi |
| reference_id | UUID | Objek terkait, nullable |
| metadata | JSONB | Data tambahan |
| created_at | TIMESTAMPTZ | Tanggal dibuat |

Aturan:
- Bersifat append-only; tidak ada update atau delete oleh pengguna.
- Analytics hanya membaca melalui views (7.10).

### 54. audit_logs

Mencatat perubahan data penting.

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | PK |
| user_id | UUID | FK profiles, nullable untuk proses sistem |
| table_name | VARCHAR | Nama tabel |
| record_id | UUID | ID baris yang berubah |
| action | TEXT | Enum 7.11 |
| old_data | JSONB | Data sebelum perubahan |
| new_data | JSONB | Data sesudah perubahan |
| created_at | TIMESTAMPTZ | Tanggal dibuat |

Aturan:
- Ditulis otomatis melalui trigger database.
- Bersifat append-only; tidak ada update atau delete.

## 7.10 Database Views untuk Analytics

Analytics tidak perlu membuat tabel transaksi khusus.

Gunakan PostgreSQL Views atau Materialized Views jika diperlukan.

View yang disarankan:

1. v_student_learning_progress.
2. v_class_learning_progress.
3. v_subject_statistics.
4. v_student_grade_summary.
5. v_teacher_class_summary.
6. v_project_progress.
7. v_industry_participation.
8. v_mentor_activity.
9. v_program_analytics.

Data ditampilkan sesuai hak akses pengguna.

## 7.11 Kamus Status dan Enum

Seluruh kolom status bertipe `TEXT` wajib memakai salah satu nilai berikut. Nilai divalidasi oleh constraint database atau validasi aplikasi, bukan hanya oleh tampilan.

| Tabel / Kolom | Nilai yang diizinkan |
|---|---|
| profiles.role | admin, kajur, teacher, student, external_mentor |
| profiles.account_status | pending, active, suspended, rejected |
| students.student_status | active, inactive, graduated, transferred |
| teachers.teacher_status | active, inactive |
| mentors.mentor_type | internal, external |
| mentors.availability_status | available, busy, inactive |
| mentors.verification_status | pending, verified, rejected |
| subjects.grade_level, classrooms.grade_level | 10 (X), 11 (XI), 12 (XII) |
| classrooms.status | active, inactive |
| class_members.status, learning_class_members.status | active, inactive |
| teaching_assignments.assignment_status | active, inactive |
| learning_classes.status | draft, active, archived |
| modules.phase | before_lab, after_lab, independent |
| materials.type | pdf, docx, ppt, youtube |
| questions.question_type | multiple_choice, multiple_answer, true_false, short_answer, essay |
| questions.difficulty_level | easy, medium, hard |
| questions.media_type | image, video, link |
| assessments.type | pretest, posttest, quiz, lkpd, assignment, exam |
| assessments.status | draft, published, closed |
| submissions.status | draft, submitted, graded |
| quiz_attempts.status | in_progress, completed, expired |
| case_studies.status | draft, published, archived |
| case_studies.source_type | internal, industry, community, competition, other |
| case_studies.difficulty_level | easy, medium, hard |
| projects.status | planning, active, completed, archived |
| team_members.member_role | analyst, programmer, tester, documenter |
| milestones.status, milestone_submissions.status | not_started, in_progress, waiting_review, revision, approved |
| industry_events.event_type | webinar, tour, workshop, bootcamp, other |
| industry_events.status | draft, published, completed, cancelled |
| industry_partners.status | active, inactive, archived |
| industry_case_studies.approval_status | pending, approved, rejected |
| industry_case_studies.anonymization_status | pending, anonymized, not_required |
| event_registrations.registration_status | registered, confirmed, cancelled |
| event_registrations.attendance_status | absent, present |
| mentor_assignments.status | active, inactive |
| mentor_sessions.status | requested, approved, rejected, completed, cancelled |
| qa_threads.status | open, in_progress, closed |
| academic_grades.grade_status | draft, confirmed, locked |
| grading_configurations.scope_type | department, subject, academic_year |
| announcements.target_role | all, admin, kajur, teacher, student, external_mentor |
| academic_events.event_category | academic, exam, holiday, activity, other |
| notifications.notification_type | info, assignment, deadline, grade, system |
| activity_logs.program | learn, play, project, industry, mentor, analytics, siakad |
| audit_logs.action | insert, update, delete |

Aturan arsip:

- Tabel `subjects`, `classrooms`, `learning_classes`, `modules`, `case_studies`, `projects`, dan `industry_events` memiliki kolom `archived_at` (TIMESTAMPTZ, nullable).
- Baris dengan `archived_at` tidak null dianggap tidak aktif dan tetap disimpan sebagai riwayat sesuai 9.2.5.
- Status `archived` pada `learning_classes`, `case_studies`, dan `projects` wajib dibarengi pengisian `archived_at`.

---

# BAB 8. RELASI DATABASE DAN ERD

## 8.1 Relasi Master Data

- departments memiliki banyak subjects.
- departments memiliki banyak classrooms.
- academic_years memiliki banyak semesters.
- academic_years memiliki banyak classrooms.
- classrooms memiliki banyak class_members.
- students memiliki banyak class_members.
- teachers memiliki banyak teaching_assignments.
- subjects memiliki banyak teaching_assignments.
- classrooms memiliki banyak teaching_assignments.
- teaching_assignments dapat memiliki banyak learning_classes.

## 8.2 Relasi Sobat Learn

- learning_classes memiliki banyak modules.
- modules memiliki banyak materials.
- modules memiliki banyak assessments.
- modules memiliki banyak module_progress.
- assessments memiliki banyak submissions.
- students memiliki banyak submissions.

## 8.3 Relasi Sobat Play

- subjects memiliki banyak questions.
- modules memiliki banyak questions.
- questions memiliki banyak question_options.
- assessments memiliki banyak questions melalui assessment_questions.
- assessments memiliki banyak quiz_attempts.
- quiz_attempts memiliki banyak quiz_answers.
- students memiliki banyak xp_logs.
- students memiliki banyak user_badges.

## 8.4 Relasi Sobat Project

- case_studies dapat digunakan dalam banyak projects.
- projects memiliki banyak project_teams.
- project_teams memiliki banyak team_members.
- projects memiliki banyak milestones.
- milestones memiliki banyak milestone_submissions.
- projects memiliki banyak rubrics.
- projects memiliki banyak portfolios.

## 8.5 Relasi Sobat Industry

- industry_events memiliki banyak event_registrations.
- students memiliki banyak event_registrations.
- case_studies dapat dihubungkan dengan industry_partners.

## 8.6 Relasi Sobat Mentor

- mentors memiliki banyak mentor_assignments.
- mentors memiliki banyak mentor_sessions.
- students memiliki banyak mentor_assignments.
- project_teams memiliki banyak mentor_assignments.
- students memiliki banyak mentor_sessions.
- mentor_sessions memiliki banyak mentor_notes.
- qa_threads memiliki banyak qa_posts.

---

# BAB 9. BUSINESS RULES

## 9.1 Pengguna

1. Setiap pengguna memiliki satu akun autentikasi.
2. Setiap akun memiliki satu role utama.
3. Role tidak dapat diubah oleh pengguna sendiri.
4. Admin bertanggung jawab atas verifikasi akun tertentu.
5. Mentor eksternal harus diverifikasi.

## 9.2 Data Akademik

1. FUSION pada tahap awal hanya mengelola Program Keahlian RPL.
2. Mata pelajaran dikelompokkan berdasarkan kelas X, XI, XII.
3. Mata pelajaran disimpan sebagai master data.
4. Setiap kelas akademik terhubung dengan tahun ajaran.
5. Data akademik lama tetap tersimpan sebagai riwayat.

## 9.3 Kelas Pembelajaran

1. Admin mengelola kelas akademik resmi.
2. Guru dapat membuat kelas pembelajaran.
3. Kelas pembelajaran harus terhubung dengan teaching_assignments.
4. Guru hanya dapat membuat kelas berdasarkan mata pelajaran yang diampu.
5. Daftar siswa dapat diambil dari kelas akademik.
6. Guru tidak dapat mengubah data master siswa.
7. Siswa hanya dapat mengakses kelas pembelajaran yang diikutinya.

## 9.4 Pembelajaran

1. Mata pelajaran memiliki banyak bab.
2. Bab memiliki banyak materi.
3. Bab dapat memiliki assessment.
4. Siswa hanya dapat melihat bab yang dipublikasikan.
5. Kuis bab hanya terbuka setelah bab ditandai selesai.
6. Progress harus tersimpan per bab.
7. Submission tidak dapat diubah setelah deadline tanpa izin guru, yang dinyatakan dengan `deadline_override_until` pada `submissions` (lihat 7.4 #20).

## 9.5 Penilaian

1. Nilai pembelajaran dan nilai rapor disimpan terpisah.
2. Nilai maksimum akademik adalah 100.
3. XP tidak memengaruhi nilai rapor.
4. Nilai assessment menjadi sumber rekapitulasi pembelajaran.
5. Nilai rapor dikonfirmasi guru sesuai kebijakan sekolah.
6. `final_score` dihitung dari bobot komponen pada `grading_configurations` aktif (lihat 7.9 #47A).
7. Perubahan nilai harus tercatat dalam audit log.
8. Status lulus kuis ditentukan oleh `passing_score` pada `assessments` (lihat 7.4 #19).
9. Jalur penyimpanan nilai mengikuti jenis assessment (lihat 7.5 #23B): tipe otomatis melalui `quiz_attempts`, tipe submission melalui `submissions`.
10. Soal assessment diambil dari bank soal melalui `assessment_questions`; soal tidak disalin ulang.

## 9.6 Gamifikasi

1. Poin hanya diberikan oleh proses server.
2. Aktivitas yang sama tidak boleh menghasilkan poin berulang; dijamin oleh constraint unik `xp_logs` (student_id + source_type + reference_id).
3. Aktivitas berulang harian wajib memakai `reference_id` berisi periode pada `event_date` (lihat 7.5 #26).
4. Batas poin harian dihitung dari total poin positif per `event_date`.
5. Pengurangan XP dicatat sebagai baris baru bernilai negatif; `xp_logs` bersifat append-only.
6. Leaderboard dapat dimatikan.
7. Nama siswa hanya ditampilkan jika siswa mengizinkan.
8. XP digunakan untuk motivasi belajar.

## 9.7 Project

1. Satu projek dapat memiliki banyak tim.
2. Setiap tim memiliki tepat satu guru pembimbing utama (`project_teams.supervisor_teacher_id`).
3. `projects.teacher_id` adalah guru pembuat/penanggung jawab projek, bukan pembimbing tim.
4. Satu tim dapat memiliki banyak siswa.
5. Satu projek memiliki banyak milestone.
6. Setiap milestone mempunyai status.
7. Penilaian dapat dilakukan secara individu dan kelompok.
8. Guru pembimbing tim hanya dapat menilai tim yang dibimbingnya; guru pembuat projek dapat melihat seluruh tim dalam projek tersebut.

## 9.8 Industry

1. Pendaftaran kegiatan mengikuti kuota.
2. Satu siswa hanya mendapatkan poin kehadiran satu kali per kegiatan.
3. Kehadiran diverifikasi menggunakan QR.
4. Data industri rahasia harus dianonimkan.

## 9.9 Mentor

1. Mentor eksternal wajib diverifikasi Admin.
2. Mentor hanya dapat melihat siswa atau tim yang ditugaskan.
3. Penugasan mentor dinyatakan melalui `mentor_assignments` dengan `status = active`; tanpa penugasan aktif, akses mentor ditolak oleh RLS.
4. Jadwal konsultasi tidak boleh bentrok.
5. Catatan bimbingan disimpan sebagai riwayat.
6. Guru pembimbing dapat mengakses riwayat sesuai kewenangan.

---

# BAB 10. SECURITY DAN NON-FUNCTIONAL REQUIREMENTS

## 10.1 Authentication

- Supabase Auth.
- Email dan password.
- Reset password.
- Validasi akun.
- Role-based access.

## 10.2 Row Level Security

Seluruh tabel yang memuat data pengguna harus menerapkan RLS.

Aturan dasar:

- Admin dapat mengakses data sesuai kewenangan administrasi.
- Kajur dapat melihat data lintas kelas dalam program RPL.
- Guru hanya dapat mengakses kelas dan mata pelajaran yang ditugaskan.
- Siswa hanya dapat mengakses data pribadi dan kelas yang diikuti.
- Mentor eksternal hanya dapat mengakses sesi dan siswa yang ditugaskan.

RLS harus diterapkan pada database, bukan hanya pembatasan tampilan frontend.

### 10.2.1 Matriks Kebijakan RLS

Keterangan: `CRUD` = penuh; `R` = baca; `R*` = baca terbatas; `C/R*` = buat dan baca milik sendiri; `—` = tanpa akses; `S` = hanya proses server (service role).

| Tabel | Admin | Kajur | Guru | Siswa | Mentor |
|---|---|---|---|---|---|
| profiles | CRUD | R | R* | R sendiri | R sendiri |
| students | CRUD | R | R* | R sendiri | R* |
| teachers | CRUD | R | R sendiri | — | — |
| department_managers | CRUD | R | — | — | — |
| mentors | CRUD | R | R | — | R sendiri |
| departments, academic_years, semesters | CRUD | R | R | R | R |
| subjects, subject_prerequisites | CRUD | R | R | R | R |
| classrooms, class_members | CRUD | R | R* | R* | R* |
| teaching_assignments | CRUD | R | R* | — | — |
| learning_classes, learning_class_members | CRUD | R | CRUD* | R* | R* |
| modules, materials | CRUD | R | CRUD* | R* | R* |
| module_progress | R | R | R* | C/R/U sendiri | R* |
| assessments, assessment_questions, questions, question_options | CRUD | R | CRUD* | R* | — |
| submissions | R | R | CRUD* | C/R/U sendiri | — |
| quiz_attempts, quiz_answers | R | R | R* | C/R/U sendiri | — |
| xp_logs | R | R | R* | R sendiri | — |
| levels, badges | CRUD | R | R | R | R |
| user_badges | R | R | R* | R sendiri | — |
| gamification_settings | CRUD | R | CRUD* | R* | — |
| case_studies | CRUD | CRUD | R/C* | R | R |
| projects | CRUD | R | CRUD* | R* | R* |
| project_teams | CRUD | R | CRUD* | R* | R* |
| team_members | CRUD | R | CRUD* | R* | R* |
| milestones | CRUD | R | CRUD* | R* | R* |
| milestone_submissions | R | R | CRUD* | C/R/U* | R* |
| rubrics, rubric_scores | R | R | CRUD* | R sendiri | R* |
| portfolios | R | R | R* | CRUD sendiri | R* |
| industry_partners | CRUD | CRUD | R | R | R |
| industry_events | CRUD | CRUD | CRUD* | R | R |
| event_registrations | R | R | R* | C/R sendiri | — |
| industry_case_studies | CRUD | CRUD | R | R | R |
| mentor_assignments | CRUD | R | CRUD* | R sendiri | R sendiri |
| mentor_sessions, mentor_notes | R | R | R* | R sendiri | CRUD sendiri |
| qa_threads, qa_posts | R | R | R* | CRUD sendiri | CRUD* |
| academic_grades | R | R | CRUD* | R sendiri | — |
| grading_configurations | CRUD | R | R | — | — |
| announcements | CRUD | R | R | R* | R* |
| academic_events, class_schedules | CRUD | R | R* | R* | R* |
| notifications | R | R | R sendiri | R/U sendiri | R/U sendiri |
| activity_logs | R | R | — | — | — |
| audit_logs | R | — | — | — | — |

Catatan penerapan:

- `*` berarti dibatasi pada kelas, mata pelajaran, tim, atau siswa yang menjadi kewenangan pengguna melalui `teaching_assignments`, `learning_class_members`, `project_teams.supervisor_teacher_id`, atau `mentor_assignments`.
- Penulisan `xp_logs`, `notifications`, `activity_logs`, dan `audit_logs` dilakukan proses server (`S`); klien tidak memiliki izin tulis langsung.
- `activity_logs` dan `audit_logs` bersifat append-only tanpa UPDATE/DELETE.
- Kebijakan RLS menggunakan helper `SECURITY DEFINER` untuk menghindari rekursi antar tabel (contoh: relasi `classrooms` ↔ `class_members`).
- Storage bucket materi dan avatar menerapkan kebijakan terpisah yang mengikuti kepemilikan kelas dan profil.

## 10.3 Performance

- Target pemuatan halaman utama kurang dari 3 detik pada kondisi jaringan yang memadai.
- Mendukung 70–110 siswa aktif.
- Mengantisipasi lonjakan saat ujian serentak.
- Menggunakan pagination.
- Mengoptimalkan query.
- Menggunakan indeks database.

## 10.4 Code Playground

- Kode siswa harus dieksekusi pada lingkungan terisolasi.
- Tidak boleh memberikan akses langsung ke database atau server aplikasi.
- Preview HTML, CSS, JavaScript menggunakan iframe sandbox.
- Tidak menjalankan kode tidak tepercaya pada server utama.

## 10.5 Accessibility

- Kontras warna mengikuti WCAG AA.
- Ukuran teks mudah dibaca.
- Navigasi konsisten.
- Responsif untuk desktop, tablet, dan mobile.

---

# BAB 11. ROADMAP PENGEMBANGAN

Pengembangan dilakukan secara bertahap. Penomoran Phase 1–6 pada bab ini menjadi acuan tunggal seluruh dokumen.

## PHASE 1 – CORE SYSTEM

Prioritas utama:

- Landing Page.
- Login dan Register.
- Role pengguna.
- Dashboard Admin.
- Dashboard Guru.
- Dashboard Siswa.
- Dashboard Kajur.
- Profil.
- Master data RPL.
- Master data mata pelajaran.
- Kelas akademik.
- Penugasan guru.
- Kelas pembelajaran.
- Tahun ajaran.
- Semester.
- Jadwal pelajaran.

## PHASE 2 – SOBAT LEARN

- Peta mata pelajaran.
- Prasyarat mata pelajaran.
- Bab pembelajaran.
- Materi.
- Publish/unpublish.
- Progress per bab.
- Assessment.
- Submission.
- Penilaian.
- QR learning.
- Code playground HTML, CSS, JavaScript.
- Jadwal blok laboratorium.
- Mode sebelum lab, setelah lab, mandiri.

## PHASE 3 – SOBAT PLAY DAN ANALYTICS DASAR

- Bank soal.
- Kuis bab otomatis.
- Ujian terjadwal.
- XP.
- Level.
- Lencana.
- Pengaturan gamifikasi.
- Dashboard siswa.
- Dashboard kelas.
- Statistik.
- Ekspor laporan.

## PHASE 4 – SOBAT PROJECT

- Bank studi kasus.
- Pembuatan projek.
- Pembentukan tim.
- Pembagian peran.
- Milestone.
- Rubrik.
- Penilaian.
- Portofolio.

## PHASE 5 – SOBAT MENTOR DAN INDUSTRY

- Direktori mentor.
- Verifikasi mentor.
- Penugasan mentor ke siswa atau tim.
- Jadwal konsultasi.
- Ruang bimbingan.
- Catatan mentor.
- Kalender webinar.
- Tour.
- Pendaftaran kegiatan.
- Kehadiran QR.
- Bank studi kasus industri.

## PHASE 6 – PENGEMBANGAN LANJUTAN

Sub-fase 6.1:
- Playground Python, C++, SQL.
- Tantangan koding.
- Peringatan dini.
- PKL dan logbook.
- Peer review.
- Salin kursus ke tahun ajaran berikutnya.

Sub-fase 6.2:
- Leaderboard lanjutan.
- Misi dan streak.
- Kuis langsung.
- Profil publik.
- Integrasi GitHub.
- Unduh materi offline.
- Perbandingan antarangkatan.

---

# BAB 12. KRITERIA KEBERHASILAN

FUSION dinyatakan berhasil memenuhi kebutuhan pengembangan awal (Phase 1 dan Phase 2) apabila:

1. Pengguna dapat login berdasarkan role.
2. Admin dapat mengelola data pengguna.
3. Sistem dapat menyimpan tujuh mata pelajaran RPL.
4. Mata pelajaran dapat dikelompokkan berdasarkan kelas X, XI, XII.
5. Sistem dapat mengelola relasi prasyarat.
6. Admin dapat membuat kelas akademik.
7. Admin dapat menetapkan penugasan guru.
8. Guru dapat membuat kelas pembelajaran.
9. Guru dapat membuat bab dan materi.
10. Siswa dapat mengakses materi.
11. Siswa dapat menandai bab selesai.
12. Progress tersimpan di database.
13. Guru dapat membuat assessment.
14. Siswa dapat mengumpulkan tugas.
15. Guru dapat memberikan nilai dan feedback.
16. Nilai pembelajaran dan nilai rapor tersimpan terpisah.
17. Dashboard menampilkan data berdasarkan role.
18. Sistem menerapkan RLS.
19. Seluruh data menggunakan identitas pengguna yang konsisten.
20. Sistem dapat digunakan melalui desktop dan mobile.

Kriteria 1–12 dan 17–20 menjadi target Phase 1 (Core System). Kriteria 13–16 menjadi target Phase 2 (Sobat Learn).

---

# BAB 13. KEPUTUSAN TEKNIS WAJIB SEBELUM IMPLEMENTASI

Keputusan berikut menjadi pedoman seluruh tim pengembang.

## 13.1 Master Data

- Siswa dan guru menggunakan satu sumber data.
- Tidak membuat tabel siswa dan guru terpisah untuk setiap SOBAT.
- Mata pelajaran RPL disimpan dalam tabel subjects.
- Kelas akademik disimpan dalam tabel classrooms.
- Kelas pembelajaran disimpan dalam tabel learning_classes.

## 13.2 Pembuatan Kelas

- Admin membuat kelas akademik.
- Admin menetapkan penugasan guru.
- Guru membuat kelas pembelajaran berdasarkan penugasan.
- Daftar siswa diambil dari kelas akademik.
- Guru tidak mengubah master data akademik.

## 13.3 Pengelolaan Nilai

- Nilai assessment bertipe `pretest`, `posttest`, `quiz`, dan `exam` disimpan melalui `quiz_attempts` dan `quiz_answers`.
- Nilai assessment bertipe `lkpd` dan `assignment` disimpan di `submissions`.
- Satu assessment hanya memakai satu jalur penyimpanan nilai sesuai 7.5 #23B.
- Nilai rapor disimpan di academic_grades.
- Rekapitulasi dilakukan berdasarkan `grading_configurations` (lihat 7.9 #47A).
- XP tidak masuk perhitungan nilai rapor.

## 13.4 Struktur SOBAT

Lima program pembelajaran utama:
- Learn.
- Play.
- Project.
- Industry.
- Mentor.

Analytics menjadi pusat monitoring yang mengambil data dari seluruh program.

## 13.5 Implementasi Bertahap

Seluruh struktur database dirancang untuk mendukung semua program sejak awal, tetapi fitur dikembangkan sesuai prioritas roadmap.

---

# BAB 14. PENUTUP

FUSION RPL Edition merupakan platform pembelajaran dan manajemen akademik yang dirancang khusus untuk mendukung Program Keahlian Rekayasa Perangkat Lunak.

Dengan menggabungkan Siakad, Sobat Learn, Sobat Play, Sobat Project, Sobat Industry, Sobat Mentor, dan Sobat Analytics, FUSION diharapkan dapat menciptakan ekosistem pembelajaran yang terintegrasi.

Sistem ini tidak hanya berfokus pada penyampaian materi, tetapi juga mendukung penguasaan kompetensi pemrograman, pembelajaran berbasis proyek, pengenalan industri, dan pendampingan siswa.

Pengembangan FUSION dilakukan secara bertahap dengan tetap mempertahankan satu sumber data akademik, satu sistem autentikasi, dan pembatasan akses berdasarkan role.

**FUSION menjadi ekosistem digital yang menghubungkan pembelajaran, kompetensi, proyek, industri, dan pendampingan dalam satu platform pendidikan RPL yang terintegrasi.**