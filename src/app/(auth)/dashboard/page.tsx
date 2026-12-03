'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getCurrentUser } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import BarChart from '@/components/BarChart';
import { ActivityLog, Announcement, Classroom, Schedule, User } from '@/lib/types';

interface Stats {
  totalGuru: number;
  totalSiswa: number;
  totalKelas: number;
  totalMataPelajaran: number;
  totalAssessment: number;
  assessmentBelumDinilai: number;
  totalMateri: number;
}

interface KajurStats {
  siswaX: number;
  siswaXI: number;
  siswaXII: number;
  rataNilai: number;
  progressMateri: number;
  assessmentAktif: number;
  kelasAktif: number;
}

interface TodayEvent {
  id: string;
  title: string;
  event_type: string;
  classroom_nama?: string;
}

interface GuruDashboardData {
  classProgress: { id: string; nama: string; progress: number; students: number; materials: number }[];
  schedules: (Schedule & { classroom_nama?: string })[];
  attention: { id: string; nama: string; title: string; ratio: number }[];
  activities: ActivityLog[];
  announcements: Announcement[];
}

const EVENT_TYPES: Record<string, { label: string; color: string }> = {
  academic: { label: 'Akademik', color: 'bg-blue-500' },
  exam: { label: 'Ujian', color: 'bg-red-500' },
  holiday: { label: 'Libur', color: 'bg-green-500' },
  assignment: { label: 'Tugas', color: 'bg-yellow-500' },
  other: { label: 'Lainnya', color: 'bg-purple-500' },
};

