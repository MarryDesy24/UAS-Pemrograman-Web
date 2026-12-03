'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getCurrentUser } from '@/lib/auth';
import { UserRole } from '@/lib/types';

type AcademicMenu = {
  title: string;
  description: string;
  href?: string;
  comingSoon?: boolean;
  roles: UserRole[];
};

const allRoles: UserRole[] = ['admin', 'kajur', 'guru', 'siswa', 'external_mentor'];
const withoutMentor: UserRole[] = ['admin', 'kajur', 'guru', 'siswa'];
const managementRoles: UserRole[] = ['admin', 'kajur'];
const adminOnly: UserRole[] = ['admin'];
const teacherRoles: UserRole[] = ['admin', 'guru'];
const studentOnly: UserRole[] = ['siswa'];

const academicMenus: AcademicMenu[] = [
  { title: 'Data Siswa', description: 'Kelola data siswa Program Keahlian RPL.', href: '/dashboard/siswa', roles: managementRoles },
  { title: 'Data Guru', description: 'Kelola data guru dan bidang keahliannya.', href: '/dashboard/guru', roles: adminOnly },
  { title: 'Data Kelas', description: 'Kelola kelas akademik resmi per tahun ajaran.', href: '/dashboard/kelas', roles: withoutMentor },
  { title: 'Mata Pelajaran RPL', description: 'Master mata pelajaran untuk seluruh program SOBAT.', href: '/dashboard/mata-pelajaran', roles: managementRoles },
  { title: 'Penugasan Guru', description: 'Penugasan guru pada mata pelajaran dan kelas.', href: '/dashboard/penugasan', roles: adminOnly },
  { title: 'Tahun Ajaran', description: 'Periode tahun ajaran aktif dan arsipnya.', comingSoon: true, roles: managementRoles },
  { title: 'Semester', description: 'Semester ganjil dan genap pada setiap tahun ajaran.', comingSoon: true, roles: managementRoles },
  { title: 'Jadwal Pelajaran', description: 'Jadwal mengajar dan belajar per kelas.', href: '/dashboard/jadwal', roles: allRoles },
  { title: 'Kalender Akademik', description: 'Agenda akademik, ujian, dan libur sekolah.', href: '/dashboard/kalender', roles: withoutMentor },
  { title: 'Nilai Saya', description: 'Rekapitulasi nilai akademik Anda.', href: '/dashboard/nilai', roles: studentOnly },
  { title: 'Penilaian Siswa', description: 'Rekapitulasi dan penilaian hasil belajar siswa.', href: '/dashboard/penilaian', roles: teacherRoles },
];

export default function SiakadPage() {
  const [role, setRole] = useState<UserRole | null>(null);

  useEffect(() => {
    const load = async () => {
      const current = await getCurrentUser();
      setRole(current?.role ?? null);
    };
    load();
  }, []);

  const menus = role ? academicMenus.filter((menu) => menu.roles.includes(role)) : [];

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-white">Siakad</h1>
        <p className="text-sm text-dark-400 mt-1">
          Sistem informasi akademik Program Keahlian Rekayasa Perangkat Lunak.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {menus.map((menu) => {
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
