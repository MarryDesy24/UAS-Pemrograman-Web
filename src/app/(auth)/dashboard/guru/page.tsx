'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { getCurrentUser } from '@/lib/auth';
import { User, UserRole } from '@/lib/types';
import toast from 'react-hot-toast';

export default function GuruPage() {
  const [guru, setGuru] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentRole, setCurrentRole] = useState<UserRole | null>(null);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingGuru, setEditingGuru] = useState<User | null>(null);
  const [resettingId, setResettingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    nama: '',
    email: '',
    password: '',
  });

  useEffect(() => {
    const load = async () => {
      const current = await getCurrentUser();
      setCurrentRole(current?.role ?? null);
      await fetchGuru();
    };
    load();
  }, []);

  const canManage = currentRole === 'admin' || currentRole === 'kajur';

  const fetchGuru = async () => {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('role', 'guru')
      .order('nama');

    if (error) {
      toast.error('Gagal memuat data guru');
    } else {
      setGuru(data || []);
    }
    setLoading(false);
  };

  const filteredGuru = guru.filter((item) => {
    const keyword = search.trim().toLowerCase();
    if (!keyword) return true;
    return (
      item.nama.toLowerCase().includes(keyword) ||
      item.email.toLowerCase().includes(keyword)
    );
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (editingGuru) {
      const { error } = await supabase
        .from('users')
        .update({ nama: formData.nama, email: formData.email })
        .eq('id', editingGuru.id);

      if (error) {
        toast.error('Gagal mengupdate guru');
      } else {
        toast.success('Guru berhasil diupdate');
        setShowModal(false);
        setEditingGuru(null);
        fetchGuru();
      }
    } else {
      const { error } = await supabase.auth.signUp({
        email: formData.email,
        password: formData.password,
        options: {
          data: { nama: formData.nama, role: 'guru', account_status: 'pending' },
        },
      });

      if (error) {
        toast.error(error.message || 'Gagal menambah guru');
      } else {
        toast.success('Guru berhasil ditambahkan');
        setShowModal(false);
        fetchGuru();
      }
    }

    setFormData({ nama: '', email: '', password: '' });
  };

  const handleEdit = (g: User) => {
    setEditingGuru(g);
    setFormData({ nama: g.nama, email: g.email, password: '' });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Yakin ingin menghapus guru ini?')) return;

    const { error } = await supabase.from('users').delete().eq('id', id);

    if (error) {
      toast.error('Gagal menghapus guru');
    } else {
      toast.success('Guru berhasil dihapus');
      fetchGuru();
    }
  };

  const handleResetPassword = async (user: User) => {
    if (!confirm(`Kirim link reset password ke ${user.email}?`)) return;

    setResettingId(user.id);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(user.email, {
        redirectTo: `${window.location.origin}/login`,
      });

      if (error) throw error;

      toast.success(`Link reset password sudah dikirim ke ${user.email}`);
    } catch (error: any) {
      toast.error(error.message || 'Gagal mengirim reset password');
    } finally {
      setResettingId(null);
    }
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
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">
            {canManage ? 'Manajemen Guru' : 'Direktori Guru'}
          </h1>
          <p className="text-sm text-dark-400 mt-1">
            {canManage
              ? 'Kelola akun guru di sekolah.'
              : 'Cari dan lihat data guru pembimbing Anda.'}
          </p>
        </div>
        {canManage && (
          <button
            onClick={() => {
              setEditingGuru(null);
              setFormData({ nama: '', email: '', password: '' });
              setShowModal(true);
            }}
            className="btn-primary"
          >
            + Tambah Guru
          </button>
        )}
      </div>

      <div className="glass-card">
        <div className="p-4 border-b border-white/10">
          <label className="block text-sm font-medium text-dark-300 mb-2">Cari guru</label>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari berdasarkan nama atau email..."
            className="glass-input"
          />
          <p className="text-xs text-dark-500 mt-2">
            {filteredGuru.length} dari {guru.length} guru ditemukan
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-white/5 border-b border-white/10">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-dark-400 uppercase">No</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-dark-400 uppercase">Nama</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-dark-400 uppercase">Email</th>
                {canManage && (
                  <th className="px-6 py-3 text-left text-xs font-medium text-dark-400 uppercase">Aksi</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filteredGuru.map((g, index) => (
                <tr key={g.id} className="hover:bg-white/5">
                  <td className="px-6 py-4 text-sm text-white">{index + 1}</td>
                  <td className="px-6 py-4 text-sm text-white">{g.nama}</td>
                  <td className="px-6 py-4 text-sm text-dark-400">{g.email}</td>
                  {canManage && (
                    <td className="px-6 py-4 text-sm space-x-2">
                      <button onClick={() => handleEdit(g)} className="text-blue-400 hover:text-blue-300">
                        Edit
                      </button>
                      <button
                        onClick={() => handleResetPassword(g)}
                        disabled={resettingId === g.id}
                        className="text-amber-400 hover:text-amber-300 disabled:opacity-50"
                      >
                        {resettingId === g.id ? 'Mengirim...' : 'Reset Password'}
                      </button>
                      <button onClick={() => handleDelete(g.id)} className="text-red-400 hover:text-red-300">
                        Hapus
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          {filteredGuru.length === 0 && (
            <div className="text-center py-12 text-dark-400">Tidak ada guru yang cocok.</div>
          )}
        </div>
      </div>

      {canManage && showModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="glass-card w-full max-w-md">
            <h2 className="text-lg font-semibold text-white mb-4">
              {editingGuru ? 'Edit Guru' : 'Tambah Guru'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-dark-300 mb-1">Nama</label>
                <input
                  type="text"
                  value={formData.nama}
                  onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
                  className="glass-input"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-dark-300 mb-1">Email</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="glass-input"
                  required
                />
              </div>
              {!editingGuru && (
                <div>
                  <label className="block text-sm font-medium text-dark-300 mb-1">Password</label>
                  <input
                    type="password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="glass-input"
                    required
                  />
                </div>
              )}
              <div className="flex gap-3 justify-end">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="btn-secondary"
                >
                  Batal
                </button>
                <button type="submit" className="btn-primary">
                  {editingGuru ? 'Update' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
