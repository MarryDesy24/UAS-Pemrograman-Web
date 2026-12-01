import Link from 'next/link';

const academicMenus = [
  {
    title: 'Data Siswa',
    description: 'Kelola data siswa Program Keahlian RPL.',
    href: '/dashboard/siswa',
  },
  {
    title: 'Data Guru',
    description: 'Kelola data guru dan bidang keahliannya.',
    href: '/dashboard/guru',
  },
  {
    title: 'Data Kelas',
    description: 'Kelola kelas akademik resmi per tahun ajaran.',
    href: '/dashboard/kelas',
  },
  {
    title: 'Mata Pelajaran RPL',
    description: 'Master mata pelajaran untuk seluruh program SOBAT.',
    href: '/dashboard/mata-pelajaran',
  },
  {
    title: 'Penugasan Guru',
    description: 'Penugasan guru pada mata pelajaran dan kelas.',
    href: '/dashboard/penugasan',
  },
  {
    title: 'Tahun Ajaran',
    description: 'Periode tahun ajaran aktif dan arsipnya.',
    comingSoon: true,
  },
  {
    title: 'Semester',
    description: 'Semester ganjil dan genap pada setiap tahun ajaran.',
    comingSoon: true,
  },
  {
    title: 'Jadwal Pelajaran',
    description: 'Jadwal mengajar dan belajar per kelas.',
    href: '/dashboard/jadwal',
  },
  {
    title: 'Kalender Akademik',
    description: 'Agenda akademik, ujian, dan libur sekolah.',
    href: '/dashboard/kalender',
  },
  {
    title: 'Nilai Akademik',
    description: 'Rekapitulasi nilai akademik siswa.',
    href: '/dashboard/nilai',
  },
];

export default function SiakadPage() {
  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-white">Siakad</h1>
        <p className="text-sm text-dark-400 mt-1">
          Sistem informasi akademik Program Keahlian Rekayasa Perangkat Lunak.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {academicMenus.map((menu) => {
          const content = (
            <>
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-base font-semibold text-white">{menu.title}</h2>
                {menu.comingSoon ? (
                  <span className="shrink-0 text-[10px] font-medium px-2 py-1 rounded-full bg-white/5 text-dark-400 border border-white/10">
                    Segera hadir
                  </span>
                ) : (
                  <svg className="w-5 h-5 shrink-0 text-dark-400 group-hover:text-blue-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                )}
              </div>
              <p className="text-sm text-dark-400 mt-2">{menu.description}</p>
            </>
          );

          if (menu.comingSoon || !menu.href) {
            return (
              <div key={menu.title} className="glass-card opacity-60">
                {content}
              </div>
            );
          }

          return (
            <Link key={menu.title} href={menu.href} className="glass-card-hover group block">
              {content}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
