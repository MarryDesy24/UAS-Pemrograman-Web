'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { UserRole } from '@/lib/types';
import { sobatPrograms } from '@/lib/sobat';
import { useSidebar } from '@/app/(auth)/layout';

interface SidebarProps {
  user: {
    role: UserRole;
    nama: string;
    avatar_url?: string;
  };
}

type MenuItem = {
  name: string;
  href: string;
  icon: string;
  roles: UserRole[];
  children?: MenuItem[];
};

type MenuGroup = {
  label: string;
  items: MenuItem[];
};

const allRoles: UserRole[] = ['admin', 'kajur', 'guru', 'siswa', 'external_mentor'];
const withoutMentor: UserRole[] = ['admin', 'kajur', 'guru', 'siswa'];
const managementRoles: UserRole[] = ['admin', 'kajur'];
const classRoles: UserRole[] = ['guru', 'siswa'];
const adminOnly: UserRole[] = ['admin'];
const teacherRoles: UserRole[] = ['admin', 'guru'];
const studentOnly: UserRole[] = ['siswa'];

const sobatMenu: MenuItem = {
  name: 'Sobat',
  href: '/dashboard/sobat',
  icon: 'sobat',
  roles: allRoles,
  children: sobatPrograms.map((program) => ({
    name: program.name,
    href: `/dashboard/sobat/${program.slug}`,
    icon: program.slug,
    roles: program.roles,
  })),
};

const menuGroups: MenuGroup[] = [
  {
    label: 'Utama',
    items: [
      { name: 'Dashboard', href: '/dashboard', icon: 'home', roles: allRoles },
      {
        name: 'Siakad',
        href: '/dashboard/siakad',
        icon: 'academic',
        roles: withoutMentor,
        children: [
          { name: 'Verifikasi Akun', href: '/dashboard/verifikasi', icon: 'clipboard', roles: adminOnly },
          { name: 'Direktori Guru', href: '/dashboard/guru', icon: 'mentor', roles: adminOnly },
          { name: 'Direktori Siswa', href: '/dashboard/siswa', icon: 'book', roles: managementRoles },
          { name: 'Mata Pelajaran', href: '/dashboard/mata-pelajaran', icon: 'book', roles: managementRoles },
          { name: 'Penugasan Guru', href: '/dashboard/penugasan', icon: 'clipboard', roles: adminOnly },
          { name: 'Kelas Saya', href: '/dashboard/kelas', icon: 'academic', roles: classRoles },
          { name: 'Materi Pembelajaran', href: '/dashboard/materi', icon: 'folder', roles: classRoles },
          { name: 'Assessment', href: '/dashboard/assessment', icon: 'clipboard', roles: teacherRoles },
          { name: 'Penilaian', href: '/dashboard/penilaian', icon: 'star', roles: teacherRoles },
          { name: 'Tugas Saya', href: '/dashboard/tugas', icon: 'document', roles: studentOnly },
          { name: 'Nilai Saya', href: '/dashboard/nilai', icon: 'star', roles: studentOnly },
        ],
      },
    ],
  },
  {
    label: 'Sobat',
    items: [sobatMenu],
  },
  {
    label: 'Pantau',
    items: [
      {
        name: 'Analytics / Progress Belajar',
        href: '/dashboard/progress',
        icon: 'chart',
        roles: withoutMentor,
        children: [
          { name: 'Gamifikasi', href: '/dashboard/gamifikasi', icon: 'star', roles: withoutMentor },
          { name: 'Riwayat Aktivitas', href: '/dashboard/aktivitas', icon: 'history', roles: managementRoles },
          { name: 'Monitor Assessment', href: '/dashboard/monitoring/assessment', icon: 'clipboard', roles: managementRoles },
          { name: 'Monitor Submission', href: '/dashboard/monitoring/submission', icon: 'document', roles: managementRoles },
          { name: 'Monitor Nilai', href: '/dashboard/monitoring/nilai', icon: 'star', roles: managementRoles },
          { name: 'Monitor Materi', href: '/dashboard/monitoring/materi', icon: 'folder', roles: managementRoles },
        ],
      },
      { name: 'Statistik', href: '/dashboard/statistik', icon: 'chart', roles: withoutMentor },
      { name: 'Notifikasi', href: '/dashboard/notifikasi', icon: 'bell', roles: allRoles },
    ],
  },
  {
    label: 'Informasi',
    items: [
      { name: 'Pengumuman', href: '/dashboard/pengumuman', icon: 'megaphone', roles: withoutMentor },
      { name: 'Kalender Akademik', href: '/dashboard/kalender', icon: 'calendar', roles: withoutMentor },
      { name: 'Jadwal', href: '/dashboard/jadwal', icon: 'clock', roles: allRoles },
    ],
  },
];

