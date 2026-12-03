'use client';

import { useEffect, useState, createContext, useContext } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import ChatbotWidget from '@/components/ChatbotWidget';
import { User, UserRole } from '@/lib/types';

const restrictedRoutes: { prefix: string; roles: UserRole[] }[] = [
  { prefix: '/dashboard/siswa', roles: ['admin', 'kajur'] },
  { prefix: '/dashboard/guru', roles: ['admin'] },
  { prefix: '/dashboard/verifikasi', roles: ['admin'] },
  { prefix: '/dashboard/penugasan', roles: ['admin'] },
  { prefix: '/dashboard/mata-pelajaran', roles: ['admin', 'kajur'] },
  { prefix: '/dashboard/monitoring', roles: ['admin', 'kajur'] },
  { prefix: '/dashboard/aktivitas', roles: ['admin', 'kajur'] },
  { prefix: '/dashboard/penilaian', roles: ['admin', 'guru'] },
  { prefix: '/dashboard/assessment', roles: ['admin', 'guru'] },
  { prefix: '/dashboard/materi', roles: ['admin', 'guru', 'siswa'] },
  { prefix: '/dashboard/siakad', roles: ['admin', 'kajur', 'guru', 'siswa'] },
  { prefix: '/dashboard/progress', roles: ['admin', 'kajur', 'guru', 'siswa'] },
  { prefix: '/dashboard/gamifikasi', roles: ['admin', 'kajur', 'guru', 'siswa'] },
  { prefix: '/dashboard/statistik', roles: ['admin', 'kajur', 'guru', 'siswa'] },
  { prefix: '/dashboard/kalender', roles: ['admin', 'kajur', 'guru', 'siswa'] },
  { prefix: '/dashboard/pengumuman', roles: ['admin', 'kajur', 'guru', 'siswa'] },
  { prefix: '/dashboard/tugas', roles: ['siswa'] },
  { prefix: '/dashboard/nilai', roles: ['siswa'] },
];

const sortedRestrictedRoutes = [...restrictedRoutes].sort((a, b) => b.prefix.length - a.prefix.length);

function isRouteAllowed(pathname: string, role: UserRole) {
  const match = sortedRestrictedRoutes.find(
    (route) => pathname === route.prefix || pathname.startsWith(`${route.prefix}/`)
  );
  return !match || match.roles.includes(role);
}

export const SidebarContext = createContext<{
  open: boolean;
  setOpen: (v: boolean) => void;
  refreshUser: () => Promise<void>;
}>({ open: false, setOpen: () => {}, refreshUser: async () => {} });

export function useSidebar() {
  return useContext(SidebarContext);
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    const checkAuth = async () => {
      const currentUser = await getCurrentUser();
      if (!currentUser) {
        router.push('/login');
      } else {
        setUser(currentUser);
      }
      setLoading(false);
    };

    checkAuth();
  }, [router]);

  const allowed = user ? isRouteAllowed(pathname, user.role) : true;

  useEffect(() => {
    if (user && !allowed) router.replace('/dashboard');
  }, [allowed, router, user]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-dark-900">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center animate-pulse">
            <span className="text-white font-heading font-bold text-xl">F</span>
          </div>
          <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  if (!user || !allowed) return null;

  const refreshUser = async () => {
    const currentUser = await getCurrentUser();
    if (currentUser) setUser(currentUser);
  };

  return (
    <SidebarContext.Provider value={{ open: sidebarOpen, setOpen: setSidebarOpen, refreshUser }}>
      <div className="min-h-screen bg-dark-900 bg-mesh flex">
        <Sidebar user={user} />
        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-black/50 z-30 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}
        <div className="flex-1 flex flex-col lg:ml-64">
          <Header user={user} />
          <main className="flex-1 p-4 md:p-6 overflow-auto">{children}</main>
        </div>
        <ChatbotWidget />
      </div>
    </SidebarContext.Provider>
  );
}
