'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { getCurrentUser } from '@/lib/auth';
import { User } from '@/lib/types';
import toast from 'react-hot-toast';

type Level = { id: string; level_name: string; minimum_xp: number; title: string | null };
type Badge = { id: string; badge_name: string; description: string | null; icon_url: string | null };
type Leader = { profile_id: string; nama: string; total_xp: number };
type StudentRow = { id: string; profile_id: string };
type ProfileRow = { id: string; nama: string; role: string; show_in_leaderboard: boolean };
type XpRow = { student_id: string; points: number };
type EarnedBadgeRow = { student_id: string; badge_id: string };

export default function GamifikasiPage() {
  const [user, setUser] = useState<User | null>(null);
  const [levels, setLevels] = useState<Level[]>([]);
  const [badges, setBadges] = useState<Badge[]>([]);
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [profiles, setProfiles] = useState<ProfileRow[]>([]);
  const [xpLogs, setXpLogs] = useState<XpRow[]>([]);
  const [earnedBadges, setEarnedBadges] = useState<EarnedBadgeRow[]>([]);
  const [leaderboardView, setLeaderboardView] = useState<Leader[]>([]);
  const [loading, setLoading] = useState(true);
  const healedRef = useRef(false);

  const fetchData = useCallback(async () => {
    const currentUser = await getCurrentUser();
    setUser(currentUser);

    const [levelsRes, badgesRes, studentsRes, profilesRes, xpRes, earnedRes, leaderRes] = await Promise.all([
      supabase.from('levels').select('*').order('minimum_xp', { ascending: true }),
      supabase.from('badges').select('*'),
      supabase.from('students').select('id, profile_id'),
      supabase.from('users').select('id, nama, role, show_in_leaderboard'),
      supabase.from('xp_logs').select('student_id, points'),
      supabase.from('user_badges').select('student_id, badge_id'),
      supabase.from('v_gamification_leaderboard').select('profile_id, nama, total_xp').limit(20),
    ]);

    const studentsData = (studentsRes.data || []) as StudentRow[];

    if (
      currentUser?.role === 'siswa' &&
      !studentsData.some((student) => student.profile_id === currentUser.id) &&
      !healedRef.current
    ) {
      healedRef.current = true;
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        await fetch('/api/profile/ensure-student', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({ userId: currentUser.id }),
        }).catch(() => {});
      }
      void fetchData();
      return;
    }

    setLevels((levelsRes.data || []) as Level[]);
    setBadges((badgesRes.data || []) as Badge[]);
    setStudents(studentsData);
    setProfiles((profilesRes.data || []) as ProfileRow[]);
    setXpLogs((xpRes.data || []) as XpRow[]);
    setEarnedBadges((earnedRes.data || []) as EarnedBadgeRow[]);
    setLeaderboardView((leaderRes.data || []) as Leader[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  const studentByProfile = useMemo(
    () => new Map(students.map((student) => [student.profile_id, student.id])),
    [students]
  );

  const xpByStudent = useMemo(() => {
    const totals = new Map<string, number>();
    xpLogs.forEach((row) => totals.set(row.student_id, (totals.get(row.student_id) || 0) + (row.points || 0)));
    return totals;
  }, [xpLogs]);

  const studentId = user ? studentByProfile.get(user.id) : undefined;
  const totalXp = studentId ? xpByStudent.get(studentId) || 0 : 0;
  const myBadges = useMemo(
    () => new Set(studentId ? earnedBadges.filter((row) => row.student_id === studentId).map((row) => row.badge_id) : []),
    [earnedBadges, studentId]
  );

  const currentLevel = [...levels].reverse().find((level) => totalXp >= level.minimum_xp);
  const nextLevel = levels.find((level) => level.minimum_xp > totalXp);
  const progress = nextLevel && currentLevel
    ? Math.min(100, Math.max(0, Math.round(((totalXp - currentLevel.minimum_xp) / (nextLevel.minimum_xp - currentLevel.minimum_xp)) * 100)))
    : 100;

  const leaderboard = useMemo<Leader[]>(() => {
    if (leaderboardView.length > 0) return leaderboardView;
    return students
      .map((student) => {
        const profile = profiles.find((item) => item.id === student.profile_id);
        if (!profile || profile.role !== 'siswa' || !profile.show_in_leaderboard) return null;
        return {
          profile_id: student.profile_id,
          nama: profile.nama,
          total_xp: xpByStudent.get(student.id) || 0,
        };
      })
      .filter((item): item is Leader => item !== null)
      .sort((a, b) => b.total_xp - a.total_xp)
      .slice(0, 20);
  }, [leaderboardView, students, profiles, xpByStudent]);

  const isSiswa = user?.role === 'siswa';

  const summary = useMemo(() => {
    const siswaProfiles = profiles.filter((profile) => profile.role === 'siswa');
    const totalSiswa = students.filter((student) => siswaProfiles.some((profile) => profile.id === student.profile_id)).length;
    const totalXpAll = xpLogs.reduce((sum, row) => sum + (row.points || 0), 0);
    return {
      totalSiswa,
      totalXpAll,
      averageXp: totalSiswa ? Math.round(totalXpAll / totalSiswa) : 0,
      totalBadges: earnedBadges.length,
    };
  }, [profiles, students, xpLogs, earnedBadges]);

  const levelDistribution = useMemo(
    () => levels.map((level) => ({
      id: level.id,
      title: level.title || level.level_name,
      count: profiles.filter((profile) => {
        if (profile.role !== 'siswa') return false;
        const id = studentByProfile.get(profile.id);
        const xp = id ? xpByStudent.get(id) || 0 : 0;
        const reached = [...levels].reverse().find((item) => xp >= item.minimum_xp);
        return reached?.id === level.id;
      }).length,
    })),
    [levels, profiles, studentByProfile, xpByStudent]
  );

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
    void fetchData();
  };

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-blue-500 border-t-transparent" />
      </div>
    );
  }

  const title = isSiswa ? 'Gamifikasi' : user?.role === 'guru' ? 'Gamifikasi Kelas' : 'Gamifikasi Sekolah';
  const subtitle = isSiswa
    ? 'XP, level, dan lencana sebagai motivasi belajar — bukan nilai rapor.'
    : 'Pantau XP, level, dan lencana siswa sebagai motivasi belajar — bukan nilai rapor.';

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-white">{title}</h1>
        <p className="text-sm text-dark-400 mt-1">{subtitle}</p>
      </div>

      {isSiswa ? (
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
              <p className="text-3xl font-bold text-white mt-2">{myBadges.size}</p>
            </div>
          </div>

          <div className="glass-card">
            <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
              <h2 className="font-heading font-semibold text-white">Progres Level</h2>
              <span className="text-sm text-dark-400">
                {nextLevel ? `Menuju ${nextLevel.title || nextLevel.level_name} · ${nextLevel.minimum_xp} XP` : 'Level tertinggi tercapai'}
              </span>
            </div>
            <div className="h-3 rounded-full bg-white/10 overflow-hidden">
              <div className="h-full rounded-full bg-gradient-to-r from-blue-500 to-purple-500" style={{ width: `${progress}%` }} />
            </div>
          </div>

          <div className="glass-card">
            <h2 className="font-heading font-semibold text-white">Lencana</h2>
            <p className="text-xs text-dark-500 mt-1">Kumpulkan lencana dengan menyelesaikan aktivitas pembelajaran.</p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
              {badges.map((badge) => {
                const earned = myBadges.has(badge.id);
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
        </>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="glass-card">
              <p className="text-sm text-dark-400">Total Siswa</p>
              <p className="text-3xl font-bold text-white mt-2">{summary.totalSiswa}</p>
            </div>
            <div className="glass-card">
              <p className="text-sm text-dark-400">Total XP Diberikan</p>
              <p className="text-3xl font-bold text-white mt-2">{summary.totalXpAll}</p>
            </div>
            <div className="glass-card">
              <p className="text-sm text-dark-400">Rata-rata XP</p>
              <p className="text-3xl font-bold text-white mt-2">{summary.averageXp}</p>
            </div>
            <div className="glass-card">
              <p className="text-sm text-dark-400">Lencana Diperoleh</p>
              <p className="text-3xl font-bold text-white mt-2">{summary.totalBadges}</p>
            </div>
          </div>

          <div className="glass-card">
            <h2 className="font-heading font-semibold text-white">Distribusi Level Siswa</h2>
            <div className="space-y-3 mt-4">
              {levelDistribution.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-4">
                  <span className="text-sm text-dark-300">{item.title}</span>
                  <span className="text-sm font-bold text-blue-400">{item.count} siswa</span>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-card">
            <h2 className="font-heading font-semibold text-white">Katalog Lencana</h2>
            <p className="text-xs text-dark-500 mt-1">Daftar lencana yang tersedia untuk siswa.</p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
              {badges.map((badge) => (
                <div key={badge.id} className="p-4 glass rounded-xl">
                  <div className="text-2xl">🏆</div>
                  <p className="text-sm font-medium text-white mt-2">{badge.badge_name}</p>
                  <p className="text-xs text-dark-400 mt-1">{badge.description}</p>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      <div className="glass-card">
        <div className="flex items-center justify-between gap-4 flex-wrap mb-4">
          <div>
            <h2 className="font-heading font-semibold text-white">Leaderboard</h2>
            <p className="text-xs text-dark-500 mt-1">Hanya siswa yang mengizinkan namanya ditampilkan.</p>
          </div>
          {isSiswa && (
            <label className="flex items-center gap-2 text-sm text-dark-300 cursor-pointer">
              <input
                type="checkbox"
                checked={!!user?.show_in_leaderboard}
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