function filterByRole(items: MenuItem[], role: UserRole): MenuItem[] {
  return items
    .filter((item) => item.roles.includes(role))
    .map((item) =>
      item.children ? { ...item, children: filterByRole(item.children, role) } : item
    );
}

function getGroupsByRole(role: UserRole) {
  return menuGroups
    .map((group) => ({ ...group, items: filterByRole(group.items, role) }))
    .filter((group) => group.items.length > 0);
}

function isMenuActive(href: string, pathname: string) {
  if (href === '/dashboard') return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function hasActiveChild(item: MenuItem, pathname: string) {
  return Boolean(item.children?.some((child) => isMenuActive(child.href, pathname)));
}

function getActiveParents(groups: MenuGroup[], pathname: string) {
  return groups.flatMap((group) =>
    group.items
      .filter((item) => item.children && hasActiveChild(item, pathname))
      .map((item) => item.href)
  );
}

function getIcon(iconName: string) {
  switch (iconName) {
    case 'home':
      return (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
        </svg>
      );
    case 'sobat':
      return (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      );
    case 'academic':
      return (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
        </svg>
      );
    case 'book':
      return (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
        </svg>
      );
    case 'play':
      return (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      );
    case 'project':
      return (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
        </svg>
      );
    case 'industry':
      return (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-5a1 1 0 011-1h4a1 1 0 011 1v5M9 9h.01M15 9h.01M9 13h.01M15 13h.01" />
        </svg>
      );
    case 'mentor':
      return (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      );
    case 'document':
      return (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      );
    case 'folder':
      return (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
        </svg>
      );
    case 'clipboard':
      return (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
        </svg>
      );
    case 'star':
      return (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
        </svg>
      );
    case 'megaphone':
      return (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" />
        </svg>
      );
    case 'calendar':
      return (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      );
    case 'clock':
      return (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      );
    case 'chart':
      return (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
      );
    case 'bell':
      return (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
        </svg>
      );
    case 'history':
      return (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      );
    default:
      return null;
  }
}

function Chevron({ expanded }: { expanded: boolean }) {
  return (
    <svg
      className={`w-4 h-4 transition-transform duration-300 ${expanded ? 'rotate-180' : ''}`}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
    </svg>
  );
}

export default function Sidebar({ user }: SidebarProps) {
  const pathname = usePathname();
  const groups = useMemo(() => getGroupsByRole(user.role), [user.role]);
  const { open, setOpen } = useSidebar();
  const [expanded, setExpanded] = useState<string[]>(() => getActiveParents(groups, pathname));

  useEffect(() => {
    setExpanded((prev) => Array.from(new Set([...prev, ...getActiveParents(groups, pathname)])));
  }, [pathname, groups]);

  const toggle = (href: string) => {
    setExpanded((prev) =>
      prev.includes(href) ? prev.filter((item) => item !== href) : [...prev, href]
    );
  };

  return (
    <>
      <aside className="hidden lg:flex w-64 h-screen glass-strong flex-col fixed left-0 top-0 z-40">
        <SidebarContent
          user={user}
          groups={groups}
          pathname={pathname}
          expanded={expanded}
          onToggle={toggle}
        />
      </aside>

      <aside
        className={`lg:hidden fixed left-0 top-0 h-full w-64 glass-strong flex flex-col z-50 transition-transform duration-300 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <SidebarContent
          user={user}
          groups={groups}
          pathname={pathname}
          expanded={expanded}
          onToggle={toggle}
          onNavClick={() => setOpen(false)}
        />
      </aside>
    </>
  );
}

function SidebarContent({
  user,
  groups,
  pathname,
  expanded,
  onToggle,
  onNavClick,
}: {
  user: { role: UserRole; nama: string; avatar_url?: string };
  groups: MenuGroup[];
  pathname: string;
  expanded: string[];
  onToggle: (href: string) => void;
  onNavClick?: () => void;
}) {
  return (
    <>
      <div className="p-4 md:p-6 border-b border-white/10">
        <Link href="/dashboard" onClick={onNavClick} className="flex items-center gap-3 group">
          <div className="w-10 h-10 rounded-xl overflow-hidden shadow-glow transition-all duration-300 group-hover:scale-110 group-hover:rotate-6 group-hover:shadow-[0_0_25px_rgba(99,102,241,0.6)]">
            <img src="/Logo sobat fusion.png" alt="FUSION Logo" className="w-full h-full object-cover" />
          </div>
          <div>
            <h1 className="text-xl font-heading font-bold text-white">FUSION</h1>
            <p className="text-xs text-dark-400 capitalize">{user.role}</p>
          </div>
        </Link>
      </div>

      <nav className="flex-1 p-3 md:p-4 space-y-1 overflow-y-auto">
        {groups.map((group) => (
          <div key={group.label} className="pt-3 first:pt-0">
            <p className="px-4 pb-2 text-[10px] font-semibold uppercase tracking-wider text-dark-500">
              {group.label}
            </p>
            <div className="space-y-1">
              {group.items.map((item) => {
                const isActive = isMenuActive(item.href, pathname);
                const childActive = hasActiveChild(item, pathname);
                const isExpanded = expanded.includes(item.href);

                if (!item.children?.length) {
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={onNavClick}
                      className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 ${
                        isActive
                          ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                          : 'text-dark-300 hover:bg-white/5 hover:text-white border border-transparent'
                      }`}
                    >
                      <span className={isActive ? 'text-blue-400' : 'text-dark-400'}>
                        {getIcon(item.icon)}
                      </span>
                      <span className="font-medium text-sm flex-1 truncate">{item.name}</span>
                      {isActive && <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />}
                    </Link>
                  );
                }

                return (
                  <div key={item.href}>
                    <div
                      className={`flex items-center rounded-xl transition-all duration-300 ${
                        isActive || childActive
                          ? 'bg-blue-500/10 border border-blue-500/20'
                          : 'border border-transparent hover:bg-white/5'
                      }`}
                    >
                      <Link
                        href={item.href}
                        onClick={onNavClick}
                        className={`flex-1 min-w-0 flex items-center gap-3 py-3 pl-4 ${
                          isActive ? 'text-blue-400' : childActive ? 'text-white' : 'text-dark-300 hover:text-white'
                        }`}
                      >
                        <span className={isActive || childActive ? 'text-blue-400' : 'text-dark-400'}>
                          {getIcon(item.icon)}
                        </span>
                        <span className="font-medium text-sm truncate">{item.name}</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => onToggle(item.href)}
                        aria-expanded={isExpanded}
                        aria-label={isExpanded ? `Ciutkan ${item.name}` : `Perluas ${item.name}`}
                        className="p-3 text-dark-400 hover:text-white transition-colors"
                      >
                        <Chevron expanded={isExpanded} />
                      </button>
                    </div>
                    {isExpanded && (
                      <div className="ml-6 mt-1 pl-3 border-l border-white/10 space-y-1">
                        {item.children.map((child) => {
                          const childIsActive = isMenuActive(child.href, pathname);
                          return (
                            <Link
                              key={child.href}
                              href={child.href}
                              onClick={onNavClick}
                              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-all duration-300 ${
                                childIsActive
                                  ? 'bg-blue-500/15 text-blue-300'
                                  : 'text-dark-400 hover:bg-white/5 hover:text-white'
                              }`}
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-current opacity-60" />
                              <span className="truncate">{child.name}</span>
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
    </>
  );
}
