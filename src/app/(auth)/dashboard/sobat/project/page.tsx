'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { getCurrentUser } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { User } from '@/lib/types';

const STAGES = [
  { title: 'Memahami Kasus', description: 'Mengidentifikasi konteks, masalah, dan tujuan studi kasus.' },
  { title: 'Menganalisis Kebutuhan', description: 'Menyusun kebutuhan fungsional dan nonfungsional.' },
  { title: 'Mendesain Sistem', description: 'Membuat desain antarmuka, data, dan arsitektur sistem.' },
  { title: 'Mengimplementasikan', description: 'Membangun solusi sesuai desain yang disepakati.' },
  { title: 'Menguji', description: 'Melakukan pengujian fungsional dan perbaikan temuan.' },
  { title: 'Presentasi dan Refleksi', description: 'Menyampaikan hasil dan merefleksikan proses kerja tim.' },
];

const STATUS_LABEL: Record<string, string> = {
  planning: 'Perencanaan',
  active: 'Aktif',
  completed: 'Selesai',
  archived: 'Arsip',
  not_started: 'Belum dimulai',
  in_progress: 'Dalam pengerjaan',
  waiting_review: 'Menunggu review',
  revision: 'Revisi',
  approved: 'Disetujui',
  draft: 'Draf',
  published: 'Diterbitkan',
};

const STATUS_STYLE: Record<string, string> = {
  planning: 'bg-blue-500/15 text-blue-300 border-blue-500/25',
  active: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/25',
  completed: 'bg-green-500/15 text-green-300 border-green-500/25',
  archived: 'bg-white/10 text-dark-400 border-white/10',
  not_started: 'bg-white/10 text-dark-400 border-white/10',
  in_progress: 'bg-blue-500/15 text-blue-300 border-blue-500/25',
  waiting_review: 'bg-amber-500/15 text-amber-300 border-amber-500/25',
  revision: 'bg-red-500/15 text-red-300 border-red-500/25',
  approved: 'bg-green-500/15 text-green-300 border-green-500/25',
  draft: 'bg-white/10 text-dark-400 border-white/10',
  published: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/25',
};

const ROLE_LABEL: Record<string, string> = {
  analyst: 'Analis',
  programmer: 'Programmer',
  tester: 'Tester',
  documenter: 'Dokumentator',
};

type ProjectRow = {
  id: string;
  title: string;
  description?: string | null;
  objectives?: string | null;
  status: string;
  start_date?: string | null;
  deadline?: string | null;
  case_study_id?: string | null;
  learning_class_id: string;
  teacher_id: string;
  created_at: string;
};

type MilestoneRow = {
  id: string;
  project_id: string;
  title: string;
  description?: string | null;
  stage_number: number;
  deadline?: string | null;
  status: string;
};

type TeamMember = { name: string; role: string };

type TeamRow = {
  id: string;
  project_id: string;
  team_name: string;
  supervisor_teacher_id: string;
  supervisor_name: string;
  members: TeamMember[];
};

type SubmissionRow = {
  id: string;
  milestone_id: string;
  team_id: string;
  submitted_by?: string | null;
  file_url?: string | null;
  evidence_url?: string | null;
  status: string;
  feedback?: string | null;
  reviewed_at?: string | null;
  submitted_at: string;
};

type RubricRow = {
  id: string;
  project_id: string;
  rubric_name: string;
  criteria: any[];
  max_score: number;
};

type CaseStudyRow = {
  id: string;
  title: string;
  description?: string | null;
  industry_category?: string | null;
  difficulty_level: string;
  source_type: string;
  status: string;
};

type ClassRow = { id: string; class_name: string };

function formatDate(value?: string | null) {
  if (!value) return '-';
  return new Date(value).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`text-[10px] font-medium px-2 py-1 rounded-full border ${STATUS_STYLE[status] || STATUS_STYLE.planning}`}>
      {STATUS_LABEL[status] || status}
    </span>
  );
}