function formatDateStr(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

interface DeadlineItem {
  id: string;
  title: string;
  type: string;
  deadline: string;
  classroom_nama?: string;
  submission?: { id: string } | null;
}

interface NilaiItem {
  id: string;
  score: number | null;
  max_score: number;
  assessment_title: string;
  submitted_at: string;
}

export default function DashboardPage() {
  const [user, setUser] = useState<User | null>(null);
  const [stats, setStats] = useState<Stats>({
    totalGuru: 0, totalSiswa: 0, totalKelas: 0, totalMataPelajaran: 0,
    totalAssessment: 0, assessmentBelumDinilai: 0, totalMateri: 0,
  });
  const [recentAnnouncements, setRecentAnnouncements] = useState<any[]>([]);
  const [deadlines, setDeadlines] = useState<DeadlineItem[]>([]);
  const [recentNilai, setRecentNilai] = useState<NilaiItem[]>([]);
  const [todayEvents, setTodayEvents] = useState<TodayEvent[]>([]);
  const [guruData, setGuruData] = useState<GuruDashboardData>({
    classProgress: [], schedules: [], attention: [], activities: [], announcements: [],
  });
  const [kajurStats, setKajurStats] = useState<KajurStats>({
    siswaX: 0, siswaXI: 0, siswaXII: 0, rataNilai: 0,
    progressMateri: 0, assessmentAktif: 0, kelasAktif: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const currentUser = await getCurrentUser();
        setUser(currentUser);

        if (currentUser?.role === 'admin') {
          const [guru, siswa, kelas, mp] = await Promise.all([
            supabase.from('users').select('*', { count: 'exact', head: true }).eq('role', 'guru'),
            supabase.from('users').select('*', { count: 'exact', head: true }).eq('role', 'siswa'),
            supabase.from('classrooms').select('*', { count: 'exact', head: true }),
            supabase.from('subjects').select('*', { count: 'exact', head: true }),
          ]);
          setStats({
            totalGuru: guru.count || 0,
            totalSiswa: siswa.count || 0,
            totalKelas: kelas.count || 0,
            totalMataPelajaran: mp.count || 0,
            totalAssessment: 0,
            assessmentBelumDinilai: 0,
            totalMateri: 0,
          });
        }

        if (currentUser?.role === 'guru') {
          const { data: classData } = await supabase
            .from('classrooms')
            .select('id, nama')
            .eq('guru_id', currentUser.id)
            .order('nama');
          const classIds = (classData || []).map((item) => item.id);

          const [membersRes, materialsRes, assessmentsRes, schedulesRes, announcementsRes, activitiesRes] = await Promise.all([
            classIds.length
              ? supabase.from('classroom_members').select('classroom_id, student_id').in('classroom_id', classIds)
              : Promise.resolve({ data: [] as any[] }),
            classIds.length
              ? supabase.from('materials').select('id, classroom_id').in('classroom_id', classIds)
              : Promise.resolve({ data: [] as any[] }),
            classIds.length
              ? supabase.from('assessments').select('id, title, max_score, classroom_id').in('classroom_id', classIds)
              : Promise.resolve({ data: [] as any[] }),
            supabase.from('schedules').select('*').order('day_of_week').order('start_time'),
            supabase.from('announcements').select('*').order('created_at', { ascending: false }).limit(3),
            supabase.from('activity_logs').select('*').order('created_at', { ascending: false }).limit(5),
          ]);

          const members = membersRes.data || [];
          const materials = materialsRes.data || [];
          const assessments = assessmentsRes.data || [];
          const assessmentIds = assessments.map((item) => item.id);
          const studentIds = Array.from(new Set(members.map((item) => item.student_id)));
          const materialIds = materials.map((item) => item.id);

          const [submissionsRes, usersRes, progressRes] = await Promise.all([
            assessmentIds.length
              ? supabase.from('submissions').select('id, student_id, assessment_id, score').in('assessment_id', assessmentIds)
              : Promise.resolve({ data: [] as any[] }),
            studentIds.length
              ? supabase.from('users').select('id, nama').in('id', studentIds)
              : Promise.resolve({ data: [] as any[] }),
            materialIds.length
              ? supabase.from('materials_progress').select('id, material_id, student_id').in('material_id', materialIds)
              : Promise.resolve({ data: [] as any[] }),
          ]);

          const submissions = submissionsRes.data || [];
          const userName = new Map((usersRes.data || []).map((item) => [item.id as string, item.nama as string]));
          const progressRows = progressRes.data || [];

          const classList: Classroom[] = (classData || []) as Classroom[];
          const classProgress = classList.map((item) => {
            const classMaterialIds = materials
              .filter((material) => material.classroom_id === item.id)
              .map((material) => material.id);
            const classStudentIds = members
              .filter((member) => member.classroom_id === item.id)
              .map((member) => member.student_id);
            const completed = progressRows.filter(
              (row) => classMaterialIds.includes(row.material_id) && classStudentIds.includes(row.student_id)
            ).length;
            const target = classMaterialIds.length * classStudentIds.length;
            return {
              id: item.id,
              nama: item.nama,
              students: classStudentIds.length,
              materials: classMaterialIds.length,
              progress: target > 0 ? Math.min(100, Math.round((completed / target) * 100)) : 0,
            };
          });

          const attentionMap = new Map<string, { id: string; nama: string; title: string; ratio: number }>();
          submissions.forEach((submission) => {
            if (submission.score === null || submission.score === undefined) return;
            const assessment = assessments.find((item) => item.id === submission.assessment_id);
            const maxScore = Number(assessment?.max_score) || 100;
            const ratio = Number(submission.score) / maxScore;
            if (ratio < 0.6) {
              const current = attentionMap.get(submission.student_id);
              if (!current || ratio < current.ratio) {
                attentionMap.set(submission.student_id, {
                  id: submission.student_id,
                  nama: userName.get(submission.student_id) || 'Siswa',
                  title: assessment?.title || 'Assessment',
                  ratio: Math.round(ratio * 100),
                });
              }
            }
          });

          const schedules = ((schedulesRes.data || []) as Schedule[])
            .filter((item) => item.teacher_id === currentUser.id || (item.classroom_id && classIds.includes(item.classroom_id)))
            .slice(0, 5)
            .map((item) => ({
              ...item,
              classroom_nama: classList.find((kelas) => kelas.id === item.classroom_id)?.nama,
            }));

          setStats({
            totalGuru: classIds.length,
            totalSiswa: studentIds.length,
            totalKelas: 0,
            totalMataPelajaran: 0,
            totalAssessment: assessmentIds.length,
            assessmentBelumDinilai: submissions.filter((item) => item.score === null).length,
            totalMateri: materials.length,
          });
          setGuruData({
            classProgress,
            schedules,
            attention: Array.from(attentionMap.values()).sort((a, b) => a.ratio - b.ratio).slice(0, 4),
            activities: (activitiesRes.data || []) as ActivityLog[],
            announcements: ((announcementsRes.data || []) as Announcement[]).filter(
              (item) => item.teacher_id === currentUser.id || !item.classroom_id || classIds.includes(item.classroom_id)
            ),
          });
        }

        if (currentUser?.role === 'kajur') {
          const [guru, siswa, kelas, mp] = await Promise.all([
            supabase.from('users').select('*', { count: 'exact', head: true }).eq('role', 'guru'),
            supabase.from('users').select('*', { count: 'exact', head: true }).eq('role', 'siswa'),
            supabase.from('classrooms').select('*', { count: 'exact', head: true }),
            supabase.from('subjects').select('*', { count: 'exact', head: true }),
          ]);
          setStats({
            totalGuru: guru.count || 0,
            totalSiswa: siswa.count || 0,
            totalKelas: kelas.count || 0,
            totalMataPelajaran: mp.count || 0,
            totalAssessment: 0,
            assessmentBelumDinilai: 0,
            totalMateri: 0,
          });

          const [kelasData, penilaianData, materiData, progresData, assessmentData] = await Promise.all([
            supabase.from('classrooms').select('grade_level, status'),
            supabase.from('submissions').select('score').not('score', 'is', null),
            supabase.from('materials').select('id', { count: 'exact', head: true }),
            supabase.from('materials_progress').select('id', { count: 'exact', head: true }),
            supabase.from('assessments').select('id', { count: 'exact', head: true }),
          ]);

          const kelasList = kelasData.data || [];
          const nilaiList = (penilaianData.data || []).map((s: any) => Number(s.score)).filter((n) => Number.isFinite(n));
          const totalMateri = materiData.count || 0;
          const totalProgres = progresData.count || 0;

          setKajurStats({
            siswaX: kelasList.filter((k: any) => k.grade_level === 10).length,
            siswaXI: kelasList.filter((k: any) => k.grade_level === 11).length,
            siswaXII: kelasList.filter((k: any) => k.grade_level === 12).length,
            rataNilai: nilaiList.length ? Math.round(nilaiList.reduce((a: number, b: number) => a + b, 0) / nilaiList.length) : 0,
            progressMateri: totalMateri > 0 ? Math.min(100, Math.round((totalProgres / totalMateri) * 100)) : 0,
            assessmentAktif: assessmentData.count || 0,
            kelasAktif: kelasList.filter((k: any) => k.status === 'active').length,
          });
        }

        if (currentUser?.role === 'siswa') {
          const { data: memberData } = await supabase
            .from('classroom_members')
            .select('classroom_id')
            .eq('student_id', currentUser.id);

          const classroomIds = memberData?.map(m => m.classroom_id) || [];

          if (classroomIds.length > 0) {
            const { data: announcements } = await supabase
              .from('announcements')
              .select('*')
              .in('classroom_id', classroomIds)
              .order('created_at', { ascending: false })
              .limit(3);
            setRecentAnnouncements(announcements || []);

            const { data: classrooms } = await supabase
              .from('classrooms')
              .select('id, nama')
              .in('id', classroomIds);

            const { data: assessments } = await supabase
              .from('assessments')
              .select('*')
              .in('classroom_id', classroomIds)
              .order('deadline', { ascending: true });

            const { data: submissions } = await supabase
              .from('submissions')
              .select('assessment_id')
              .eq('student_id', currentUser.id);

            const submittedIds = new Set(submissions?.map(s => s.assessment_id) || []);

            if (assessments) {
              const upcoming = assessments
                .filter(a => a.deadline && new Date(a.deadline) > new Date() && !submittedIds.has(a.id))
                .slice(0, 5)
                .map(a => ({
                  ...a,
                  classroom_nama: classrooms?.find(c => c.id === a.classroom_id)?.nama,
                  submission: null,
                }));
              setDeadlines(upcoming);
            }

            const { data: recentSubs } = await supabase
              .from('submissions')
              .select('*')
              .eq('student_id', currentUser.id)
              .order('submitted_at', { ascending: false })
              .limit(5);

            if (recentSubs && recentSubs.length > 0) {
              const assessmentIdsForNilai = recentSubs.map(s => s.assessment_id);
              const { data: assessForNilai } = await supabase
                .from('assessments')
                .select('id, title, max_score')
                .in('id', assessmentIdsForNilai);

              const enriched = recentSubs.map(s => ({
                id: s.id,
                score: s.score,
                max_score: assessForNilai?.find(a => a.id === s.assessment_id)?.max_score || 100,
                assessment_title: assessForNilai?.find(a => a.id === s.assessment_id)?.title || '-',
                submitted_at: s.submitted_at,
              }));
              setRecentNilai(enriched);
            }
          }

          // Jadwal hari ini (RLS: event global + kelas yang diikuti)
          const { data: eventsData } = await supabase
            .from('calendar_events')
            .select('*')
            .eq('event_date', formatDateStr(new Date()))
            .order('created_at', { ascending: true });

          if (eventsData && eventsData.length > 0) {
            const eventClassroomIds = eventsData
              .map(e => e.classroom_id)
              .filter((id): id is string => !!id);
            const { data: eventClassrooms } = eventClassroomIds.length > 0
              ? await supabase.from('classrooms').select('id, nama').in('id', eventClassroomIds)
              : { data: null };

            setTodayEvents(eventsData.map(e => ({
              id: e.id,
              title: e.title,
              event_type: e.event_type,
              classroom_nama: e.classroom_id
                ? eventClassrooms?.find(c => c.id === e.classroom_id)?.nama
                : undefined,
            })));
          }
        }
      } catch (error) {
        console.error('Dashboard error:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // ============================================
  // ADMIN DASHBOARD
  // ============================================
  if (user?.role === 'admin') {
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-heading font-bold text-white">Dashboard Admin</h1>
            <p className="text-sm text-dark-400">Kelola seluruh data sekolah</p>
          </div>
        </div>

        {/* Statistik Utama */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Link href="/dashboard/guru" className="glass-card-hover group">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-500/20 flex items-center justify-center group-hover:bg-blue-500/30 transition-colors">
                <svg className="w-6 h-6 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
              </div>
              <div>
                <p className="text-sm text-dark-400">Total Guru</p>
                <p className="text-2xl font-bold text-white">{stats.totalGuru}</p>
              </div>
            </div>
          </Link>

          <Link href="/dashboard/siswa" className="glass-card-hover group">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-green-500/20 flex items-center justify-center group-hover:bg-green-500/30 transition-colors">
                <svg className="w-6 h-6 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
              </div>
              <div>
                <p className="text-sm text-dark-400">Total Siswa</p>
                <p className="text-2xl font-bold text-white">{stats.totalSiswa}</p>
              </div>
            </div>
          </Link>

          <Link href="/dashboard/kelas" className="glass-card-hover group">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-purple-500/20 flex items-center justify-center group-hover:bg-purple-500/30 transition-colors">
                <svg className="w-6 h-6 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                </svg>
              </div>
              <div>
                <p className="text-sm text-dark-400">Total Kelas</p>
                <p className="text-2xl font-bold text-white">{stats.totalKelas}</p>
              </div>
            </div>
          </Link>

          <Link href="/dashboard/mata-pelajaran" className="glass-card-hover group">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-orange-500/20 flex items-center justify-center group-hover:bg-orange-500/30 transition-colors">
                <svg className="w-6 h-6 text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
              </div>
              <div>
                <p className="text-sm text-dark-400">Mata Pelajaran</p>
                <p className="text-2xl font-bold text-white">{stats.totalMataPelajaran}</p>
              </div>
            </div>
          </Link>
        </div>

        <div className="glass-card">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-heading font-semibold text-white">Statistik Sekolah</h2>
              <p className="text-xs text-dark-400 mt-1">Ringkasan komposisi data sekolah</p>
            </div>
          </div>
          <BarChart
            data={[
              { label: 'Guru', value: stats.totalGuru, display: String(stats.totalGuru) },
              { label: 'Siswa', value: stats.totalSiswa, display: String(stats.totalSiswa) },
              { label: 'Kelas', value: stats.totalKelas, display: String(stats.totalKelas) },
              { label: 'Mapel', value: stats.totalMataPelajaran, display: String(stats.totalMataPelajaran) },
            ]}
          />
        </div>

        {/* Quick Actions */}
        <div className="glass-card">
          <h2 className="font-heading font-semibold text-white mb-4">Aksi Cepat</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Link href="/dashboard/guru" className="flex items-center gap-3 p-4 glass rounded-xl hover:bg-white/10 transition-all duration-300 group">
              <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center group-hover:bg-blue-500/30 transition-colors">
                <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
              </div>
              <span className="text-sm font-medium text-dark-300 group-hover:text-white transition-colors">Tambah Guru</span>
            </Link>
            <Link href="/dashboard/siswa" className="flex items-center gap-3 p-4 glass rounded-xl hover:bg-white/10 transition-all duration-300 group">
              <div className="w-10 h-10 rounded-lg bg-green-500/20 flex items-center justify-center group-hover:bg-green-500/30 transition-colors">
                <svg className="w-5 h-5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
              </div>
              <span className="text-sm font-medium text-dark-300 group-hover:text-white transition-colors">Tambah Siswa</span>
            </Link>
            <Link href="/dashboard/kelas" className="flex items-center gap-3 p-4 glass rounded-xl hover:bg-white/10 transition-all duration-300 group">
              <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center group-hover:bg-purple-500/30 transition-colors">
                <svg className="w-5 h-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
              </div>
              <span className="text-sm font-medium text-dark-300 group-hover:text-white transition-colors">Buat Kelas</span>
            </Link>
            <Link href="/dashboard/mata-pelajaran" className="flex items-center gap-3 p-4 glass rounded-xl hover:bg-white/10 transition-all duration-300 group">
              <div className="w-10 h-10 rounded-lg bg-orange-500/20 flex items-center justify-center group-hover:bg-orange-500/30 transition-colors">
                <svg className="w-5 h-5 text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
              </div>
              <span className="text-sm font-medium text-dark-300 group-hover:text-white transition-colors">Tambah Mata Pelajaran</span>
            </Link>
          </div>
        </div>

        {/* Info Ringkas */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="glass-card">
            <h2 className="font-heading font-semibold text-white mb-4">Ringkasan Sistem</h2>
            <div className="space-y-3">
              <div className="flex items-center justify-between py-3 border-b border-white/10">
                <span className="text-sm text-dark-400">Total Pengguna</span>
                <span className="font-medium text-white">{stats.totalGuru + stats.totalSiswa + 1}</span>
              </div>
              <div className="flex items-center justify-between py-3 border-b border-white/10">
                <span className="text-sm text-dark-400">Rasio Guru : Siswa</span>
                <span className="font-medium text-white">
                  {stats.totalSiswa > 0 ? `1 : ${Math.round(stats.totalSiswa / Math.max(stats.totalGuru, 1))}` : '-'}
                </span>
              </div>
              <div className="flex items-center justify-between py-3">
                <span className="text-sm text-dark-400">Rata-rata Siswa per Kelas</span>
                <span className="font-medium text-white">
                  {stats.totalKelas > 0 ? Math.round(stats.totalSiswa / stats.totalKelas) : 0}
                </span>
              </div>
            </div>
          </div>

          <div className="glass-card">
            <h2 className="font-heading font-semibold text-white mb-4">Yang Perlu Diperhatikan</h2>
            <div className="space-y-3">
              {stats.totalGuru === 0 && (
                <div className="flex items-center gap-3 p-3 glass rounded-xl">
                  <svg className="w-5 h-5 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                  <span className="text-sm text-amber-300">Belum ada guru terdaftar</span>
                </div>
              )}
              {stats.totalSiswa === 0 && (
                <div className="flex items-center gap-3 p-3 glass rounded-xl">
                  <svg className="w-5 h-5 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                  <span className="text-sm text-amber-300">Belum ada siswa terdaftar</span>
                </div>
              )}
              {stats.totalKelas === 0 && (
                <div className="flex items-center gap-3 p-3 glass rounded-xl">
                  <svg className="w-5 h-5 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                  <span className="text-sm text-amber-300">Belum ada kelas dibuat</span>
                </div>
              )}
              {stats.totalMataPelajaran === 0 && (
                <div className="flex items-center gap-3 p-3 glass rounded-xl">
                  <svg className="w-5 h-5 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                  <span className="text-sm text-amber-300">Belum ada mata pelajaran</span>
                </div>
              )}
              {stats.totalGuru > 0 && stats.totalSiswa > 0 && stats.totalKelas > 0 && stats.totalMataPelajaran > 0 && (
                <div className="flex items-center gap-3 p-3 glass rounded-xl">
                  <svg className="w-5 h-5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  <span className="text-sm text-green-300">Semua data sudah terisi dengan baik</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ============================================
  // GURU DASHBOARD
  // ============================================
  if (user?.role === 'guru') {
    const dayNames = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    const statCards = [
      { label: 'Kelas Diampu', value: stats.totalGuru, color: 'text-blue-400', bg: 'bg-blue-500/15', href: '/dashboard/kelas' },
      { label: 'Jumlah Siswa', value: stats.totalSiswa, color: 'text-green-400', bg: 'bg-green-500/15', href: '/dashboard/siswa' },
      { label: 'Materi Aktif', value: stats.totalMateri, color: 'text-purple-400', bg: 'bg-purple-500/15', href: '/dashboard/materi' },
      { label: 'Assessment Aktif', value: stats.totalAssessment, color: 'text-indigo-400', bg: 'bg-indigo-500/15', href: '/dashboard/assessment' },
      { label: 'Belum Dinilai', value: stats.assessmentBelumDinilai, color: 'text-amber-400', bg: 'bg-amber-500/15', href: '/dashboard/penilaian' },
      { label: 'Jadwal Mengajar', value: guruData.schedules.length, color: 'text-pink-400', bg: 'bg-pink-500/15', href: '/dashboard/jadwal' },
    ];

    return (
      <div className="space-y-6 animate-fade-in">
        <div>
          <h1 className="text-2xl font-heading font-bold text-white">Dashboard Guru</h1>
          <p className="text-sm text-dark-400 mt-1">Ringkasan kelas, pembelajaran, dan penilaian yang Anda ampu.</p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 md:gap-4">
          {statCards.map((card) => (
            <Link key={card.label} href={card.href} className="glass-card-hover group p-4">
              <div className={`w-10 h-10 rounded-xl ${card.bg} flex items-center justify-center mb-3`}>
                <span className={`text-xs font-bold ${card.color}`}>{String(card.value).slice(0, 2)}</span>
              </div>
              <p className="text-xs text-dark-400 truncate">{card.label}</p>
              <p className={`text-xl font-bold mt-1 ${card.color}`}>{card.value}</p>
            </Link>
          ))}
        </div>

        {stats.assessmentBelumDinilai > 0 && (
          <Link href="/dashboard/penilaian" className="block glass-card border-amber-500/30 hover:bg-amber-500/10 transition-all duration-300">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-amber-500/20 flex items-center justify-center text-amber-400 font-bold">!</div>
              <div>
                <p className="font-medium text-amber-300">Ada {stats.assessmentBelumDinilai} submission yang belum dinilai</p>
                <p className="text-sm text-amber-400/70">Klik untuk menuju halaman penilaian</p>
              </div>
            </div>
          </Link>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <div className="glass-card xl:col-span-2">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-heading font-semibold text-white">Progress Pembelajaran Kelas</h2>
              <Link href="/dashboard/progress" className="text-xs text-blue-400 hover:text-blue-300">Detail</Link>
            </div>
            {guruData.classProgress.length === 0 ? (
              <p className="text-sm text-dark-400">Belum ada kelas yang diampu.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {guruData.classProgress.slice(0, 6).map((item) => (
                  <div key={item.id} className="p-4 glass rounded-xl">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-medium text-white truncate">{item.nama}</p>
                      <span className="text-sm font-bold text-blue-400">{item.progress}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-white/10 overflow-hidden mt-3">
                      <div className="h-full rounded-full bg-blue-500" style={{ width: `${item.progress}%` }} />
                    </div>
                    <p className="text-xs text-dark-500 mt-2">{item.students} siswa · {item.materials} materi</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="glass-card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-heading font-semibold text-white">Jadwal Mengajar</h2>
              <Link href="/dashboard/jadwal" className="text-xs text-blue-400 hover:text-blue-300">Atur</Link>
            </div>
            {guruData.schedules.length === 0 ? (
              <p className="text-sm text-dark-400">Belum ada jadwal mengajar.</p>
            ) : (
              <div className="space-y-3">
                {guruData.schedules.map((item) => (
                  <div key={item.id} className="flex items-center gap-3 p-3 glass rounded-xl">
                    <div className="w-14 h-14 rounded-lg bg-blue-500/15 flex flex-col items-center justify-center shrink-0">
                      <span className="text-[10px] text-blue-300">{dayNames[item.day_of_week] || '-'}</span>
                      <span className="text-xs font-semibold text-white">{item.start_time}</span>
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-white truncate">{item.title}</p>
                      <p className="text-xs text-dark-400 truncate">{item.classroom_nama || 'Semua kelas'}{item.room ? ` · ${item.room}` : ''}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="glass-card xl:col-span-2">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="font-heading font-semibold text-white">Statistik Pembelajaran</h2>
                <p className="text-xs text-dark-400 mt-1">Progres penyelesaian materi per kelas</p>
              </div>
            </div>
            <BarChart
              data={guruData.classProgress.slice(0, 6).map((item) => ({
                label: item.nama,
                value: item.progress,
                display: `${item.progress}%`,
              }))}
            />
          </div>

          <div className="glass-card">
            <h2 className="font-heading font-semibold text-white mb-4">Siswa Membutuhkan Perhatian</h2>
            {guruData.attention.length === 0 ? (
              <p className="text-sm text-dark-400">Belum ada siswa dengan nilai rendah.</p>
            ) : (
              <div className="space-y-3">
                {guruData.attention.map((item) => (
                  <Link key={item.id} href="/dashboard/penilaian" className="flex items-center justify-between gap-3 p-3 glass rounded-xl hover:bg-white/10 transition-colors">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-white truncate">{item.nama}</p>
                      <p className="text-xs text-dark-400 truncate">{item.title}</p>
                    </div>
                    <span className="text-sm font-bold text-red-400 shrink-0">{item.ratio}%</span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="glass-card xl:col-span-2">
            <h2 className="font-heading font-semibold text-white mb-4">Aktivitas Terbaru</h2>
            {guruData.activities.length === 0 ? (
              <p className="text-sm text-dark-400">Belum ada aktivitas tercatat.</p>
            ) : (
              <div className="space-y-3">
                {guruData.activities.map((item) => (
                  <div key={item.id} className="flex items-start gap-3 p-3 glass rounded-xl">
                    <span className="w-2 h-2 rounded-full bg-blue-400 mt-2 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-white">{item.description || item.action}</p>
                      <p className="text-xs text-dark-500 mt-1">
                        {item.entity_type} · {new Date(item.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="glass-card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-heading font-semibold text-white">Pengumuman</h2>
              <Link href="/dashboard/pengumuman" className="text-xs text-blue-400 hover:text-blue-300">Lihat semua</Link>
            </div>
            {guruData.announcements.length === 0 ? (
              <p className="text-sm text-dark-400">Belum ada pengumuman.</p>
            ) : (
              <div className="space-y-3">
                {guruData.announcements.map((item) => (
                  <div key={item.id} className="p-3 glass rounded-xl">
                    <p className="text-sm font-medium text-white truncate">{item.title}</p>
                    <p className="text-xs text-dark-400 mt-1 line-clamp-2">{item.content}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ============================================
  // SISWA DASHBOARD
  // ============================================
  if (user?.role === 'siswa') {
    return (
      <div className="space-y-6 animate-fade-in">
        <h1 className="text-2xl font-heading font-bold text-white">Dashboard Siswa</h1>

        {/* Jadwal Hari Ini */}
        {todayEvents.length > 0 && (
          <div className="glass-card">
            <h2 className="font-heading font-semibold text-white mb-4">Jadwal Hari Ini</h2>
            <div className="space-y-3">
              {todayEvents.map((ev) => {
                const t = EVENT_TYPES[ev.event_type] || EVENT_TYPES.other;
                return (
                  <div key={ev.id} className="flex items-center gap-3 p-4 glass rounded-xl">
                    <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${t.color}`} />
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-white truncate">{ev.title}</h3>
                      <p className="text-xs text-dark-400">
                        {t.label}{ev.classroom_nama ? ` · ${ev.classroom_nama}` : ''}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Deadline Tugas */}
        {deadlines.length > 0 && (
          <div className="glass-card">
            <h2 className="font-heading font-semibold text-white mb-4">Deadline Mendatang</h2>
            <div className="space-y-3">
              {deadlines.map((d) => (
                <div key={d.id} className="flex items-center justify-between p-4 glass rounded-xl">
                  <div>
                    <h3 className="font-medium text-white">{d.title}</h3>
                    <p className="text-xs text-dark-400">{d.classroom_nama} - {d.type}</p>
                  </div>
                  <span className="text-sm font-medium text-amber-400">
                    {new Date(d.deadline).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Nilai Terbaru */}
        {recentNilai.length > 0 && (
          <div className="glass-card">
            <h2 className="font-heading font-semibold text-white mb-4">Nilai Terbaru</h2>
            <div className="space-y-3">
              {recentNilai.map((n) => (
                <div key={n.id} className="flex items-center justify-between p-4 glass rounded-xl">
                  <div>
                    <h3 className="font-medium text-white">{n.assessment_title}</h3>
                    <p className="text-xs text-dark-400">
                      {new Date(n.submitted_at).toLocaleDateString('id-ID')}
                    </p>
                  </div>
                  {n.score !== null ? (
                    <span className={`text-lg font-bold ${((n.score / n.max_score) * 100) >= 80 ? 'text-green-400' : ((n.score / n.max_score) * 100) >= 60 ? 'text-amber-400' : 'text-red-400'}`}>
                      {n.score}<span className="text-sm font-normal text-dark-400">/{n.max_score}</span>
                    </span>
                  ) : (
                    <span className="text-sm text-dark-500">Belum dinilai</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="glass-card">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-heading font-semibold text-white">Statistik Nilai Saya</h2>
              <p className="text-xs text-dark-400 mt-1">Persentase nilai dari assessment terbaru</p>
            </div>
          </div>
          <BarChart
            data={recentNilai.slice(0, 5).map((item) => {
              const percent = item.score === null
                ? 0
                : Math.round((Number(item.score) / Number(item.max_score || 100)) * 100);
              return {
                label: item.assessment_title,
                value: percent,
                display: item.score === null ? '-' : `${percent}%`,
              };
            })}
          />
        </div>

        {/* Pengumuman */}
        {recentAnnouncements.length > 0 && (
          <div className="glass-card">
            <h2 className="font-heading font-semibold text-white mb-4">Pengumuman Terbaru</h2>
            <div className="space-y-3">
              {recentAnnouncements.map((a) => (
                <div key={a.id} className="p-4 glass rounded-xl">
                  <h3 className="font-medium text-white">{a.title}</h3>
                  <p className="text-sm text-dark-300 mt-1">{a.content}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {deadlines.length === 0 && recentNilai.length === 0 && recentAnnouncements.length === 0 && todayEvents.length === 0 && (
          <div className="text-center py-16 glass-card">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-blue-500/20 mb-4">
              <svg className="w-8 h-8 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
            </div>
            <p className="text-lg font-medium text-white mb-1">Selamat belajar!</p>
            <p className="text-sm text-dark-400">Belum ada data yang ditampilkan</p>
          </div>
        )}
      </div>
    );
  }

  // ============================================
  // KAJUR DASHBOARD
  // ============================================
  if (user?.role === 'kajur') {
    const cards = [
      { label: 'Total Siswa RPL', value: stats.totalSiswa, href: '/dashboard/siswa', color: 'green' },
      { label: 'Total Guru RPL', value: stats.totalGuru, href: '/dashboard/guru', color: 'blue' },
      { label: 'Total Kelas', value: stats.totalKelas, href: '/dashboard/kelas', color: 'purple' },
      { label: 'Mapel Aktif', value: stats.totalMataPelajaran, href: '/dashboard/mata-pelajaran', color: 'orange' },
    ];

    return (
      <div className="space-y-6 animate-fade-in">
        <div>
          <h1 className="text-2xl font-heading font-bold text-white">Dashboard Kajur</h1>
          <p className="text-sm text-dark-400 mt-1">Monitoring Program Keahlian Rekayasa Perangkat Lunak</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {cards.map((card) => (
            <Link key={card.label} href={card.href} className="glass-card-hover group">
              <p className="text-sm text-dark-400">{card.label}</p>
              <p className="text-2xl font-bold text-white mt-2">{card.value}</p>
            </Link>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="glass-card">
            <h2 className="font-heading font-semibold text-white mb-4">Progress per Angkatan</h2>
            <div className="space-y-4">
              {[
                { label: 'Kelas X', value: kajurStats.siswaX },
                { label: 'Kelas XI', value: kajurStats.siswaXI },
                { label: 'Kelas XII', value: kajurStats.siswaXII },
              ].map((item) => (
                <div key={item.label}>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="text-dark-300">{item.label}</span>
                    <span className="text-white font-medium">{item.value} kelas</span>
                  </div>
                  <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-blue-500"
                      style={{ width: `${stats.totalKelas ? (item.value / stats.totalKelas) * 100 : 0}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-card">
            <h2 className="font-heading font-semibold text-white mb-4">Ringkasan Pembelajaran</h2>
            <div className="space-y-3">
              <div className="flex items-center justify-between py-2 border-b border-white/10">
                <span className="text-sm text-dark-400">Rata-rata nilai</span>
                <span className="font-medium text-white">{kajurStats.rataNilai}</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-white/10">
                <span className="text-sm text-dark-400">Penyelesaian materi</span>
                <span className="font-medium text-white">{kajurStats.progressMateri}%</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-white/10">
                <span className="text-sm text-dark-400">Assessment aktif</span>
                <span className="font-medium text-white">{kajurStats.assessmentAktif}</span>
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="text-sm text-dark-400">Kelas aktif</span>
                <span className="font-medium text-white">{kajurStats.kelasAktif}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="glass-card">
          <h2 className="font-heading font-semibold text-white mb-4">Monitoring Program</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'Materi', href: '/dashboard/monitoring/materi' },
              { label: 'Assessment', href: '/dashboard/monitoring/assessment' },
              { label: 'Submission', href: '/dashboard/monitoring/submission' },
              { label: 'Nilai', href: '/dashboard/monitoring/nilai' },
            ].map((item) => (
              <Link key={item.href} href={item.href} className="p-4 glass rounded-xl hover:bg-white/10 transition-colors text-sm text-dark-300 hover:text-white">
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ============================================
  // MENTOR EKSTERNAL DASHBOARD
  // ============================================
  if (user?.role === 'external_mentor') {
    return (
      <div className="space-y-6 animate-fade-in">
        <div>
          <h1 className="text-2xl font-heading font-bold text-white">Dashboard Mentor</h1>
          <p className="text-sm text-dark-400 mt-1">Ruang bimbingan siswa RPL</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {['Jadwal Konsultasi', 'Permintaan Bimbingan', 'Sesi Selesai', 'Siswa Dibimbing'].map((label) => (
            <div key={label} className="glass-card">
              <p className="text-sm text-dark-400">{label}</p>
              <p className="text-2xl font-bold text-white mt-2">0</p>
            </div>
          ))}
        </div>

        <div className="glass-card">
          <h2 className="font-heading font-semibold text-white mb-2">Modul bimbingan sedang disiapkan</h2>
          <p className="text-sm text-dark-400">
            Direktori mentor, penugasan, jadwal konsultasi, catatan sesi, dan tindak lanjut akan
            tersedia pada Sobat Mentor sesuai roadmap PRD.
          </p>
          <Link href="/dashboard/profil" className="btn-secondary mt-6 inline-block">
            Lihat Profil Saya
          </Link>
        </div>
      </div>
    );
  }

  return null;
}
