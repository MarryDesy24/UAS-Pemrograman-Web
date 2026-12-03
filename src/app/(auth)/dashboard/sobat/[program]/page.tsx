'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { getCurrentUser } from '@/lib/auth';
import { getSobatLinks, getSobatProgram } from '@/lib/sobat';
import { UserRole } from '@/lib/types';

export default function SobatProgramPage() {
  const params = useParams<{ program: string }>();
  const [role, setRole] = useState<UserRole | null>(null);

  useEffect(() => {
    getCurrentUser().then((user) => setRole(user?.role ?? null));
  }, []);

  const program = getSobatProgram(params.program);

  if (!program) {
    return (
      <div className="space-y-4 animate-fade-in">
        <h1 className="text-2xl font-bold text-white">Program tidak ditemukan</h1>
        <Link href="/dashboard/sobat" className="btn-primary inline-block">
          Kembali ke Sobat
        </Link>
      </div>
    );
  }

  if (role && !program.roles.includes(role)) {
    return (
      <div className="space-y-4 animate-fade-in">
        <h1 className="text-2xl font-bold text-white">Akses ditolak</h1>
        <p className="text-sm text-dark-400">Program {program.name} tidak tersedia untuk peran Anda.</p>
        <Link href="/dashboard/sobat" className="btn-primary inline-block">
          Kembali ke Sobat
        </Link>
      </div>
    );
  }

  const links = role ? getSobatLinks(program, role) : [];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center gap-2 text-sm text-dark-400">
        <Link href="/dashboard/sobat" className="hover:text-blue-400 transition-colors">
          Sobat
        </Link>
        <span>/</span>
        <span className="text-white">{program.name}</span>
      </div>

      <div>
        <h1 className="text-2xl font-bold text-white">{program.name}</h1>
        <p className="text-sm text-dark-400 mt-1">{program.description}</p>
      </div>

      {links.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="glass-card-hover group block">
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-base font-semibold text-white">{link.name}</h2>
                <svg className="w-5 h-5 shrink-0 text-dark-400 group-hover:text-blue-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </div>
              <p className="text-sm text-dark-400 mt-2">{link.description}</p>
            </Link>
          ))}
        </div>
      ) : (
        <div className="glass-card text-center py-12">
          <p className="text-white font-medium">Program ini sedang disiapkan.</p>
          <p className="text-sm text-dark-400 mt-2">
            Fitur akan tersedia sesuai roadmap pengembangan pada PRD.
          </p>
          <Link href="/dashboard/sobat" className="btn-secondary mt-6 inline-block">
            Kembali ke hub Sobat
          </Link>
        </div>
      )}
    </div>
  );
}
