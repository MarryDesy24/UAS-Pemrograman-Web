import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return NextResponse.json({ error: 'Konfigurasi Supabase belum lengkap.' }, { status: 500 });
  }

  const token = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) {
    return NextResponse.json({ error: 'Sesi login tidak ditemukan.' }, { status: 401 });
  }

  const authClient = createClient(supabaseUrl, anonKey);
  const { data, error: authError } = await authClient.auth.getUser(token);
  if (authError || !data.user) {
    return NextResponse.json({ error: 'Sesi tidak valid.' }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const targetId = typeof body?.userId === 'string' ? body.userId : data.user.id;
  if (targetId !== data.user.id) {
    return NextResponse.json({ error: 'Tidak diizinkan.' }, { status: 403 });
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: profile } = await admin
    .from('users')
    .select('id, role')
    .eq('id', targetId)
    .maybeSingle();

  if (!profile || profile.role !== 'siswa') {
    return NextResponse.json({ error: 'Profil bukan siswa.' }, { status: 400 });
  }

  const { error } = await admin
    .from('students')
    .upsert({ profile_id: targetId }, { onConflict: 'profile_id' });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
