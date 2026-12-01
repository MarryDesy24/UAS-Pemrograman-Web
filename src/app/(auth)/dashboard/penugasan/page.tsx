'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { getCurrentUser } from '@/lib/auth';
import { User } from '@/lib/types';
import toast from 'react-hot-toast';

type Assignment = {
  id: string;
  teacher_id: string;
  subject_id: string;
  classroom_id: string;
  semester_id: string | null;
  assignment_status: string;
};

type Teacher = { id: string; profile_id: string; nama: string };
type Subject = { id: string; kode: string; nama: string };
type Classroom = { id: string; nama: string; kode: string };
type Semester = { id: string; semester_name: string; academic_year_id: string };

export default function PenugasanPage() {
  const [canManage, setCanManage] = useState(false);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Assignment | null>(null);
  const [form, setForm] = useState({
    teacher_id: '', subject_id: '', classroom_id: '', semester_id: '', assignment_status: 'active',
  });

  const fetchData = async () => {
    const currentUser = await getCurrentUser();
    setCanManage(currentUser?.role === 'admin' || currentUser?.role === 'kajur');

    const [assignRes, teacherRes, subjectRes, classRes, semesterRes, userRes] = await Promise.all([
      supabase.from('teaching_assignments').select('*').order('created_at', { ascending: false }),
      supabase.from('teachers').select('id, profile_id'),
      supabase.from('subjects').select('id, kode, nama').order('nama'),
      supabase.from('classrooms').select('id, nama, kode').order('nama'),
      supabase.from('semesters').select('id, semester_name, academic_year_id'),
      supabase.from('users').select('id, nama').eq('role', 'guru'),
    ]);

    const names = new Map((userRes.data || []).map((u: any) => [u.id, u.nama]));
    setTeachers((teacherRes.data || []).map((t: any) => ({
      ...t, nama: names.get(t.profile_id) || 'Guru',
    })));
    setSubjects(subjectRes.data || []);
    setClassrooms(classRes.data || []);
    setSemesters(semesterRes.data || []);
    setAssignments(assignRes.data || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const resetForm = () => setForm({
    teacher_id: '', subject_id: '', classroom_id: '', semester_id: '', assignment_status: 'active',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      teacher_id: form.teacher_id,
      subject_id: form.subject_id,
      classroom_id: form.classroom_id,
      semester_id: form.semester_id || null,
      assignment_status: form.assignment_status,
    };

    const { error } = editing
      ? await supabase.from('teaching_assignments').update(payload).eq('id', editing.id)
      : await supabase.from('teaching_assignments').insert(payload);

    if (error) {
      toast.error(`Gagal menyimpan penugasan: ${error.message}`);
      return;
    }
    toast.success(editing ? 'Penugasan diupdate' : 'Penugasan dibuat');
    setShowModal(false);
    setEditing(null);
    resetForm();
    fetchData();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Hapus penugasan ini?')) return;
    const { error } = await supabase.from('teaching_assignments').delete().eq('id', id);
    if (error) {
      toast.error(`Gagal menghapus: ${error.message}`);
      return;
    }
    toast.success('Penugasan dihapus');
    fetchData();
  };

  const teacherName = (id: string) => teachers.find((t) => t.id === id)?.nama || '-';
  const subjectName = (id: string) => subjects.find((s) => s.id === id)?.nama || '-';
  const className = (id: string) => classrooms.find((c) => c.id === id)?.nama || '-';

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-white">Penugasan Guru</h1>
          <p className="text-sm text-dark-400 mt-1">
            Tetapkan guru pada mata pelajaran dan kelas akademik (PRD 5.1, 9.3).
          </p>
        </div>
        {canManage && (
          <button
            onClick={() => { setEditing(null); resetForm(); setShowModal(true); }}
            className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
          >
            + Tambah Penugasan
          </button>
        )}
      </div>

      {!canManage && (
        <div className="glass-card border border-amber-500/30 p-4 text-sm text-amber-300">
          Hanya Admin dan Kajur yang dapat mengelola penugasan guru.
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-blue-500 border-t-transparent" />
        </div>
      ) : assignments.length === 0 ? (
        <div className="glass-card text-center py-12">
          <p className="text-white font-medium">Belum ada penugasan guru</p>
          <p className="text-sm text-dark-400 mt-2">Buat penugasan agar guru dapat mengelola kelas pembelajaran.</p>
        </div>
      ) : (
        <div className="glass-card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-xs text-dark-400 border-b border-white/10">
                <th className="py-3">Guru</th>
                <th className="py-3">Mata Pelajaran</th>
                <th className="py-3">Kelas</th>
                <th className="py-3">Semester</th>
                <th className="py-3">Status</th>
                {canManage && <th className="py-3">Aksi</th>}
              </tr>
            </thead>
            <tbody>
              {assignments.map((a) => (
                <tr key={a.id} className="border-b border-white/5">
                  <td className="py-3 text-white">{teacherName(a.teacher_id)}</td>
                  <td className="py-3 text-dark-300">{subjectName(a.subject_id)}</td>
                  <td className="py-3 text-dark-300">{className(a.classroom_id)}</td>
                  <td className="py-3 text-dark-300">
                    {semesters.find((s) => s.id === a.semester_id)?.semester_name || '-'}
                  </td>
                  <td className="py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      a.assignment_status === 'active'
                        ? 'bg-green-500/20 text-green-400'
                        : 'bg-white/10 text-dark-400'
                    }`}>{a.assignment_status}</span>
                  </td>
                  {canManage && (
                    <td className="py-3 flex gap-3">
                      <button
                        onClick={() => {
                          setEditing(a);
                          setForm({
                            teacher_id: a.teacher_id,
                            subject_id: a.subject_id,
                            classroom_id: a.classroom_id,
                            semester_id: a.semester_id || '',
                            assignment_status: a.assignment_status,
                          });
                          setShowModal(true);
                        }}
                        className="text-blue-400 hover:text-blue-300"
                      >
                        Edit
                      </button>
                      <button onClick={() => handleDelete(a.id)} className="text-red-600 hover:text-red-800">
                        Hapus
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <form onSubmit={handleSubmit} className="glass-card w-full max-w-lg space-y-4">
            <h2 className="text-lg font-semibold text-white">
              {editing ? 'Edit Penugasan' : 'Tambah Penugasan'}
            </h2>

            <div>
              <label className="block text-sm text-dark-300 mb-1">Guru</label>
              <select value={form.teacher_id} onChange={(e) => setForm({ ...form, teacher_id: e.target.value })} className="glass-input" required>
                <option value="">Pilih guru</option>
                {teachers.map((t) => <option key={t.id} value={t.id}>{t.nama}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-sm text-dark-300 mb-1">Mata Pelajaran</label>
              <select value={form.subject_id} onChange={(e) => setForm({ ...form, subject_id: e.target.value })} className="glass-input" required>
                <option value="">Pilih mapel</option>
                {subjects.map((s) => <option key={s.id} value={s.id}>{s.kode} · {s.nama}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-sm text-dark-300 mb-1">Kelas</label>
              <select value={form.classroom_id} onChange={(e) => setForm({ ...form, classroom_id: e.target.value })} className="glass-input" required>
                <option value="">Pilih kelas</option>
                {classrooms.map((c) => <option key={c.id} value={c.id}>{c.nama} ({c.kode})</option>)}
              </select>
            </div>

            <div>
              <label className="block text-sm text-dark-300 mb-1">Semester</label>
              <select value={form.semester_id} onChange={(e) => setForm({ ...form, semester_id: e.target.value })} className="glass-input">
                <option value="">Tanpa semester</option>
                {semesters.map((s) => <option key={s.id} value={s.id}>{s.semester_name}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-sm text-dark-300 mb-1">Status</label>
              <select value={form.assignment_status} onChange={(e) => setForm({ ...form, assignment_status: e.target.value })} className="glass-input">
                <option value="active">Aktif</option>
                <option value="inactive">Nonaktif</option>
                <option value="completed">Selesai</option>
              </select>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => { setShowModal(false); setEditing(null); resetForm(); }} className="px-4 py-2 text-dark-300 hover:bg-white/10 rounded-lg">
                Batal
              </button>
              <button type="submit" className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600">
                Simpan
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
