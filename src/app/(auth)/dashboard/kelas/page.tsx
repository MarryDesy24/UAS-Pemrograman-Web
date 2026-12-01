
'use client';

import { useEffect, useState, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { Classroom, User, Subject } from '@/lib/types';
import { getCurrentUser } from '@/lib/auth';
import toast from 'react-hot-toast';
import QRCode from 'qrcode';

// ============================================
// TYPES & HELPERS
// ============================================

type EnrichedClassroom = Classroom & {
  guru_nama?: string;
  subject_nama?: string;
  member_count?: number;
};

type ClassroomMember = User & {
  joined_at?: string;
};

const INITIAL_FORM = {
  nama: '',
  kode: '',
  guru_id: '',
  subject_id: '',
  semester: 'Ganjil',
  tahun_ajaran: '2024/2025',
};

const showError = (message: string, error: unknown) => {
  console.error(message, error);
  toast.error(message);
};

// ============================================
// ADMIN: FULL CRUD
// ============================================

function AdminKelasView() {
  const [classrooms, setClassrooms] = useState<EnrichedClassroom[]>([]);
  const [guruList, setGuruList] = useState<User[]>([]);
  const [subjectList, setSubjectList] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingKelas, setEditingKelas] = useState<Classroom | null>(null);
  const [formData, setFormData] = useState(INITIAL_FORM);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);

    try {
      const [classroomsRes, guruRes, subjectRes] = await Promise.all([
        supabase.from('classrooms').select('*').order('nama'),
        supabase.from('users').select('*').eq('role', 'guru').order('nama'),
        supabase.from('subjects').select('*').order('nama'),
      ]);

      if (classroomsRes.error) throw classroomsRes.error;
      if (guruRes.error) throw guruRes.error;
      if (subjectRes.error) throw subjectRes.error;

      const gurus = guruRes.data || [];
      const subjects = subjectRes.data || [];

      const enriched = (classroomsRes.data || []).map((kelas) => ({
        ...kelas,
        guru_nama: gurus.find((g) => g.id === kelas.guru_id)?.nama,
        subject_nama: subjects.find((s) => s.id === kelas.subject_id)?.nama,
      }));

      setClassrooms(enriched);
      setGuruList(gurus);
      setSubjectList(subjects);
    } catch (error) {
      showError('Gagal mengambil data kelas', error);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData(INITIAL_FORM);
    setEditingKelas(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (saving) return;

    setSaving(true);

    try {
      const payload = {
        nama: formData.nama.trim(),
        kode: formData.kode.trim().toUpperCase(),
        guru_id: formData.guru_id,
        subject_id: formData.subject_id,
        semester: formData.semester,
        tahun_ajaran: formData.tahun_ajaran.trim(),
      };

      if (editingKelas) {
        const { error } = await supabase
          .from('classrooms')
          .update(payload)
          .eq('id', editingKelas.id);

        if (error) throw error;

        toast.success('Kelas berhasil diperbarui');
      } else {
        const { error } = await supabase
          .from('classrooms')
          .insert(payload);

        if (error) throw error;

        toast.success('Kelas berhasil ditambahkan');
      }

      setShowModal(false);
      resetForm();
      await fetchData();
    } catch (error) {
      showError('Gagal menyimpan data kelas', error);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (kelas: Classroom) => {
    setEditingKelas(kelas);

    setFormData({
      nama: kelas.nama,
      kode: kelas.kode,
      guru_id: kelas.guru_id,
      subject_id: kelas.subject_id,
      semester: kelas.semester,
      tahun_ajaran: kelas.tahun_ajaran,
    });

    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Yakin ingin menghapus kelas ini?')) return;

    try {
      const { error } = await supabase
        .from('classrooms')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast.success('Kelas berhasil dihapus');
      await fetchData();
    } catch (error) {
      showError('Gagal menghapus kelas', error);
    }
  };

  return (
    <div className="space-y-6">

      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">
          Manajemen Kelas
        </h1>

        <button
          onClick={() => {
            resetForm();
            setShowModal(true);
          }}
          className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
        >
          + Tambah Kelas
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-blue-500 border-t-transparent" />
        </div>
      ) : (
        <div className="glass-card overflow-x-auto">
          <table className="w-full">
            <thead className="bg-white/5 border-b border-white/10">
              <tr>
                {['No', 'Kode', 'Nama', 'Guru', 'Mata Pelajaran', 'Semester', 'Aksi'].map((item) => (
                  <th key={item} className="px-6 py-3 text-left text-xs font-medium text-dark-400 uppercase whitespace-nowrap">
                    {item}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-white/5">
              {classrooms.map((kelas, index) => (
                <tr key={kelas.id} className="hover:bg-white/5">
                  <td className="px-6 py-4 text-sm text-white">{index + 1}</td>
                  <td className="px-6 py-4 text-sm text-white font-medium">{kelas.kode}</td>
                  <td className="px-6 py-4 text-sm text-white">{kelas.nama}</td>
                  <td className="px-6 py-4 text-sm text-dark-400">{kelas.guru_nama || '-'}</td>
                  <td className="px-6 py-4 text-sm text-dark-400">{kelas.subject_nama || '-'}</td>
                  <td className="px-6 py-4 text-sm text-dark-400">
                    {kelas.semester} {kelas.tahun_ajaran}
                  </td>
                  <td className="px-6 py-4 text-sm whitespace-nowrap space-x-3">
                    <button
                      onClick={() => handleEdit(kelas)}
                      className="text-blue-400 hover:text-blue-300"
                    >
                      Edit
                    </button>

                    <button
                      onClick={() => handleDelete(kelas.id)}
                      className="text-red-400 hover:text-red-300"
                    >
                      Hapus
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {classrooms.length === 0 && (
            <div className="text-center py-12 text-dark-400">
              Belum ada data kelas
            </div>
          )}
        </div>
      )}

      {/* MODAL TAMBAH / EDIT */}

      {showModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="glass-card w-full max-w-md max-h-[90vh] overflow-y-auto">

            <h2 className="text-lg font-semibold text-white mb-4">
              {editingKelas ? 'Edit Kelas' : 'Tambah Kelas'}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">

              <div>
                <label className="block text-sm text-dark-300 mb-1">
                  Kode Kelas
                </label>
                <input
                  type="text"
                  value={formData.kode}
                  onChange={(e) => setFormData({ ...formData, kode: e.target.value.toUpperCase() })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg outline-none"
                  placeholder="KLS-001"
                  required
                />
              </div>

              <div>
                <label className="block text-sm text-dark-300 mb-1">
                  Nama Kelas
                </label>
                <input
                  type="text"
                  value={formData.nama}
                  onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg outline-none"
                  placeholder="Kelas X RPL 1"
                  required
                />
              </div>

              <div>
                <label className="block text-sm text-dark-300 mb-1">Guru</label>
                <select
                  value={formData.guru_id}
                  onChange={(e) => setFormData({ ...formData, guru_id: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg outline-none"
                  required
                >
                  <option value="">Pilih Guru</option>
                  {guruList.map((g) => (
                    <option key={g.id} value={g.id}>{g.nama}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm text-dark-300 mb-1">Mata Pelajaran</label>
                <select
                  value={formData.subject_id}
                  onChange={(e) => setFormData({ ...formData, subject_id: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg outline-none"
                  required
                >
                  <option value="">Pilih Mata Pelajaran</option>
                  {subjectList.map((s) => (
                    <option key={s.id} value={s.id}>{s.nama}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-dark-300 mb-1">Semester</label>
                  <select
                    value={formData.semester}
                    onChange={(e) => setFormData({ ...formData, semester: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg outline-none"
                  >
                    <option value="Ganjil">Ganjil</option>
                    <option value="Genap">Genap</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm text-dark-300 mb-1">Tahun Ajaran</label>
                  <input
                    type="text"
                    value={formData.tahun_ajaran}
                    onChange={(e) => setFormData({ ...formData, tahun_ajaran: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg outline-none"
                    placeholder="2024/2025"
                    required
                  />
                </div>
              </div>

              <div className="flex gap-3 justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    resetForm();
                  }}
                  className="px-4 py-2 text-dark-300 hover:bg-white/10 rounded-lg"
                >
                  Batal
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50"
                >
                  {saving ? 'Menyimpan...' : editingKelas ? 'Update' : 'Simpan'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================
// GURU: VIEW CLASSES + MANAGE STUDENTS + QR
// ============================================

function GuruKelasView() {
  const [classrooms, setClassrooms] = useState<EnrichedClassroom[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedKelas, setSelectedKelas] = useState<EnrichedClassroom | null>(null);
  const [members, setMembers] = useState<ClassroomMember[]>([]);
  const [membersLoading, setMembersLoading] = useState(false);

  const [showAddStudent, setShowAddStudent] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [allSiswa, setAllSiswa] = useState<User[]>([]);

  const [showQR, setShowQR] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [qrKode, setQrKode] = useState('');

  const [showEditModal, setShowEditModal] = useState(false);
  const [subjectList, setSubjectList] = useState<Subject[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [assignedSubjects, setAssignedSubjects] = useState<Subject[]>([]);
  const [createForm, setCreateForm] = useState({
    nama: '', kode: '', subject_id: '', semester: 'Ganjil', tahun_ajaran: '2026/2027',
    newSubjectKode: '', newSubjectNama: '',
  });

  const [saving, setSaving] = useState(false);

  const [editForm, setEditForm] = useState({
    nama: '',
    kode: '',
    subject_id: '',
    semester: 'Ganjil',
    tahun_ajaran: '',
  });

  useEffect(() => {
    fetchClassrooms();
  }, []);

  const fetchClassrooms = async () => {
    setLoading(true);

    try {
      const { data: authData, error: authError } = await supabase.auth.getUser();

      if (authError) throw authError;
      if (!authData.user) throw new Error('Pengguna belum login');

      const [classroomsRes, subjectRes, teacherRes] = await Promise.all([
        supabase
          .from('classrooms')
          .select('*')
          .eq('guru_id', authData.user.id)
          .order('nama'),

        supabase.from('subjects').select('*').order('nama'),
        supabase.from('teachers').select('id').eq('profile_id', authData.user.id).maybeSingle(),
      ]);

      if (classroomsRes.error) throw classroomsRes.error;
      if (subjectRes.error) throw subjectRes.error;

      const subjects = subjectRes.data || [];
      let assignedIds = new Set<string>(
        subjects.filter((s: any) => s.owner_id === authData.user.id).map((s: any) => s.id)
      );

      if (teacherRes.data) {
        const { data: assignments } = await supabase
          .from('teaching_assignments')
          .select('subject_id')
          .eq('teacher_id', teacherRes.data.id);
        (assignments || []).forEach((a: any) => assignedIds.add(a.subject_id));
      }

      if (assignedIds.size > 0) {
        setAssignedSubjects(subjects.filter((s: any) => assignedIds.has(s.id)));
      } else {
        setAssignedSubjects(subjects);
      }

      const enriched = await Promise.all(
        (classroomsRes.data || []).map(async (kelas) => {
          const { count, error } = await supabase
            .from('classroom_members')
            .select('*', { count: 'exact', head: true })
            .eq('classroom_id', kelas.id);

          if (error) throw error;

          return {
            ...kelas,
            subject_nama: subjects.find((s) => s.id === kelas.subject_id)?.nama,
            member_count: count || 0,
          };
        })
      );

      setClassrooms(enriched);
      setSubjectList(subjects);
    } catch (error) {
      showError('Gagal mengambil data kelas', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchMembers = async (classroomId: string) => {
    setMembersLoading(true);

    try {
      const { data: memberData, error: memberError } = await supabase
        .from('classroom_members')
        .select('*')
        .eq('classroom_id', classroomId);

      if (memberError) throw memberError;

      if (!memberData || memberData.length === 0) {
        setMembers([]);
        return;
      }

      const studentIds = memberData.map((m) => m.student_id);

      const { data: usersData, error: usersError } = await supabase
        .from('users')
        .select('*')
        .in('id', studentIds);

      if (usersError) throw usersError;

      const enriched = memberData
        .map((m) => {
          const student = usersData?.find((u) => u.id === m.student_id);

          if (!student) return null;

          return {
            ...student,
            joined_at: m.joined_at,
          };
        })
        .filter((m): m is ClassroomMember => m !== null);

      setMembers(enriched);
    } catch (error) {
      showError('Gagal mengambil anggota kelas', error);
    } finally {
      setMembersLoading(false);
    }
  };

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    const { data: authData } = await supabase.auth.getUser();
    if (!authData.user) {
      toast.error('Sesi berakhir. Silakan login kembali.');
      return;
    }

    setSaving(true);
    try {
      let subjectId = createForm.subject_id;

      if (subjectId === '__new__') {
        if (!createForm.newSubjectKode.trim() || !createForm.newSubjectNama.trim()) {
          throw new Error('Kode dan nama mata pelajaran baru wajib diisi');
        }

        const { data: newSubject, error: subjectError } = await supabase
          .from('subjects')
          .insert({
            kode: createForm.newSubjectKode.trim().toUpperCase(),
            nama: createForm.newSubjectNama.trim(),
            deskripsi: 'Mata pelajaran yang dibuat guru',
            owner_id: authData.user.id,
            is_active: true,
          })
          .select('id')
          .single();

        if (subjectError) throw subjectError;
        subjectId = newSubject.id;
      }

      const { error } = await supabase.from('classrooms').insert({
        nama: createForm.nama.trim(),
        kode: createForm.kode.trim().toUpperCase(),
        guru_id: authData.user.id,
        subject_id: subjectId,
        semester: createForm.semester,
        tahun_ajaran: createForm.tahun_ajaran.trim(),
        status: 'active',
      });

      if (error) throw error;

      toast.success('Kelas berhasil dibuat');
      setShowCreateModal(false);
      setCreateForm({
        nama: '', kode: '', subject_id: '', semester: 'Ganjil', tahun_ajaran: '2026/2027',
        newSubjectKode: '', newSubjectNama: '',
      });
      await fetchClassrooms();
    } catch (error: any) {
      toast.error(`Gagal membuat kelas: ${error?.message || 'unknown error'}`);
    } finally {
      setSaving(false);
    }
  };

  const handleSelectKelas = async (kelas: EnrichedClassroom) => {
    setSelectedKelas(kelas);
    await fetchMembers(kelas.id);
  };

  const generateQR = async (kode: string) => {
    try {
      const joinUrl = `${window.location.origin}/join?join=${encodeURIComponent(kode)}`;

      const url = await QRCode.toDataURL(joinUrl, {
        width: 256,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#ffffff',
        },
      });

      setQrDataUrl(url);
      setQrKode(kode);
      setShowQR(true);
    } catch (error) {
      showError('Gagal membuat QR Code', error);
    }
  };

  const copyKode = async (kode: string) => {
    try {
      await navigator.clipboard.writeText(kode);
      toast.success('Kode kelas berhasil disalin');
    } catch (error) {
      showError('Gagal menyalin kode kelas', error);
    }
  };

  const fetchAllSiswa = async () => {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('role', 'siswa')
        .order('nama');

      if (error) throw error;

      setAllSiswa(data || []);
    } catch (error) {
      showError('Gagal mengambil data siswa', error);
    }
  };

  const handleOpenAddStudent = async () => {
    setShowAddStudent(true);
    setSearchQuery('');
    setSearchResults([]);
    await fetchAllSiswa();
  };

  const handleSearchStudent = (query: string) => {
    setSearchQuery(query);

    if (!query.trim()) {
      setSearchResults([]);
      return;
    }

    const q = query.toLowerCase();

    const filtered = allSiswa.filter(
      (s) =>
        !members.some((m) => m.id === s.id) &&
        (
          (s.nama || '').toLowerCase().includes(q) ||
          (s.email || '').toLowerCase().includes(q)
        )
    );

    setSearchResults(filtered);
  };

  const handleAddStudent = async (studentId: string) => {
    if (!selectedKelas) return;

    try {
      const { data: existing, error: checkError } = await supabase
        .from('classroom_members')
        .select('id')
        .eq('classroom_id', selectedKelas.id)
        .eq('student_id', studentId)
        .maybeSingle();

      if (checkError) throw checkError;

      if (existing) {
        toast.error('Siswa sudah terdaftar di kelas ini');
        return;
      }

      const { error } = await supabase
        .from('classroom_members')
        .insert({
          classroom_id: selectedKelas.id,
          student_id: studentId,
        });

      if (error) throw error;

      toast.success('Siswa berhasil ditambahkan');
      setShowAddStudent(false);

      await fetchMembers(selectedKelas.id);
      await fetchClassrooms();
    } catch (error) {
      showError('Gagal menambahkan siswa', error);
    }
  };

  const handleRemoveStudent = async (studentId: string) => {
    if (!selectedKelas) return;

    if (!confirm('Yakin ingin mengeluarkan siswa dari kelas ini?')) return;

    try {
      const { error } = await supabase
        .from('classroom_members')
        .delete()
        .eq('classroom_id', selectedKelas.id)
        .eq('student_id', studentId);

      if (error) throw error;

      toast.success('Siswa berhasil dikeluarkan');

      await fetchMembers(selectedKelas.id);
      await fetchClassrooms();
    } catch (error) {
      showError('Gagal mengeluarkan siswa', error);
    }
  };

  const handleOpenEdit = () => {
    if (!selectedKelas) return;

    setEditForm({
      nama: selectedKelas.nama,
      kode: selectedKelas.kode,
      subject_id: selectedKelas.subject_id,
      semester: selectedKelas.semester,
      tahun_ajaran: selectedKelas.tahun_ajaran,
    });

    setShowEditModal(true);
  };

  const handleUpdateClass = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedKelas || saving) return;

    setSaving(true);

    try {
      const payload = {
        nama: editForm.nama.trim(),
        kode: editForm.kode.trim().toUpperCase(),
        subject_id: editForm.subject_id,
        semester: editForm.semester,
        tahun_ajaran: editForm.tahun_ajaran.trim(),
      };

      const { error } = await supabase
        .from('classrooms')
        .update(payload)
        .eq('id', selectedKelas.id);

      if (error) throw error;

      toast.success('Kelas berhasil diperbarui');
      setShowEditModal(false);

      setSelectedKelas({
        ...selectedKelas,
        ...payload,
        subject_nama: subjectList.find((s) => s.id === payload.subject_id)?.nama,
      });

      await fetchClassrooms();
    } catch (error) {
      showError('Gagal memperbarui kelas', error);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteClass = async () => {
    if (!selectedKelas) return;

    if (!confirm(`Yakin ingin menghapus kelas "${selectedKelas.nama}"?`)) return;

    try {
      const { error } = await supabase
        .from('classrooms')
        .delete()
        .eq('id', selectedKelas.id);

      if (error) throw error;

      toast.success('Kelas berhasil dihapus');

      setSelectedKelas(null);
      setMembers([]);

      await fetchClassrooms();
    } catch (error) {
      showError('Gagal menghapus kelas', error);
    }
  };

  // DETAIL KELAS GURU

  if (selectedKelas) {
    return (
      <div className="space-y-6">

        <div className="flex items-center gap-4 flex-wrap">
          <button
            onClick={() => {
              setSelectedKelas(null);
              setMembers([]);
            }}
            className="p-2 hover:bg-white/10 rounded-lg"
          >
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>

          <div className="flex-1 min-w-0">
            <h1 className="text-2xl font-bold text-white">{selectedKelas.nama}</h1>
            <p className="text-dark-400">
              {selectedKelas.subject_nama} · {selectedKelas.semester} {selectedKelas.tahun_ajaran}
            </p>
          </div>

          <button
            onClick={handleOpenEdit}
            className="px-4 py-2 bg-blue-500/20 text-blue-400 rounded-lg"
          >
            Edit
          </button>

          <button
            onClick={handleDeleteClass}
            className="px-4 py-2 bg-red-500/20 text-red-400 rounded-lg"
          >
            Hapus
          </button>
        </div>

        {/* INFORMASI KELAS */}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

          <div className="glass-card">
            <h2 className="font-semibold text-white mb-4">Kode Kelas</h2>

            <div className="flex items-center gap-3">
              <div className="flex-1 px-4 py-3 bg-white/5 rounded-lg border border-white/10 font-mono text-xl text-white tracking-widest text-center">
                {selectedKelas.kode}
              </div>

              <button
                onClick={() => copyKode(selectedKelas.kode)}
                className="p-3 bg-blue-500/20 rounded-lg"
                title="Salin kode"
              >
                <span className="text-blue-400">Salin</span>
              </button>

              <button
                onClick={() => generateQR(selectedKelas.kode)}
                className="p-3 bg-purple-500/20 rounded-lg"
                title="Tampilkan QR Code"
              >
                <span className="text-purple-400">QR</span>
              </button>
            </div>

            <p className="text-xs text-dark-400 mt-3">
              Bagikan kode ini kepada siswa untuk bergabung ke kelas.
            </p>
          </div>

          <div className="glass-card">
            <h2 className="font-semibold text-white mb-4">Statistik Kelas</h2>

            <div className="flex items-center justify-between py-2">
              <span className="text-sm text-dark-400">Total Siswa</span>
              <span className="text-lg font-bold text-white">{members.length}</span>
            </div>

            <div className="flex items-center justify-between py-2">
              <span className="text-sm text-dark-400">Kode Kelas</span>
              <span className="font-mono text-white">{selectedKelas.kode}</span>
            </div>
          </div>

        </div>

        {/* DAFTAR SISWA */}

        <div className="glass-card">

          <div className="flex items-center justify-between mb-4 gap-3">
            <h2 className="font-semibold text-white">
              Daftar Siswa ({members.length})
            </h2>

            <button
              onClick={handleOpenAddStudent}
              className="px-4 py-2 bg-green-500 text-white rounded-lg text-sm"
            >
              + Tambah Siswa
            </button>
          </div>

          {membersLoading ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-6 w-6 border-2 border-blue-500 border-t-transparent" />
            </div>
          ) : members.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-white/5">
                  <tr>
                    {['No', 'Nama', 'Email', 'Bergabung', 'Aksi'].map((item) => (
                      <th key={item} className="px-4 py-3 text-left text-xs text-dark-400 uppercase whitespace-nowrap">
                        {item}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody className="divide-y divide-white/5">
                  {members.map((siswa, idx) => (
                    <tr key={siswa.id} className="hover:bg-white/5">
                      <td className="px-4 py-3 text-sm text-white">{idx + 1}</td>
                      <td className="px-4 py-3 text-sm text-white">{siswa.nama}</td>
                      <td className="px-4 py-3 text-sm text-dark-400">{siswa.email}</td>
                      <td className="px-4 py-3 text-sm text-dark-400">
                        {siswa.joined_at
                          ? new Date(siswa.joined_at).toLocaleDateString('id-ID')
                          : '-'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => handleRemoveStudent(siswa.id)}
                          className="text-red-400 hover:text-red-300 text-sm"
                        >
                          Keluarkan
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-8 text-dark-400">
              Belum ada siswa di kelas ini.
            </div>
          )}

        </div>

        {/* MODAL TAMBAH SISWA */}

        {showAddStudent && (
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="glass-card w-full max-w-lg max-h-[80vh] flex flex-col">

              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-white">
                  Tambah Siswa ke Kelas
                </h2>

                <button
                  onClick={() => setShowAddStudent(false)}
                  className="text-dark-400"
                >
                  ✕
                </button>
              </div>

              <input
                type="text"
                placeholder="Cari nama atau email siswa..."
                value={searchQuery}
                onChange={(e) => handleSearchStudent(e.target.value)}
                className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white outline-none mb-4"
                autoFocus
              />

              <div className="overflow-y-auto flex-1 space-y-2">

                {searchQuery && searchResults.length > 0 ? (
                  searchResults.map((siswa) => (
                    <div
                      key={siswa.id}
                      className="flex items-center justify-between p-3 bg-white/5 rounded-lg"
                    >
                      <div>
                        <p className="text-sm font-medium text-white">{siswa.nama}</p>
                        <p className="text-xs text-dark-400">{siswa.email}</p>
                      </div>

                      <button
                        onClick={() => handleAddStudent(siswa.id)}
                        className="px-3 py-1.5 bg-green-500 text-white text-sm rounded-lg"
                      >
                        Tambah
                      </button>
                    </div>
                  ))
                ) : searchQuery ? (
                  <p className="text-center py-8 text-dark-400">
                    Tidak ditemukan siswa yang cocok.
                  </p>
                ) : (
                  <p className="text-center py-8 text-dark-400">
                    Ketik nama atau email untuk mencari siswa.
                  </p>
                )}

              </div>
            </div>
          </div>
        )}

        {/* MODAL QR */}

        {showQR && (
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-[60] p-4"
            onClick={() => setShowQR(false)}
          >
            <div
              className="glass-card w-full max-w-sm text-center"
              onClick={(e) => e.stopPropagation()}
            >
              <h2 className="text-lg font-semibold text-white mb-2">
                QR Code Kelas
              </h2>

              <p className="text-sm text-dark-400 mb-4">
                Scan QR ini untuk join kelas {selectedKelas.nama}
              </p>

              <div className="bg-white p-4 rounded-xl inline-block">
                {qrDataUrl && (
                  <img src={qrDataUrl} alt="QR Code" className="w-48 h-48 mx-auto" />
                )}
              </div>

              <p className="text-xs text-dark-400 mt-4 font-mono">
                {qrKode}
              </p>

              <button
                onClick={() => setShowQR(false)}
                className="mt-4 px-6 py-2 bg-blue-500 text-white rounded-lg"
              >
                Tutup
              </button>
            </div>
          </div>
        )}

        {/* MODAL EDIT KELAS */}

        {showEditModal && (
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="glass-card w-full max-w-md max-h-[90vh] overflow-y-auto">

              <h2 className="text-lg font-semibold text-white mb-4">
                Edit Kelas
              </h2>

              <form onSubmit={handleUpdateClass} className="space-y-4">

                <div>
                  <label className="block text-sm text-dark-300 mb-1">Nama Kelas</label>
                  <input
                    value={editForm.nama}
                    onChange={(e) => setEditForm({ ...editForm, nama: e.target.value })}
                    className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm text-dark-300 mb-1">Kode Kelas</label>
                  <input
                    value={editForm.kode}
                    onChange={(e) => setEditForm({ ...editForm, kode: e.target.value.toUpperCase() })}
                    className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white font-mono outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm text-dark-300 mb-1">Mata Pelajaran</label>
                  <select
                    value={editForm.subject_id}
                    onChange={(e) => setEditForm({ ...editForm, subject_id: e.target.value })}
                    className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white outline-none"
                    required
                  >
                    <option value="">Pilih Mata Pelajaran</option>
                    {subjectList.map((s) => (
                      <option key={s.id} value={s.id}>{s.nama}</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-dark-300 mb-1">Semester</label>
                    <select
                      value={editForm.semester}
                      onChange={(e) => setEditForm({ ...editForm, semester: e.target.value })}
                      className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white outline-none"
                    >
                      <option value="Ganjil">Ganjil</option>
                      <option value="Genap">Genap</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm text-dark-300 mb-1">Tahun Ajaran</label>
                    <input
                      value={editForm.tahun_ajaran}
                      onChange={(e) => setEditForm({ ...editForm, tahun_ajaran: e.target.value })}
                      className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white outline-none"
                      required
                    />
                  </div>
                </div>

                <div className="flex gap-3 justify-end">
                  <button
                    type="button"
                    onClick={() => setShowEditModal(false)}
                    className="px-4 py-2 text-dark-300 hover:bg-white/10 rounded-lg"
                  >
                    Batal
                  </button>

                  <button
                    type="submit"
                    disabled={saving}
                    className="px-4 py-2 bg-blue-500 text-white rounded-lg disabled:opacity-50"
                  >
                    {saving ? 'Menyimpan...' : 'Simpan'}
                  </button>
                </div>

              </form>
            </div>
          </div>
        )}

      </div>
    );
  }

  // LIST KELAS GURU

  return (
    <div className="space-y-6">

      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-white">Kelas Saya</h1>
          <p className="text-sm text-dark-400 mt-1">Kelas akademik yang Anda ampu</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
          title="Buat kelas baru"
        >
          + Tambah Kelas
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-blue-500 border-t-transparent" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">

          {classrooms.map((kelas) => (
            <div
              key={kelas.id}
              className="glass-card-hover cursor-pointer"
              onClick={() => handleSelectKelas(kelas)}
            >
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-xs font-medium text-blue-400 bg-blue-500/20 px-2 py-1 rounded">
                    {kelas.kode}
                  </span>

                  <h3 className="mt-2 font-semibold text-white">
                    {kelas.nama}
                  </h3>

                  <p className="text-sm text-dark-400 mt-1">
                    {kelas.subject_nama}
                  </p>
                </div>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    generateQR(kelas.kode);
                  }}
                  className="p-2 hover:bg-white/10 rounded-lg"
                  title="QR Code"
                >
                  <span className="text-purple-400">QR</span>
                </button>
              </div>

              <div className="mt-4 flex items-center justify-between text-sm text-dark-400">
                <span>{kelas.semester} {kelas.tahun_ajaran}</span>
                <span className="font-medium text-blue-400">
                  {kelas.member_count} siswa
                </span>
              </div>
            </div>
          ))}

          {classrooms.length === 0 && (
            <div className="col-span-full text-center py-12 text-dark-400">
              <p className="font-medium">Belum ada kelas</p>
              <p className="text-sm mt-2">
                {assignedSubjects.length === 0
                  ? 'Klik "+ Tambah Kelas", lalu pilih opsi "+ Buat mata pelajaran baru".'
                  : 'Klik "+ Tambah Kelas" untuk membuat kelas pertama Anda.'}
              </p>
            </div>
          )}

        </div>
      )}

      {showCreateModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <form onSubmit={handleCreateClass} className="glass-card w-full max-w-lg space-y-4">
            <h2 className="text-lg font-semibold text-white">Tambah Kelas Baru</h2>

            {assignedSubjects.length === 0 && (
              <p className="text-sm text-amber-300 bg-amber-500/10 border border-amber-500/20 rounded-lg p-3">
                Belum ada mata pelajaran yang diampu. Pilih <strong>+ Buat mata pelajaran baru</strong> pada field Mata Pelajaran, atau minta Admin membuat Penugasan Guru.
              </p>
            )}

            <div>
              <label className="block text-sm text-dark-300 mb-1">Nama Kelas</label>
              <input
                value={createForm.nama}
                onChange={(e) => setCreateForm({ ...createForm, nama: e.target.value })}
                className="glass-input"
                placeholder="Contoh: RPL XI-1"
                required
              />
            </div>

            <div>
              <label className="block text-sm text-dark-300 mb-1">Kode Kelas</label>
              <input
                value={createForm.kode}
                onChange={(e) => setCreateForm({ ...createForm, kode: e.target.value.toUpperCase() })}
                className="glass-input"
                placeholder="Contoh: RPL11A"
                required
              />
            </div>

            <div>
              <label className="block text-sm text-dark-300 mb-1">Mata Pelajaran yang Diampu</label>
              <select
                value={createForm.subject_id}
                onChange={(e) => setCreateForm({ ...createForm, subject_id: e.target.value })}
                className="glass-input"
                required
              >
                <option value="">Pilih mata pelajaran</option>
                {assignedSubjects.map((s) => (
                  <option key={s.id} value={s.id}>{s.kode} · {s.nama}</option>
                ))}
                <option value="__new__">+ Buat mata pelajaran baru</option>
              </select>
            </div>

            {createForm.subject_id === '__new__' && (
              <div className="grid grid-cols-2 gap-4 p-4 rounded-xl bg-white/5 border border-white/10">
                <div>
                  <label className="block text-sm text-dark-300 mb-1">Kode Mapel</label>
                  <input
                    value={createForm.newSubjectKode}
                    onChange={(e) => setCreateForm({ ...createForm, newSubjectKode: e.target.value.toUpperCase() })}
                    className="glass-input"
                    placeholder="RPL-X-03"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm text-dark-300 mb-1">Nama Mapel</label>
                  <input
                    value={createForm.newSubjectNama}
                    onChange={(e) => setCreateForm({ ...createForm, newSubjectNama: e.target.value })}
                    className="glass-input"
                    placeholder="Struktur Data"
                    required
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-dark-300 mb-1">Semester</label>
                <select
                  value={createForm.semester}
                  onChange={(e) => setCreateForm({ ...createForm, semester: e.target.value })}
                  className="glass-input"
                >
                  <option value="Ganjil">Ganjil</option>
                  <option value="Genap">Genap</option>
                </select>
              </div>
              <div>
                <label className="block text-sm text-dark-300 mb-1">Tahun Ajaran</label>
                <input
                  value={createForm.tahun_ajaran}
                  onChange={(e) => setCreateForm({ ...createForm, tahun_ajaran: e.target.value })}
                  className="glass-input"
                  required
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2 text-dark-300 hover:bg-white/10 rounded-lg"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 bg-blue-500 text-white rounded-lg disabled:opacity-50"
              >
                {saving ? 'Menyimpan...' : 'Simpan Kelas'}
              </button>
            </div>
          </form>
        </div>
      )}

      {showQR && (
        <div
          className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => setShowQR(false)}
        >
          <div
            className="glass-card w-full max-w-sm text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-semibold text-white mb-2">QR Code Kelas</h2>

            <div className="bg-white p-4 rounded-xl inline-block mt-4">
              {qrDataUrl && (
                <img src={qrDataUrl} alt="QR Code" className="w-48 h-48 mx-auto" />
              )}
            </div>

            <p className="text-xs text-dark-400 mt-4 font-mono">{qrKode}</p>

            <button
              onClick={() => setShowQR(false)}
              className="mt-4 px-6 py-2 bg-blue-500 text-white rounded-lg"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

    </div>
  );
}

// ============================================
// SISWA: JOIN CLASS + QR SCANNER
// ============================================

function SiswaKelasView() {
  const [classrooms, setClassrooms] = useState<EnrichedClassroom[]>([]);
  const [loading, setLoading] = useState(true);

  const [showJoinModal, setShowJoinModal] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [joining, setJoining] = useState(false);

  const [showQRScanner, setShowQRScanner] = useState(false);
  const [pendingJoinCode, setPendingJoinCode] = useState<string | null>(null);

  const [selectedKelas, setSelectedKelas] = useState<EnrichedClassroom | null>(null);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);

  const scannerRef = useRef<any>(null);
  const joiningRef = useRef(false);

  // DETEKSI KODE DARI URL

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const joinParam = params.get('join');

    if (joinParam) {
      setPendingJoinCode(joinParam);

      window.history.replaceState(
        {},
        '',
        window.location.pathname
      );
    }
  }, []);

  // AMBIL DATA KELAS

  const fetchData = async () => {
    try {
      const { data: authData, error: authError } = await supabase.auth.getUser();

      if (authError) throw authError;
      if (!authData.user) throw new Error('Pengguna belum login');

      const { data: memberData, error: memberError } = await supabase
        .from('classroom_members')
        .select('classroom_id')
        .eq('student_id', authData.user.id);

      if (memberError) throw memberError;

      const classroomIds = memberData?.map((m) => m.classroom_id) || [];

      if (classroomIds.length === 0) {
        setClassrooms([]);
        return [];
      }

      const [classroomsRes, guruRes, subjectRes] = await Promise.all([
        supabase
          .from('classrooms')
          .select('*')
          .in('id', classroomIds)
          .order('nama'),

        supabase.from('users').select('id, nama').eq('role', 'guru'),

        supabase.from('subjects').select('*'),
      ]);

      if (classroomsRes.error) throw classroomsRes.error;
      if (guruRes.error) throw guruRes.error;
      if (subjectRes.error) throw subjectRes.error;

      const enriched = (classroomsRes.data || []).map((kelas) => ({
        ...kelas,
        guru_nama: guruRes.data?.find((g) => g.id === kelas.guru_id)?.nama,
        subject_nama: subjectRes.data?.find((s) => s.id === kelas.subject_id)?.nama,
      }));

      setClassrooms(enriched);

      return enriched;
    } catch (error) {
      showError('Gagal mengambil data kelas', error);
      return [];
    }
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await fetchData();
      setLoading(false);
    };

    loadData();
  }, []);

  // AUTO JOIN DARI QR URL

  useEffect(() => {
    if (!loading && pendingJoinCode) {
      const code = pendingJoinCode;

      setPendingJoinCode(null);
      handleJoin(code);
    }
  }, [loading, pendingJoinCode]);

  // AMBIL PENGUMUMAN

  const fetchClassDetail = async (classroomId: string) => {
    setDetailLoading(true);

    try {
      const { data, error } = await supabase
        .from('announcements')
        .select('*')
        .eq('classroom_id', classroomId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      setAnnouncements(data || []);
    } catch (error) {
      showError('Gagal mengambil pengumuman', error);
      setAnnouncements([]);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleSelectKelas = async (kelas: EnrichedClassroom) => {
    setSelectedKelas(kelas);
    await fetchClassDetail(kelas.id);
  };

  // PROSES JOIN KELAS

  const handleJoin = async (code: string) => {
    const cleanCode = code.trim().toUpperCase();

    if (!cleanCode) {
      toast.error('Masukkan kode kelas terlebih dahulu');
      return;
    }

    if (joiningRef.current) return;

    joiningRef.current = true;
    setJoining(true);

    try {
      const { data: authData, error: authError } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!authData.user) {
        toast.error('Silakan login terlebih dahulu');
        return;
      }

      const { data: matchedClassrooms, error: findError } = await supabase.rpc(
        'legacy_lookup_classroom_by_code',
        { p_code: cleanCode }
      );

      if (findError) throw findError;

      const classroom = matchedClassrooms?.[0];

      if (!classroom) {
        toast.error(`Kode kelas "${cleanCode}" tidak ditemukan`);
        return;
      }

      // Cek apakah siswa sudah bergabung

      const { data: existing, error: checkError } = await supabase
        .from('classroom_members')
        .select('id')
        .eq('classroom_id', classroom.id)
        .eq('student_id', authData.user.id)
        .maybeSingle();

      if (checkError) throw checkError;

      if (existing) {
        toast.error('Anda sudah bergabung di kelas ini');
        return;
      }

      // Tambahkan siswa ke kelas

      const { error: joinError } = await supabase
        .from('classroom_members')
        .insert({
          classroom_id: classroom.id,
          student_id: authData.user.id,
        });

      if (joinError) throw joinError;

      toast.success(`Berhasil bergabung ke kelas ${classroom.nama}!`);

      setShowJoinModal(false);
      setShowQRScanner(false);
      setJoinCode('');

      // Refresh data kelas

      const { data: joinedClassroom } = await supabase
        .from('classrooms')
        .select('*')
        .eq('id', classroom.id)
        .maybeSingle();

      const updatedClassrooms = await fetchData();

      const enrichedKelas = updatedClassrooms.find(
        (kelas) => kelas.id === classroom.id
      );

      if (enrichedKelas) {
        await handleSelectKelas(enrichedKelas);
      } else if (joinedClassroom) {
        await handleSelectKelas(joinedClassroom as Classroom);
      }

    } catch (error) {
      showError('Gagal bergabung ke kelas', error);
    } finally {
      joiningRef.current = false;
      setJoining(false);
    }
  };

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleJoin(joinCode);
  };

  // EKSTRAK KODE DARI QR

  const extractJoinCode = (text: string): string => {
    const trimmed = text.trim();

    try {
      const url = new URL(trimmed);
      const joinParam = url.searchParams.get('join');

      if (joinParam) return joinParam.trim();
    } catch {
      // Bukan URL lengkap, lanjutkan pemeriksaan.
    }

    const match = trimmed.match(/[?&]join=([^&\s]+)/i);

    if (match) {
      try {
        return decodeURIComponent(match[1]).trim();
      } catch {
        return match[1].trim();
      }
    }

    if (/^[A-Z0-9-]+$/i.test(trimmed) && trimmed.length <= 30) {
      return trimmed.toUpperCase();
    }

    return trimmed;
  };

  // QR SCANNER

  useEffect(() => {
    if (!showQRScanner) return;

    let cancelled = false;
    let scanner: any = null;

    const startScanner = async () => {
      try {
        // Tunggu elemen QR Reader tersedia.

        await new Promise((resolve) => setTimeout(resolve, 300));

        if (cancelled) return;

        const element = document.getElementById('qr-reader');

        if (!element) return;

        const { Html5Qrcode } = await import('html5-qrcode');

        if (cancelled) return;

        scanner = new Html5Qrcode('qr-reader');
        scannerRef.current = scanner;

        await scanner.start(
          { facingMode: 'environment' },
          {
            fps: 10,
            qrbox: {
              width: 250,
              height: 250,
            },
          },
          async (decodedText: string) => {
            if (cancelled || joiningRef.current) return;

            cancelled = true;

            try {
              await scanner.stop();
            } catch (error) {
              console.warn('Scanner stop:', error);
            }

            try {
              scanner.clear();
            } catch (error) {
              console.warn('Scanner clear:', error);
            }

            scannerRef.current = null;

            setShowQRScanner(false);

            const code = extractJoinCode(decodedText);

            await handleJoin(code);
          },
          () => {
            // Tidak perlu menampilkan error setiap frame.
          }
        );

        if (cancelled) {
          try {
            await scanner.stop();
            scanner.clear();
          } catch {
            // Scanner sudah dihentikan.
          }
        }

      } catch (error) {
        if (cancelled) return;

        console.error('QR Scanner error:', error);

        toast.error('Tidak dapat mengakses kamera. Gunakan kode manual.');

        setShowQRScanner(false);
        setShowJoinModal(true);
      }
    };

    startScanner();

    return () => {
      cancelled = true;

      const activeScanner = scanner;

      if (activeScanner) {
        const stopScanner = async () => {
          try {
            if (activeScanner.isScanning) {
              await activeScanner.stop();
            }
          } catch (error) {
            console.warn('Gagal menghentikan kamera:', error);
          }

          try {
            activeScanner.clear();
          } catch {
            // Sudah dibersihkan.
          }

          if (scannerRef.current === activeScanner) {
            scannerRef.current = null;
          }
        };

        stopScanner();
      }
    };
  }, [showQRScanner]);

  const stopQRScanner = () => {
    setShowQRScanner(false);
    setShowJoinModal(true);
  };

  // DETAIL KELAS SISWA

  if (selectedKelas) {
    return (
      <div className="space-y-6">

        <div className="flex items-center gap-4">

          <button
            onClick={() => {
              setSelectedKelas(null);
              setAnnouncements([]);
            }}
            className="p-2 hover:bg-white/10 rounded-lg"
          >
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>

          <div className="flex-1">
            <h1 className="text-2xl font-bold text-white">
              {selectedKelas.nama}
            </h1>

            <p className="text-dark-400">
              {selectedKelas.subject_nama || 'Mata pelajaran'} · Oleh: {selectedKelas.guru_nama || '-'}
            </p>
          </div>

        </div>

        {/* INFORMASI KELAS */}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

          <div className="glass-card">
            <p className="text-sm text-dark-400">Kode Kelas</p>
            <p className="text-lg font-mono font-bold text-white mt-1">
              {selectedKelas.kode}
            </p>
          </div>

          <div className="glass-card">
            <p className="text-sm text-dark-400">Semester</p>
            <p className="text-lg font-bold text-white mt-1">
              {selectedKelas.semester}
            </p>
          </div>

          <div className="glass-card">
            <p className="text-sm text-dark-400">Tahun Ajaran</p>
            <p className="text-lg font-bold text-white mt-1">
              {selectedKelas.tahun_ajaran}
            </p>
          </div>

        </div>

        {/* PENGUMUMAN */}

        {detailLoading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-2 border-blue-500 border-t-transparent" />
          </div>
        ) : (
          <div className="glass-card">

            <h2 className="font-semibold text-white mb-4">
              Pengumuman ({announcements.length})
            </h2>

            {announcements.length > 0 ? (
              <div className="space-y-3">

                {announcements.map((announcement) => (
                  <div
                    key={announcement.id}
                    className="p-3 bg-white/5 rounded-lg border border-white/10"
                  >
                    <h3 className="font-medium text-white text-sm">
                      {announcement.title}
                    </h3>

                    <p className="text-xs text-dark-400 mt-1">
                      {announcement.content}
                    </p>

                    <p className="text-xs text-dark-500 mt-2">
                      {new Date(announcement.created_at).toLocaleDateString('id-ID', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </p>
                  </div>
                ))}

              </div>
            ) : (
              <p className="text-sm text-dark-400 text-center py-4">
                Belum ada pengumuman.
              </p>
            )}

          </div>
        )}

      </div>
    );
  }

  // LIST KELAS SISWA

  return (
    <div className="space-y-6">

      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">
          Kelas Saya
        </h1>

        <button
          onClick={() => {
            setJoinCode('');
            setShowJoinModal(true);
          }}
          className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
        >
          + Join Kelas
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-blue-500 border-t-transparent" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">

          {classrooms.map((kelas) => (
            <div
              key={kelas.id}
              className="glass-card-hover cursor-pointer"
              onClick={() => handleSelectKelas(kelas)}
            >
              <span className="text-xs font-medium text-blue-400 bg-blue-500/20 px-2 py-1 rounded">
                {kelas.kode}
              </span>

              <h3 className="mt-2 font-semibold text-white">
                {kelas.nama}
              </h3>

              <p className="text-sm text-dark-400 mt-1">
                {kelas.subject_nama}
              </p>

              <div className="mt-4 flex items-center justify-between text-sm text-dark-400">
                <span>Oleh: {kelas.guru_nama || '-'}</span>
                <span>{kelas.semester} {kelas.tahun_ajaran}</span>
              </div>
            </div>
          ))}

          {classrooms.length === 0 && (
            <div className="col-span-full text-center py-12">
              <p className="text-dark-400 mb-2">
                Belum ada kelas yang diikuti
              </p>

              <p className="text-sm text-gray-400">
                Klik Join Kelas dan masukkan kode kelas dari guru Anda.
              </p>
            </div>
          )}

        </div>
      )}

      {/* MODAL JOIN KELAS */}

      {showJoinModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">

          <div className="glass-card w-full max-w-md">

            <h2 className="text-lg font-semibold text-white mb-2">
              Join Kelas
            </h2>

            <p className="text-sm text-dark-400 mb-4">
              Masukkan kode kelas dari guru atau scan QR Code.
            </p>

            <button
              onClick={() => {
                setShowJoinModal(false);
                setShowQRScanner(true);
              }}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-purple-500/20 hover:bg-purple-500/30 text-purple-400 rounded-lg mb-4"
            >
              <span>▦</span>
              Scan QR Code
            </button>

            <div className="relative mb-4">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-white/10" />
              </div>

              <div className="relative flex justify-center text-xs">
                <span className="bg-dark-800 px-2 text-dark-400">
                  atau masukkan kode manual
                </span>
              </div>
            </div>

            <form onSubmit={handleJoinSubmit} className="space-y-4">

              <div>
                <label className="block text-sm font-medium text-dark-300 mb-1">
                  Kode Kelas
                </label>

                <input
                  type="text"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-center text-lg font-mono tracking-widest uppercase"
                  placeholder="Contoh: KLS-001"
                  required
                  autoFocus
                />
              </div>

              <div className="flex gap-3 justify-end">

                <button
                  type="button"
                  onClick={() => setShowJoinModal(false)}
                  className="px-4 py-2 text-dark-300 hover:bg-white/10 rounded-lg"
                >
                  Batal
                </button>

                <button
                  type="submit"
                  disabled={joining}
                  className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50"
                >
                  {joining ? 'Bergabung...' : 'Gabung'}
                </button>

              </div>
            </form>

          </div>
        </div>
      )}

      {/* QR SCANNER */}

      {showQRScanner && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">

          <div className="glass-card w-full max-w-sm sm:max-w-md">

            <div className="text-center mb-3">
              <h2 className="text-lg font-semibold text-white">
                Scan QR Code
              </h2>

              <p className="text-sm text-dark-400">
                Arahkan kamera ke QR Code dari guru.
              </p>
            </div>

            <div
              id="qr-reader"
              className="w-full rounded-lg overflow-hidden bg-black"
            />

            <div className="flex justify-center mt-4">
              <button
                onClick={stopQRScanner}
                className="px-6 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600"
              >
                Batal
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}

// ============================================
// MAIN PAGE: ROUTE BY ROLE
// ============================================

export default function KelasPage() {
  const [role, setRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const fetchRole = async () => {
      try {
        const user = await getCurrentUser();

        if (!mounted) return;

        if (!user) {
          setRole(null);
          return;
        }

        setRole(user.role || null);
      } catch (error) {
        console.error('Gagal mengambil role pengguna:', error);
        toast.error('Gagal memuat data pengguna');
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    fetchRole();

    return () => {
      mounted = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-blue-500 border-t-transparent" />
      </div>
    );
  }

  if (role === 'admin') return <AdminKelasView />;
  if (role === 'guru') return <GuruKelasView />;
  if (role === 'siswa') return <SiswaKelasView />;

  return (
    <div className="flex flex-col items-center justify-center py-16">
      <p className="text-white font-semibold">
        Akses tidak tersedia
      </p>
      <p className="text-sm text-dark-400 mt-2">
        Silakan login kembali atau hubungi administrator.
      </p>
    </div>
  );
}
