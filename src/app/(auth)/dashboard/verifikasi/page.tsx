'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { getCurrentUser } from '@/lib/auth';
import { User } from '@/lib/types';
import toast from 'react-hot-toast';

const STATUS_LABEL: Record<string, string> = {
  pending: 'Menunggu verifikasi',
  active: 'Aktif',
  suspended: 'Ditangguhkan',
  rejected: 'Ditolak',
};

export default function VerifikasiPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [canManage, setCanManage] = useState(false);

  const fetchUsers = async () => {
    const currentUser = await getCurrentUser();
    setCanManage(currentUser?.role === 'admin' || currentUser?.role === 'kajur');

    const { data, error } = await supabase
      .from('users')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      toast.error(`Gagal memuat akun: ${error.message}`);
    } else {
      setUsers(data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const updateStatus = async (id: string, status: string) => {
    const { error } = await supabase
      .from('users')
      .update({ account_status: status })
      .eq('id', id);

    if (error) {
      toast.error(`Gagal memperbarui status: ${error.message}`);
      return;
    }
    toast.success(status === 'active' ? 'Akun disetujui' : 'Akun ditolak');
    fetchUsers();
  };

  const pending = users.filter((u) => u.account_status === 'pending');

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-white">Verifikasi Akun</h1>
        <p className="text-sm text-dark-400 mt-1">
          Setujui akun Guru, Siswa, dan Mentor Eksternal sebelum dapat login (PRD 2.3).
        </p>
      </div>

      {!canManage && (
        <div className="glass-card border border-amber-500/30 p-4 text-sm text-amber-300">
          Hanya Admin dan Kajur yang dapat memverifikasi akun.
        </div>
      )}

      <div className="glass-card">
        <h2 className="font-heading font-semibold text-white mb-4">
          Menunggu Verifikasi ({pending.length})
        </h2>
        {loading ? (
          <div className="flex justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-2 border-blue-500 border-t-transparent" />
          </div>
        ) : pending.length === 0 ? (
          <p className="text-sm text-dark-400 py-6 text-center">Tidak ada akun yang menunggu verifikasi.</p>
        ) : (
          <div className="space-y-3">
            {pending.map((u) => (
              <div key={u.id} className="flex items-center justify-between gap-4 p-4 glass rounded-xl">
                <div>
                  <p className="text-sm font-medium text-white">{u.nama}</p>
                  <p className="text-xs text-dark-400">{u.email} · {u.role}</p>
                </div>
                {canManage && (
                  <div className="flex gap-2 shrink-0">
                    <button
                      onClick={() => updateStatus(u.id, 'active')}
                      className="px-3 py-1.5 text-xs rounded-lg bg-green-500/20 text-green-400 hover:bg-green-500/30"
                    >
                      Setujui
                    </button>
                    <button
                      onClick={() => updateStatus(u.id, 'rejected')}
                      className="px-3 py-1.5 text-xs rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30"
                    >
                      Tolak
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="glass-card">
        <h2 className="font-heading font-semibold text-white mb-4">Semua Akun ({users.length})</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-xs text-dark-400 border-b border-white/10">
                <th className="py-2">Nama</th>
                <th className="py-2">Role</th>
                <th className="py-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-white/5 text-sm">
                  <td className="py-2 text-white">{u.nama}</td>
                  <td className="py-2 text-dark-300">{u.role}</td>
                  <td className="py-2">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      u.account_status === 'active'
                        ? 'bg-green-500/20 text-green-400'
                        : u.account_status === 'pending'
                          ? 'bg-amber-500/20 text-amber-400'
                          : 'bg-red-500/20 text-red-400'
                    }`}>
                      {STATUS_LABEL[u.account_status || 'pending']}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
