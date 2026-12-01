'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { getCurrentUser } from '@/lib/auth';
import { User } from '@/lib/types';
import toast from 'react-hot-toast';

type Level = { id: string; level_name: string; minimum_xp: number; title: string };
type Badge = { id: string; badge_name: string; description: string; icon_url: string };
type Leader = { profile_id: string; nama: string; avatar_url: string; total_xp: number };

export default function GamifikasiPage() {
  const [user, setUser] = useState<User | null>(null);
  const [totalXp, setTotalXp] = useState(0);
  const [levels, setLevels] = useState<Level[]>([]);
  const [badges, setBadges] = useState<Badge[]>([]);
  const [earnedBadges, setEarnedBadges] = useState<Set<string>>(new Set());
  const [leaderboard, setLeaderboard] = useState<Leader[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    const currentUser = await getCurrentUser();
    setUser(currentUser);

    const [levelsRes, badgesRes, leaderRes] = await Promise.all([
      supabase.from('levels').select('*').order('minimum_xp', { ascending: true }),
      supabase.from('badges').select('*'),
      supabase.from('v_gamification_leaderboard').select('*').limit(20),
    ]);

    setLevels(levelsRes.data || []);
    setBadges(badgesRes.data || []);
    setLeaderboard(leaderRes.data || []);

    if (currentUser?.role === 'siswa') {
      const { data: student } = await supabase
        .from('students')
        .select('id')
        .eq('profile_id', currentUser.id)
        .maybeSingle();

      if (student) {
        const { data: xp } = await supabase
          .from('xp_logs')
          .select('points')
          .eq('student_id', student.id);
        setTotalXp((xp || []).reduce((sum, row) => sum + (row.points || 0), 0));

        const { data: earned } = await supabase
          .from('user_badges')
          .select('badge_id')
          .eq('student_id', student.id);
        setEarnedBadges(new Set((earned || []).map((e: any) => e.badge_id)));
      }
    }

    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const currentLevel = [...levels].reverse().find((l) => totalXp >= l.minimum_xp);
  const nextLevel = levels.find((l) => l.minimum_xp > totalXp);
  const progress = nextLevel && currentLevel
    ? Math.min(100, Math.round(((totalXp - currentLevel.minimum_xp) / (nextLevel.minimum_xp - currentLevel.minimum_xp)) * 100))
    : 100;

  const toggleLeaderboard = async () => {
    if (!user) return;
    const next = !user.show_in_leaderboard;
    const { error } = await supabase
      .from('users')
      .update({ show_in_leaderboard: next })
      .eq('id', user.id);
    if (error) {
      toast.error(`Gagal mengubah izin leaderboard: ${error.message}`);
      return;
    }
    setUser({ ...user, show_in_leaderboard: next });
    toast.success(next ? 'Anda tampil di leaderboard' : 'Anda disembunyikan dari leaderboard');
    fetchData();
  };

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-blue-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-white">Gamifikasi</h1>
        <p className="text-sm text-dark-400 mt-1">
          XP, level, dan lencana sebagai motivasi belajar — bukan nilai rapor.
        </p>
      </div>

      {user?.role === 'siswa' && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="glass-card">
              <p className="text-sm text-dark-400">Total XP</p>
              <p className="text-3xl font-bold text-white mt-2">{totalXp}</p>
            </div>
            <div className="glass-card">
              <p className="text-sm text-dark-400">Level Saat Ini</p>
              <p className="text-2xl font-bold text-blue-400 mt-2">
                {currentLevel?.title || levels[0]?.title || 'Newbie'}
              </p>
            </div>
            <div className="glass-card">
              <p className="text-sm text-dark-400">Lencana Diperoleh</p>
              <p className="text-3xl font-bold text-white mt-2">{earnedBadges.size}</p>
            </div>
          </div>

          <div className="glass-card">
            <div className="flex items-center justify-between mb-2">
              <h2 className="font-heading font-semibold text-white">Progres Level</h2>
              <span className="text-sm text-dark-400">
                {nextLevel ? `Menuju ${nextLevel.title} · ${nextLevel.minimum_xp} XP` : 'Level tertinggi tercapai'}
              </span>
            </div>
            <div className="h-3 rounded-full bg-white/10 overflow-hidden">
              <div className="h-full rounded-full bg-gradient-to-r from-blue-500 to-purple-500" style={{ width: `${progress}%` }} />
            </div>
          </div>
        </>
      )}

      <div className="glass-card">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <h2 className="font-heading font-semibold text-white">Lencana</h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
          {badges.map((badge) => {
            const earned = earnedBadges.has(badge.id);
            return (
              <div key={badge.id} className={`p-4 glass rounded-xl ${earned ? 'border border-amber-500/30' : 'opacity-60'}`}>
                <div className="text-2xl">{earned ? '🏆' : '🔒'}</div>
                <p className="text-sm font-medium text-white mt-2">{badge.badge_name}</p>
                <p className="text-xs text-dark-400 mt-1">{badge.description}</p>
              </div>
            );
          })}
        </div>
      </div>

      <div className="glass-card">
        <div className="flex items-center justify-between gap-4 flex-wrap mb-4">
          <h2 className="font-heading font-semibold text-white">Leaderboard</h2>
          {user?.role === 'siswa' && (
            <label className="flex items-center gap-2 text-sm text-dark-300 cursor-pointer">
              <input
                type="checkbox"
                checked={!!user.show_in_leaderboard}
                onChange={toggleLeaderboard}
                className="accent-blue-500"
              />
              Tampilkan nama saya
            </label>
          )}
        </div>
        {leaderboard.length === 0 ? (
          <p className="text-sm text-dark-400 py-4">Belum ada siswa yang mengizinkan namanya ditampilkan.</p>
        ) : (
          <div className="space-y-2">
            {leaderboard.map((leader, index) => (
              <div key={leader.profile_id} className="flex items-center gap-4 p-3 glass rounded-xl">
                <span className={`w-8 text-center font-bold ${index === 0 ? 'text-amber-400' : index === 1 ? 'text-slate-300' : index === 2 ? 'text-orange-400' : 'text-dark-400'}`}>
                  {index + 1}
                </span>
                <div className="flex-1">
                  <p className="text-sm font-medium text-white">{leader.nama}</p>
                </div>
                <span className="text-sm font-bold text-blue-400">{leader.total_xp} XP</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
