import { UserRole } from './types';

export type SobatProgramLink = {
  name: string;
  href: string;
  description: string;
  roles?: UserRole[];
};

export type SobatProgram = {
  slug: string;
  name: string;
  description: string;
  color: string;
  roles: UserRole[];
  managed?: boolean;
  links: SobatProgramLink[];
};

const allRoles: UserRole[] = ['admin', 'kajur', 'guru', 'siswa', 'external_mentor'];
const withoutMentor: UserRole[] = ['admin', 'kajur', 'guru', 'siswa'];

export const sobatPrograms: SobatProgram[] = [
  {
    slug: 'learn',
    name: 'Sobat Learn',
    description: 'Mata pelajaran, bab, materi, dan assessment dalam satu kelas pembelajaran.',
    color: 'from-blue-500/20 to-blue-500/5 border-blue-500/30',
    roles: withoutMentor,
    links: [
      {
        name: 'Modul Ajar (Bab)',
        href: '/dashboard/modul-ajar',
        description: 'Susun bab pembelajaran dan urutkan materi di dalamnya.',
        roles: ['admin', 'kajur', 'guru'],
      },
      {
        name: 'Materi Pembelajaran',
        href: '/dashboard/materi',
        description: 'Baca materi dan tandai bab yang telah diselesaikan.',
      },
      {
        name: 'Assessment',
        href: '/dashboard/assessment',
        description: 'Kelola pretest, post-test, kuis, LKPD, dan tugas.',
        roles: ['admin', 'kajur', 'guru'],
      },
      {
        name: 'Tugas Siswa',
        href: '/dashboard/tugas',
        description: 'Lihat dan kumpulkan tugas serta kuis bab.',
        roles: ['siswa'],
      },
      {
        name: 'Penilaian',
        href: '/dashboard/penilaian',
        description: 'Periksa submission, beri nilai, dan feedback.',
        roles: ['guru'],
      },
      {
        name: 'Nilai',
        href: '/dashboard/nilai',
        description: 'Lihat nilai dan feedback dari guru.',
        roles: ['siswa'],
      },
      {
        name: 'Monitoring Materi',
        href: '/dashboard/monitoring/materi',
        description: 'Pantau materi pembelajaran lintas kelas.',
        roles: ['admin', 'kajur'],
      },
    ],
  },
  {
    slug: 'play',
    name: 'Sobat Play',
    description: 'Latihan interaktif lewat kuis, ujian, dan gamifikasi.',
    color: 'from-purple-500/20 to-purple-500/5 border-purple-500/30',
    roles: withoutMentor,
    links: [
      {
        name: 'Kuis & Ujian',
        href: '/dashboard/tugas',
        description: 'Kerjakan kuis bab dan ujian sesuai batas percobaan.',
        roles: ['siswa'],
      },
      {
        name: 'Bank Soal',
        href: '/dashboard/assessment',
        description: 'Susun soal, kuis bab, dan ujian terjadwal.',
        roles: ['admin', 'kajur', 'guru'],
      },
      {
        name: 'Progress Belajar',
        href: '/dashboard/progress',
        description: 'Pantau penyelesaian materi dan tugas.',
      },
      {
        name: 'Statistik',
        href: '/dashboard/statistik',
        description: 'Lihat ringkasan aktivitas dan capaian belajar.',
      },
    ],
  },
  {
    slug: 'project',
    name: 'Sobat Project',
    description: 'Projek berbasis studi kasus dengan enam tahap pengembangan.',
    color: 'from-emerald-500/20 to-emerald-500/5 border-emerald-500/30',
    roles: withoutMentor,
    managed: true,
    links: [],
  },
  {
    slug: 'industry',
    name: 'Sobat Industry',
    description: 'Webinar, tour, dan bank studi kasus dari mitra industri.',
    color: 'from-orange-500/20 to-orange-500/5 border-orange-500/30',
    roles: withoutMentor,
    links: [],
  },
  {
    slug: 'mentor',
    name: 'Sobat Mentor',
    description: 'Bimbingan bersama guru, dosen, dan praktisi industri.',
    color: 'from-pink-500/20 to-pink-500/5 border-pink-500/30',
    roles: allRoles,
    links: [],
  },
];

export function getSobatPrograms(role?: UserRole | null) {
  if (!role) return [];
  return sobatPrograms.filter((program) => program.roles.includes(role));
}

export function getSobatProgram(slug: string) {
  return sobatPrograms.find((program) => program.slug === slug);
}

export function getSobatLinks(program: SobatProgram, role: UserRole | null) {
  return program.links.filter(
    (link) => !link.roles || (role !== null && link.roles.includes(role))
  );
}
