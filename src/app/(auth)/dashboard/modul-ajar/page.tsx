'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { getCurrentUser } from '@/lib/auth';
import { Classroom, Module, User } from '@/lib/types';
import toast from 'react-hot-toast';

export default function ModulAjarPage() {
  const [user, setUser] = useState<User | null>(null);
  const [modules, setModules] = useState<Module[]>([]);
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [materialCounts, setMaterialCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Module | null>(null);
  const [form, setForm] = useState({
    classroom_id: '',
    title: '',
    description: '',
    learning_objectives: '',
    prerequisite: '',
    materi_pokok: '',
    pertanyaan_pemantik: '',
  });

  const canManage = user?.role === 'guru' || user?.role === 'admin' || user?.role === 'kajur';

  const fetchData = async () => {
    const currentUser = await getCurrentUser();
    setUser(currentUser);

    const [modulRes, kelasRes, materiRes] = await Promise.all([
      supabase.from('modules').select('*').order('created_at', { ascending: true }),
      currentUser?.role === 'guru'
        ? supabase.from('classrooms').select('*').eq('guru_id', currentUser.id).order('nama')
        : supabase.from('classrooms').select('*').order('nama'),
      supabase.from('materials').select('module_id'),
    ]);

    const counts: Record<string, number> = {};
    (materiRes.data || []).forEach((m: any) => {
      if (m.module_id) counts[m.module_id] = (counts[m.module_id] || 0) + 1;
    });
    setMaterialCounts(counts);

    let visible = modulRes.data || [];
    if (currentUser?.role === 'guru') {
      const ids = new Set((kelasRes.data || []).map((c) => c.id));
      visible = visible.filter((m) => m.classroom_id && ids.has(m.classroom_id));
    }
    if (currentUser?.role === 'siswa') {
      const { data: member } = await supabase
        .from('classroom_members')
        .select('classroom_id')
        .eq('student_id', currentUser.id);
      const ids = new Set((member || []).map((m: any) => m.classroom_id));
      visible = visible.filter((m) => m.classroom_id && ids.has(m.classroom_id));
    }

    setModules(visible);
    setClassrooms(kelasRes.data || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const resetForm = () => setForm({
    classroom_id: '', title: '', description: '', learning_objectives: '',
    prerequisite: '', materi_pokok: '', pertanyaan_pemantik: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      classroom_id: form.classroom_id || null,
      subject_id: classrooms.find((c) => c.id === form.classroom_id)?.subject_id || '',
      teacher_id: user?.id || '',
      title: form.title,
      description: form.description || null,
      learning_objectives: form.learning_objectives || null,
      prerequisite: form.prerequisite || null,
      materi_pokok: form.materi_pokok || null,
      pertanyaan_pemantik: form.pertanyaan_pemantik || null,
    };

    if (!payload.subject_id || !payload.teacher_id) {
      toast.error('Pilih kelas terlebih dahulu');
      return;
    }

    const { error } = editing
      ? await supabase.from('modules').update(payload).eq('id', editing.id)
      : await supabase.from('modules').insert(payload);

    if (error) {
      toast.error(`Gagal menyimpan bab: ${error.message}`);
      return;
    }

    toast.success(editing ? 'Bab berhasil diupdate' : 'Bab berhasil dibuat');
    setShowModal(false);
    setEditing(null);
    resetForm();
    fetchData();
  };

  const handleEdit = (mod: Module) => {
    setEditing(mod);
    setForm({
      classroom_id: mod.classroom_id || '',
      title: mod.title,
      description: mod.description || '',
      learning_objectives: mod.learning_objectives || '',
      prerequisite: mod.prerequisite || '',
      materi_pokok: mod.materi_pokok || '',
      pertanyaan_pemantik: mod.pertanyaan_pemantik || '',
    });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Yakin ingin menghapus bab ini? Materi di dalamnya tidak ikut terhapus.')) return;
    const { error } = await supabase.from('modules').delete().eq('id', id);
    if (error) {
      toast.error(`Gagal menghapus bab: ${error.message}`);
      return;
    }
    toast.success('Bab dihapus');
    fetchData();
  };

  const classroomName = (id?: string) => classrooms.find((c) => c.id === id)?.nama || 'Umum';

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-white">Modul Ajar (Bab)</h1>
          <p className="text-sm text-dark-400 mt-1">
            Susun bab pembelajaran, lalu tambahkan materi pada setiap bab.
          </p>
        </div>
        {canManage && (
          <button
            onClick={() => { setEditing(null); resetForm(); setShowModal(true); }}
            className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
          >
            + Tambah Bab
          </button>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-blue-500 border-t-transparent" />
        </div>
      ) : modules.length === 0 ? (
        <div className="glass-card text-center py-12">
          <p className="text-white font-medium">Belum ada bab pembelajaran</p>
          <p className="text-sm text-dark-400 mt-2">
            {canManage ? 'Klik Tambah Bab untuk membuat bab pertama.' : 'Guru belum membuat bab untuk kelas Anda.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {modules.map((mod, index) => (
            <div key={mod.id} className="glass-card-hover flex flex-col">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400 font-medium">
                    Bab {index + 1}
                  </span>
                  <h2 className="font-semibold text-white mt-2">{mod.title}</h2>
                </div>
                <span className="text-xs text-dark-400">{classroomName(mod.classroom_id)}</span>
              </div>

              <p className="text-sm text-dark-400 mt-2 line-clamp-3">
                {mod.description || mod.learning_objectives || 'Belum ada deskripsi bab.'}
              </p>

              <div className="mt-4 flex items-center gap-3 text-xs text-dark-400">
                <span>{materialCounts[mod.id] || 0} materi</span>
                <span>·</span>
                <span>{new Date(mod.created_at).toLocaleDateString('id-ID')}</span>
              </div>

              <div className="mt-4 flex flex-wrap gap-3 pt-3 border-t border-white/10">
                <Link
                  href={`/dashboard/materi?bab=${mod.id}`}
                  className="text-sm text-blue-400 hover:text-blue-300"
                >
                  Lihat Materi
                </Link>
                {canManage && (
                  <>
                    <button onClick={() => handleEdit(mod)} className="text-sm text-amber-400 hover:text-amber-300">Edit</button>
                    <button onClick={() => handleDelete(mod.id)} className="text-sm text-red-600 hover:text-red-800">Hapus</button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <form onSubmit={handleSubmit} className="glass-card w-full max-w-lg space-y-4 max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-semibold text-white">
              {editing ? 'Edit Bab' : 'Buat Bab Baru'}
            </h2>

            <div>
              <label className="block text-sm text-dark-300 mb-1">Kelas</label>
              <select
                value={form.classroom_id}
                onChange={(e) => setForm({ ...form, classroom_id: e.target.value })}
                className="glass-input"
                required
              >
                <option value="">Pilih kelas</option>
                {classrooms.map((c) => (
                  <option key={c.id} value={c.id}>{c.nama}</option>
                ))}
              </select>
            </div>

            {[
              { key: 'title', label: 'Judul Bab', required: true },
              { key: 'description', label: 'Deskripsi' },
              { key: 'learning_objectives', label: 'Tujuan Pembelajaran' },
              { key: 'prerequisite', label: 'Kompetensi Awal / Prasyarat' },
              { key: 'materi_pokok', label: 'Materi Pokok' },
              { key: 'pertanyaan_pemantik', label: 'Pertanyaan Pemantik' },
            ].map((field) => (
              <div key={field.key}>
                <label className="block text-sm text-dark-300 mb-1">{field.label}</label>
                <input
                  type="text"
                  value={(form as any)[field.key]}
                  onChange={(e) => setForm({ ...form, [field.key]: e.target.value })}
                  className="glass-input"
                  required={field.required}
                />
              </div>
            ))}

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => { setShowModal(false); setEditing(null); resetForm(); }}
                className="px-4 py-2 text-dark-300 hover:bg-white/10 rounded-lg"
              >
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
