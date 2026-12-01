'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getCurrentUser } from '@/lib/auth';
import { getSobatPrograms } from '@/lib/sobat';
import { UserRole } from '@/lib/types';

export default function SobatPage() {
  const [role, setRole] = useState<UserRole | null>(null);

  useEffect(() => {
    getCurrentUser().then((user) => setRole(user?.role ?? null));
  }, []);

  const programs = getSobatPrograms(role);

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-white">Sobat</h1>
        <p className="text-sm text-dark-400 mt-1">
          Lima program pembelajaran dalam satu ekosistem FUSION.
        </p>
      </div>

      {role === null ? (
        <div className="flex justify-center py-16">
          <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {programs.map((program) => (
            <Link
              key={program.slug}
              href={`/dashboard/sobat/${program.slug}`}
              className={`glass-card-hover group bg-gradient-to-br ${program.color} border`}
            >
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-base font-semibold text-white">{program.name}</h2>
                <svg className="w-5 h-5 shrink-0 text-dark-400 group-hover:text-blue-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </div>
              <p className="text-sm text-dark-400 mt-2">{program.description}</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