export default function SobatProjectPage() {
  const [user, setUser] = useState<User | null>(null);
  const [teacherId, setTeacherId] = useState<string | null>(null);
  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [milestones, setMilestones] = useState<MilestoneRow[]>([]);
  const [teams, setTeams] = useState<TeamRow[]>([]);
  const [submissions, setSubmissions] = useState<SubmissionRow[]>([]);
  const [rubrics, setRubrics] = useState<RubricRow[]>([]);
  const [caseStudies, setCaseStudies] = useState<CaseStudyRow[]>([]);
  const [classes, setClasses] = useState<ClassRow[]>([]);
  const [teachers, setTeachers] = useState<{ id: string; nama: string }[]>([]);
  const [myTeamIds, setMyTeamIds] = useState<Set<string>>(new Set());
  const [submittingMilestone, setSubmittingMilestone] = useState<string | null>(null);
  const [submitForm, setSubmitForm] = useState({ file_url: '', evidence_url: '' });
  const [activeTab, setActiveTab] = useState<'projects' | 'cases' | 'review'>('projects');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    objectives: '',
    teacher_id: '',
    learning_class_id: '',
    case_study_id: '',
    start_date: '',
    deadline: '',
  });
  const [reviewText, setReviewText] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState('');

  const canManage = user?.role === 'guru' || user?.role === 'admin';

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    const current = await getCurrentUser();
    setUser(current);
    if (!current) {
      setLoading(false);
      return;
    }

    let tid: string | null = null;
    let sid: string | null = null;

    if (current.role === 'guru') {
      const { data } = await supabase
        .from('teachers')
        .select('id')
        .eq('profile_id', current.id)
        .maybeSingle();
      tid = data?.id ?? null;
      setTeacherId(tid);
    }

    if (current.role === 'siswa') {
      const { data } = await supabase
        .from('students')
        .select('id')
        .eq('profile_id', current.id)
        .maybeSingle();
      sid = data?.id ?? null;
    }

    const [projectsRes, casesRes, classesRes, teachersRes, guruNamesRes] = await Promise.all([
      supabase.from('projects').select('*').order('created_at', { ascending: false }),
      supabase.from('case_studies').select('*').order('created_at', { ascending: false }),
      supabase.from('learning_classes').select('id, class_name').order('class_name'),
      supabase.from('teachers').select('id, profile_id'),
      supabase.from('users').select('id, nama').eq('role', 'guru'),
    ]);

    if (projectsRes.error) {
      setLoadError(projectsRes.error.message);
    }
    if (casesRes.error) setLoadError((prev) => prev || casesRes.error!.message);
    if (classesRes.error) setLoadError((prev) => prev || classesRes.error!.message);

    const guruName = new Map((guruNamesRes.data || []).map((item) => [item.id as string, item.nama as string]));
    setTeachers((teachersRes.data || []).map((item) => ({
      id: item.id,
      nama: guruName.get(item.profile_id) || 'Guru',
    })));

    let projectList = (projectsRes.data || []) as ProjectRow[];
    if (current.role === 'guru' && tid) {
      projectList = projectList.filter((project) => project.teacher_id === tid);
    }
    if (current.role === 'siswa') {
      if (!sid) {
        projectList = [];
      } else {
        const { data: member } = await supabase
          .from('learning_class_members')
          .select('learning_class_id')
          .eq('student_id', sid)
          .eq('status', 'active');
        const classIds = (member || []).map((item) => item.learning_class_id);
        projectList = projectList.filter((project) => classIds.includes(project.learning_class_id));
      }
    }
    setProjects(projectList);
    setCaseStudies((casesRes.data || []) as CaseStudyRow[]);
    setClasses((classesRes.data || []) as ClassRow[]);

    const ids = projectList.map((project) => project.id);
    if (ids.length === 0) {
      setMilestones([]);
      setTeams([]);
      setMyTeamIds(new Set());
      setSubmissions([]);
      setRubrics([]);
      setLoading(false);
      return;
    }

    const [milestonesRes, teamsRes, rubricsRes] = await Promise.all([
      supabase.from('milestones').select('*').in('project_id', ids).order('stage_number'),
      supabase.from('project_teams').select('*').in('project_id', ids).order('team_name'),
      supabase.from('rubrics').select('*').in('project_id', ids),
    ]);

    const milestoneList = (milestonesRes.data || []) as MilestoneRow[];
    const milestoneIds = milestoneList.map((item) => item.id);
    setMilestones(milestoneList);
    setRubrics((rubricsRes.data || []) as RubricRow[]);

    let submissionList: SubmissionRow[] = [];
    if (milestoneIds.length > 0) {
      const submissionsRes = await supabase
        .from('milestone_submissions')
        .select('*')
        .in('milestone_id', milestoneIds)
        .order('submitted_at', { ascending: false });
      submissionList = (submissionsRes.data || []) as SubmissionRow[];
    }

    const teamList = (teamsRes.data || []) as Omit<TeamRow, 'supervisor_name' | 'members'>[];
    let allowedTeamIds = new Set(teamList.map((team) => team.id));
    if (teamList.length > 0) {
      const teamIds = teamList.map((team) => team.id);
      const supervisorIds = teamList.map((team) => team.supervisor_teacher_id);
      const [membersRes, supervisorsRes] = await Promise.all([
        supabase.from('team_members').select('team_id, student_id, member_role').in('team_id', teamIds),
        supabase.from('teachers').select('id, profile_id').in('id', supervisorIds),
      ]);
      const studentsRes = membersRes.data?.length
        ? await supabase
            .from('students')
            .select('id, profile_id')
            .in('id', membersRes.data.map((member) => member.student_id))
        : { data: [] as any[] };
      const profileIds = Array.from(
        new Set([
          ...(supervisorsRes.data || []).map((item) => item.profile_id),
          ...(studentsRes.data || []).map((item) => item.profile_id),
        ])
      );
      const usersRes = profileIds.length
        ? await supabase.from('users').select('id, nama').in('id', profileIds)
        : { data: [] as any[] };
      const userName = new Map((usersRes.data || []).map((item) => [item.id as string, item.nama as string]));
      const teacherProfile = new Map((supervisorsRes.data || []).map((item) => [item.id as string, item.profile_id as string]));
      const studentProfile = new Map((studentsRes.data || []).map((item) => [item.id as string, item.profile_id as string]));

      if (current.role === 'siswa' && sid) {
        allowedTeamIds = new Set(
          (membersRes.data || [])
            .filter((member) => member.student_id === sid)
            .map((member) => member.team_id)
        );
      }
      setMyTeamIds(allowedTeamIds);

      setTeams(
        teamList
          .filter((team) => allowedTeamIds.has(team.id))
          .map((team) => ({
          ...team,
          supervisor_name: userName.get(teacherProfile.get(team.supervisor_teacher_id) || '') || 'Guru pembimbing',
          members: (membersRes.data || [])
            .filter((member) => member.team_id === team.id)
            .map((member) => ({
              name: userName.get(studentProfile.get(member.student_id) || '') || 'Anggota tim',
              role: ROLE_LABEL[member.member_role] || member.member_role,
            })),
        }))
      );
    } else {
      setMyTeamIds(new Set());
      setTeams([]);
    }

    setSubmissions(
      current.role === 'siswa'
        ? submissionList.filter((submission) => allowedTeamIds.has(submission.team_id))
        : submissionList
    );

    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const milestoneMap = useMemo(
    () => new Map(milestones.map((item) => [item.id, item])),
    [milestones]
  );
  const teamMap = useMemo(() => new Map(teams.map((item) => [item.id, item])), [teams]);
  const caseMap = useMemo(() => new Map(caseStudies.map((item) => [item.id, item])), [caseStudies]);
  const selectedProject = projects.find((project) => project.id === selectedId) || null;
  const selectedMilestones = milestones.filter((item) => item.project_id === selectedId);
  const selectedTeams = teams.filter((team) => team.project_id === selectedId);
  const selectedSubmissions = submissions.filter((submission) => {
    const milestone = milestoneMap.get(submission.milestone_id);
    return milestone?.project_id === selectedId;
  });
  const selectedRubrics = rubrics.filter((rubric) => rubric.project_id === selectedId);
  const pendingSubmissions = submissions.filter((item) => item.status === 'waiting_review');

  const summary = {
    total: projects.length,
    active: projects.filter((project) => project.status === 'active').length,
    pending: pendingSubmissions.length,
    completed: projects.filter((project) => project.status === 'completed').length,
  };

  const openCreate = (caseStudyId = '') => {
    setForm({
      title: caseMap.get(caseStudyId)?.title || '',
      description: '',
      objectives: '',
      teacher_id: teachers[0]?.id || '',
      learning_class_id: classes[0]?.id || '',
      case_study_id: caseStudyId,
      start_date: '',
      deadline: '',
    });
    setShowCreate(true);
  };

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.title.trim() || !form.learning_class_id) {
      toast.error('Judul dan kelas pembelajaran wajib diisi');
      return;
    }
    if (user?.role === 'guru' && !teacherId) {
      toast.error('Data guru belum terhubung. Hubungi admin terlebih dahulu.');
      return;
    }
    if (user?.role === 'admin' && !form.teacher_id) {
      toast.error('Pilih guru pembimbing terlebih dahulu.');
      return;
    }

    setSaving(true);
    const { data: created, error } = await supabase
      .from('projects')
      .insert({
        title: form.title.trim(),
        description: form.description.trim() || null,
        objectives: form.objectives.trim() || null,
        learning_class_id: form.learning_class_id,
        case_study_id: form.case_study_id || null,
        teacher_id: user?.role === 'guru' ? teacherId : form.teacher_id,
        start_date: form.start_date || null,
        deadline: form.deadline || null,
        status: 'planning',
      })
      .select()
      .single();

    if (error || !created) {
      toast.error(error?.message || 'Gagal membuat projek');
      setSaving(false);
      return;
    }

    const { error: milestoneError } = await supabase.from('milestones').insert(
      STAGES.map((stage, index) => ({
        project_id: created.id,
        title: stage.title,
        description: stage.description,
        stage_number: index + 1,
        status: 'not_started',
      }))
    );

    if (milestoneError) {
      toast.error(`Projek dibuat, tetapi milestone gagal: ${milestoneError.message}`);
    } else {
      toast.success('Projek berhasil dibuat');
    }
    setShowCreate(false);
    setSaving(false);
    await load();
  };

  const handleMilestoneStatus = async (milestone: MilestoneRow, status: string) => {
    const { error } = await supabase.from('milestones').update({ status }).eq('id', milestone.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success('Status milestone diperbarui');
    await load();
  };

  const handleReview = async (submission: SubmissionRow, status: 'approved' | 'revision') => {
    const feedback = (reviewText[submission.id] || '').trim();
    if (status === 'revision' && !feedback) {
      toast.error('Feedback wajib diisi untuk revisi');
      return;
    }
    const { error } = await supabase
      .from('milestone_submissions')
      .update({
        status,
        feedback: feedback || null,
        reviewed_by: user?.id ?? null,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', submission.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    const milestone = milestoneMap.get(submission.milestone_id);
    if (milestone) {
      await supabase.from('milestones').update({ status }).eq('id', milestone.id);
    }
    toast.success(status === 'approved' ? 'Pengumpulan disetujui' : 'Permintaan revisi dikirim');
    await load();
  };

  const handleSubmitMilestone = async (event: React.FormEvent) => {
    event.preventDefault();
    const team = selectedTeams.find((item) => myTeamIds.has(item.id));
    if (!team) {
      toast.error('Anda belum bergabung dalam tim pada projek ini.');
      return;
    }
    if (!submitForm.file_url.trim() && !submitForm.evidence_url.trim()) {
      toast.error('Isi tautan dokumen atau bukti terlebih dahulu.');
      return;
    }

    setSaving(true);
    const { error } = await supabase.from('milestone_submissions').insert({
      milestone_id: submittingMilestone,
      team_id: team.id,
      submitted_by: user?.id ?? null,
      file_url: submitForm.file_url.trim() || null,
      evidence_url: submitForm.evidence_url.trim() || null,
      status: 'waiting_review',
    });
    setSaving(false);

    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success('Pengumpulan terkirim. Menunggu review guru.');
    setSubmittingMilestone(null);
    await load();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center gap-2 text-sm text-dark-400">
        <Link href="/dashboard/sobat" className="hover:text-blue-400 transition-colors">Sobat</Link>
        <span>/</span>
        <span className="text-white">Sobat Project</span>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-heading font-bold text-white">Sobat Project</h1>
          <p className="text-sm text-dark-400 mt-1 max-w-2xl">
            {canManage
              ? 'Buat dan kelola projek pembelajaran berbasis studi kasus dengan enam tahap pengembangan, tim, milestone, pengumpulan, feedback, dan rubrik penilaian.'
              : 'Kerjakan projek yang diberikan guru: ikuti enam tahapan, kumpulkan hasil setiap milestone, dan lihat feedbacknya.'}
          </p>
        </div>
        {canManage && (
          <button onClick={() => openCreate()} className="btn-primary shrink-0">
            + Buat Projek
          </button>
        )}
      </div>

      {loadError && (
        <div className="glass-card border border-amber-500/30 text-sm text-amber-300">
          {loadError}
        </div>
      )}

      {selectedProject ? (
        <div className="space-y-6">
          <button onClick={() => setSelectedId(null)} className="btn-secondary inline-flex items-center gap-2">
            <span>←</span> Kembali ke daftar projek
          </button>

          <div className="glass-card">
            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-xl font-bold text-white">{selectedProject.title}</h2>
                  <StatusBadge status={selectedProject.status} />
                </div>
                <p className="text-sm text-dark-300 mt-2 max-w-3xl">
                  {selectedProject.description || 'Belum ada deskripsi projek.'}
                </p>
                <p className="text-sm text-dark-400 mt-2">
                  <span className="text-dark-500">Tujuan:</span>{' '}
                  {selectedProject.objectives || 'Belum ada tujuan projek.'}
                </p>
              </div>
              <div className="text-sm text-dark-400 space-y-1 md:text-right shrink-0">
                <p>Kelas: {classes.find((item) => item.id === selectedProject.learning_class_id)?.class_name || '-'}</p>
                <p>Studi kasus: {caseMap.get(selectedProject.case_study_id || '')?.title || '-'}</p>
                <p>Mulai: {formatDate(selectedProject.start_date)} · Deadline: {formatDate(selectedProject.deadline)}</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <div className="xl:col-span-2 space-y-6">
              <div className="glass-card">
                <h3 className="font-heading font-semibold text-white mb-4">Enam Tahapan Projek</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {STAGES.map((stage, index) => {
                    const milestone = selectedMilestones.find((item) => item.stage_number === index + 1);
                    return (
                      <div key={stage.title} className="p-4 glass rounded-xl">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <span className="w-8 h-8 rounded-lg bg-blue-500/15 text-blue-300 flex items-center justify-center text-sm font-bold">
                              {index + 1}
                            </span>
                            <div>
                              <p className="text-sm font-medium text-white">{stage.title}</p>
                              <p className="text-xs text-dark-400 mt-1">{stage.description}</p>
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 mt-3">
                          {milestone ? <StatusBadge status={milestone.status} /> : <span className="text-[10px] text-dark-500">Milestone belum dibuat</span>}
                          <span className="text-xs text-dark-500">Deadline: {formatDate(milestone?.deadline)}</span>
                        </div>
                        {milestone && canManage && (
                          <select
                            value={milestone.status}
                            onChange={(event) => handleMilestoneStatus(milestone, event.target.value)}
                            className="glass-input mt-3 text-xs py-2"
                          >
                            {['not_started', 'in_progress', 'waiting_review', 'revision', 'approved'].map((status) => (
                              <option key={status} value={status}>{STATUS_LABEL[status]}</option>
                            ))}
                          </select>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="glass-card">
                <h3 className="font-heading font-semibold text-white mb-4">Milestone & Deadline</h3>
                {!canManage && selectedTeams.length === 0 && (
                  <p className="text-xs text-amber-300 mb-3">Anda belum bergabung dalam tim projek ini. Hubungi guru pembimbing.</p>
                )}
                {selectedMilestones.length === 0 ? (
                  <p className="text-sm text-dark-400">Belum ada milestone pada projek ini.</p>
                ) : (
                  <div className="space-y-2">
                    {selectedMilestones.map((milestone) => (
                      <div key={milestone.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 glass rounded-xl">
                        <div>
                          <p className="text-sm font-medium text-white">{milestone.title}</p>
                          <p className="text-xs text-dark-400 mt-1">{milestone.description || '-'}</p>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 shrink-0">
                          <span className="text-xs text-dark-400">{formatDate(milestone.deadline)}</span>
                          <StatusBadge status={milestone.status} />
                          {!canManage && selectedTeams.length > 0 && (
                            <button
                              onClick={() => {
                                setSubmittingMilestone(milestone.id);
                                setSubmitForm({ file_url: '', evidence_url: '' });
                              }}
                              className="text-xs text-blue-400 hover:text-blue-300"
                            >
                              Kumpulkan
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-6">
              <div className="glass-card">
                <h3 className="font-heading font-semibold text-white mb-4">Tim & Anggota</h3>
                {selectedTeams.length === 0 ? (
                  <p className="text-sm text-dark-400">Belum ada tim pada projek ini.</p>
                ) : (
                  <div className="space-y-4">
                    {selectedTeams.map((team) => (
                      <div key={team.id} className="p-4 glass rounded-xl">
                        <p className="text-sm font-semibold text-white">{team.team_name}</p>
                        <p className="text-xs text-dark-400 mt-1">Guru pembimbing: {team.supervisor_name}</p>
                        <div className="mt-3 space-y-2">
                          {team.members.length === 0 ? (
                            <p className="text-xs text-dark-500">Belum ada anggota.</p>
                          ) : (
                            team.members.map((member, index) => (
                              <div key={`${member.name}-${index}`} className="flex items-center justify-between text-xs">
                                <span className="text-dark-300">{member.name}</span>
                                <span className="text-blue-300">{member.role}</span>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="glass-card">
                <h3 className="font-heading font-semibold text-white mb-4">Rubrik Penilaian</h3>
                {selectedRubrics.length === 0 ? (
                  <p className="text-sm text-dark-400">Belum ada rubrik pada projek ini.</p>
                ) : (
                  <div className="space-y-4">
                    {selectedRubrics.map((rubric) => (
                      <div key={rubric.id} className="p-4 glass rounded-xl">
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-sm font-semibold text-white">{rubric.rubric_name}</p>
                          <span className="text-xs text-blue-300">Maks {Number(rubric.max_score)}</span>
                        </div>
                        <div className="mt-3 space-y-2">
                          {(Array.isArray(rubric.criteria) ? rubric.criteria : []).map((criterion: any, index: number) => (
                            <div key={index} className="flex items-center justify-between gap-3 text-xs">
                              <span className="text-dark-300">
                                {criterion?.criterion || criterion?.name || criterion?.label || `Kriteria ${index + 1}`}
                              </span>
                              <span className="text-dark-400">{criterion?.max_score ?? criterion?.weight ?? '-'}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="glass-card">
                <h3 className="font-heading font-semibold text-white mb-4">Pengumpulan & Feedback</h3>
                {selectedSubmissions.length === 0 ? (
                  <p className="text-sm text-dark-400">Belum ada pengumpulan pada projek ini.</p>
                ) : (
                  <div className="space-y-3">
                    {selectedSubmissions.map((submission) => (
                      <div key={submission.id} className="p-4 glass rounded-xl space-y-2">
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-sm font-medium text-white">
                            {milestoneMap.get(submission.milestone_id)?.title || 'Milestone'}
                          </p>
                          <StatusBadge status={submission.status} />
                        </div>
                        <p className="text-xs text-dark-400">
                          Tim: {teamMap.get(submission.team_id)?.team_name || '-'} · {formatDate(submission.submitted_at)}
                        </p>
                        {(submission.file_url || submission.evidence_url) && (
                          <div className="flex flex-wrap gap-3 text-xs">
                            {submission.file_url && (
                              <a href={submission.file_url} target="_blank" rel="noreferrer" className="text-blue-400 hover:text-blue-300">Dokumen</a>
                            )}
                            {submission.evidence_url && (
                              <a href={submission.evidence_url} target="_blank" rel="noreferrer" className="text-blue-400 hover:text-blue-300">Bukti</a>
                            )}
                          </div>
                        )}
                        {submission.feedback && (
                          <p className="text-xs text-amber-300">Feedback: {submission.feedback}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Projek', value: summary.total, color: 'text-blue-400' },
              { label: 'Projek Aktif', value: summary.active, color: 'text-emerald-400' },
              { label: 'Menunggu Review', value: summary.pending, color: 'text-amber-400' },
              { label: 'Projek Selesai', value: summary.completed, color: 'text-green-400' },
            ].map((item) => (
              <div key={item.label} className="glass-card">
                <p className="text-sm text-dark-400">{item.label}</p>
                <p className={`text-2xl font-bold mt-2 ${item.color}`}>{item.value}</p>
              </div>
            ))}
          </div>

          <div className="glass-card p-0 overflow-hidden">
            <div className="flex flex-wrap gap-1 border-b border-white/10 px-4 pt-4">
              {[
                { key: 'projects', label: canManage ? 'Daftar Projek' : 'Projek Saya' },
                { key: 'cases', label: 'Bank Studi Kasus' },
                ...(canManage ? [{ key: 'review', label: 'Review Pengumpulan' }] : []),
              ].map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key as typeof activeTab)}
                  className={`px-4 py-3 text-sm font-medium rounded-t-lg transition-all duration-300 ${
                    activeTab === tab.key
                      ? 'text-blue-400 border-b-2 border-blue-400 bg-blue-500/10'
                      : 'text-dark-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="p-4 md:p-6">
              {activeTab === 'projects' && (
                projects.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-white font-medium">Belum ada projek</p>
                    <p className="text-sm text-dark-400 mt-2">
                      {canManage ? 'Klik Buat Projek untuk memulai projek pertama Anda.' : 'Projek akan muncul setelah guru membuatnya.'}
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {projects.map((project) => {
                      const projectMilestones = milestones.filter((item) => item.project_id === project.id);
                      const approved = projectMilestones.filter((item) => item.status === 'approved').length;
                      const progress = projectMilestones.length ? Math.round((approved / projectMilestones.length) * 100) : 0;
                      return (
                        <div key={project.id} className="glass rounded-xl p-5 hover:bg-white/5 transition-colors">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <h3 className="text-base font-semibold text-white truncate">{project.title}</h3>
                              <p className="text-xs text-dark-400 mt-1">
                                {caseMap.get(project.case_study_id || '')?.title || 'Tanpa studi kasus'}
                              </p>
                            </div>
                            <StatusBadge status={project.status} />
                          </div>
                          <p className="text-sm text-dark-300 mt-3 line-clamp-2">
                            {project.description || 'Belum ada deskripsi projek.'}
                          </p>
                          <div className="mt-4">
                            <div className="flex items-center justify-between text-xs mb-1">
                              <span className="text-dark-400">Progres milestone</span>
                              <span className="text-white">{progress}%</span>
                            </div>
                            <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                              <div className="h-full rounded-full bg-blue-500" style={{ width: `${progress}%` }} />
                            </div>
                          </div>
                          <div className="flex items-center justify-between gap-3 mt-4">
                            <span className="text-xs text-dark-400">Deadline: {formatDate(project.deadline)}</span>
                            <button onClick={() => setSelectedId(project.id)} className="text-sm text-blue-400 hover:text-blue-300 transition-colors">
                              Lihat Detail →
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )
              )}

              {activeTab === 'cases' && (
                caseStudies.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-white font-medium">Belum ada studi kasus</p>
                    <p className="text-sm text-dark-400 mt-2">Bank studi kasus akan terisi oleh guru dan mitra industri.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {caseStudies.map((study) => (
                      <div key={study.id} className="glass rounded-xl p-5">
                        <div className="flex items-start justify-between gap-3">
                          <h3 className="text-sm font-semibold text-white">{study.title}</h3>
                          <StatusBadge status={study.status} />
                        </div>
                        <p className="text-xs text-dark-400 mt-2 line-clamp-3">{study.description || 'Tanpa deskripsi.'}</p>
                        <div className="flex flex-wrap items-center gap-2 mt-3 text-[10px] text-dark-500">
                          <span className="px-2 py-1 rounded-full border border-white/10">{study.industry_category || 'Umum'}</span>
                          <span className="px-2 py-1 rounded-full border border-white/10">{study.difficulty_level}</span>
                          <span className="px-2 py-1 rounded-full border border-white/10">{study.source_type}</span>
                        </div>
                        {canManage && (
                          <button onClick={() => openCreate(study.id)} className="mt-4 text-sm text-blue-400 hover:text-blue-300 transition-colors">
                            Buat projek dari kasus ini →
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )
              )}

              {activeTab === 'review' && (
                pendingSubmissions.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-white font-medium">Tidak ada pengumpulan menunggu review</p>
                    <p className="text-sm text-dark-400 mt-2">Pengumpulan siswa akan muncul di sini untuk dinilai.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {pendingSubmissions.map((submission) => {
                      const milestone = milestoneMap.get(submission.milestone_id);
                      const project = projects.find((item) => item.id === milestone?.project_id);
                      return (
                        <div key={submission.id} className="glass rounded-xl p-5">
                          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                            <div>
                              <p className="text-sm font-semibold text-white">{milestone?.title || 'Milestone'}</p>
                              <p className="text-xs text-dark-400 mt-1">
                                {project?.title || '-'} · Tim {teamMap.get(submission.team_id)?.team_name || '-'} · {formatDate(submission.submitted_at)}
                              </p>
                            </div>
                            <StatusBadge status={submission.status} />
                          </div>
                          {(submission.file_url || submission.evidence_url) && (
                            <div className="flex flex-wrap gap-4 mt-3 text-xs">
                              {submission.file_url && <a href={submission.file_url} target="_blank" rel="noreferrer" className="text-blue-400 hover:text-blue-300">Lihat dokumen</a>}
                              {submission.evidence_url && <a href={submission.evidence_url} target="_blank" rel="noreferrer" className="text-blue-400 hover:text-blue-300">Lihat bukti</a>}
                            </div>
                          )}
                          {canManage ? (
                            <>
                              <textarea
                                value={reviewText[submission.id] || ''}
                                onChange={(event) => setReviewText((prev) => ({ ...prev, [submission.id]: event.target.value }))}
                                placeholder="Tulis feedback untuk tim..."
                                className="glass-input mt-4 min-h-[80px] w-full"
                              />
                              <div className="flex flex-wrap gap-3 mt-3">
                                <button onClick={() => handleReview(submission, 'approved')} className="btn-primary">Setujui</button>
                                <button onClick={() => handleReview(submission, 'revision')} className="btn-secondary">Minta Revisi</button>
                                {project && (
                                  <button onClick={() => setSelectedId(project.id)} className="text-sm text-blue-400 hover:text-blue-300">Lihat projek</button>
                                )}
                              </div>
                            </>
                          ) : (
                            <button onClick={() => project && setSelectedId(project.id)} className="mt-4 text-sm text-blue-400 hover:text-blue-300">
                              Lihat projek →
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )
              )}
            </div>
          </div>
        </>
      )}

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={() => setShowCreate(false)}>
          <div className="glass-strong rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-heading font-bold text-white">Buat Projek Baru</h2>
              <button onClick={() => setShowCreate(false)} className="text-dark-400 hover:text-white text-2xl leading-none" aria-label="Tutup">×</button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-dark-300 mb-1">Judul Projek</label>
                <input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} className="glass-input" required />
              </div>
              {user?.role === 'admin' && (
                <div>
                  <label className="block text-sm font-medium text-dark-300 mb-1">Guru Pembimbing</label>
                  <select value={form.teacher_id} onChange={(event) => setForm({ ...form, teacher_id: event.target.value })} className="glass-input" required>
                    <option value="">Pilih guru</option>
                    {teachers.map((item) => <option key={item.id} value={item.id}>{item.nama}</option>)}
                  </select>
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-dark-300 mb-1">Kelas Pembelajaran</label>
                <select value={form.learning_class_id} onChange={(event) => setForm({ ...form, learning_class_id: event.target.value })} className="glass-input" required>
                  <option value="">Pilih kelas</option>
                  {classes.map((item) => <option key={item.id} value={item.id}>{item.class_name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-dark-300 mb-1">Studi Kasus (opsional)</label>
                <select value={form.case_study_id} onChange={(event) => setForm({ ...form, case_study_id: event.target.value })} className="glass-input">
                  <option value="">Tanpa studi kasus</option>
                  {caseStudies.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-dark-300 mb-1">Deskripsi</label>
                <textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} className="glass-input min-h-[80px]" />
              </div>
              <div>
                <label className="block text-sm font-medium text-dark-300 mb-1">Tujuan Projek</label>
                <textarea value={form.objectives} onChange={(event) => setForm({ ...form, objectives: event.target.value })} className="glass-input min-h-[80px]" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-dark-300 mb-1">Tanggal Mulai</label>
                  <input type="date" value={form.start_date} onChange={(event) => setForm({ ...form, start_date: event.target.value })} className="glass-input" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-dark-300 mb-1">Deadline</label>
                  <input type="date" value={form.deadline} onChange={(event) => setForm({ ...form, deadline: event.target.value })} className="glass-input" />
                </div>
              </div>
              <p className="text-xs text-dark-500">Enam milestone otomatis dibuat sesuai tahapan projek.</p>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowCreate(false)} className="btn-secondary">Batal</button>
                <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Menyimpan...' : 'Simpan Projek'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {submittingMilestone && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={() => setSubmittingMilestone(null)}>
          <div className="glass-strong rounded-2xl w-full max-w-lg p-6" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-heading font-bold text-white">Kumpulkan Milestone</h2>
              <button onClick={() => setSubmittingMilestone(null)} className="text-dark-400 hover:text-white text-2xl leading-none" aria-label="Tutup">×</button>
            </div>
            <p className="text-sm text-dark-400 mb-4">
              {milestoneMap.get(submittingMilestone)?.title || 'Milestone'}
            </p>
            <form onSubmit={handleSubmitMilestone} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-dark-300 mb-1">Tautan Dokumen</label>
                <input
                  type="url"
                  value={submitForm.file_url}
                  onChange={(event) => setSubmitForm({ ...submitForm, file_url: event.target.value })}
                  placeholder="https://..."
                  className="glass-input"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-dark-300 mb-1">Tautan Bukti (opsional)</label>
                <input
                  type="url"
                  value={submitForm.evidence_url}
                  onChange={(event) => setSubmitForm({ ...submitForm, evidence_url: event.target.value })}
                  placeholder="https://..."
                  className="glass-input"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setSubmittingMilestone(null)} className="btn-secondary">Batal</button>
                <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Mengirim...' : 'Kirim Pengumpulan'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
