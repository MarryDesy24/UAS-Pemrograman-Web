import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';

const ALLOWED_ROLES = ['admin', 'kajur', 'guru', 'siswa', 'external_mentor'] as const;
type AllowedRole = (typeof ALLOWED_ROLES)[number];

function isAllowedRole(value: unknown): value is AllowedRole {
  return typeof value === 'string' && (ALLOWED_ROLES as readonly string[]).includes(value);
}

export async function POST(req: Request) {
  try {
    const { nama, email, password, secretKey, role } = await req.json();

    const adminSecret = process.env.ADMIN_REGISTER_SECRET;
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!adminSecret) {
      return NextResponse.json(
        { error: 'ADMIN_REGISTER_SECRET belum dikonfigurasi di server' },
        { status: 500 }
      );
    }

    if (!supabaseUrl || !serviceRoleKey) {
      return NextResponse.json(
        { error: 'SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi di server' },
        { status: 500 }
      );
    }

    if (!secretKey || secretKey !== adminSecret) {
      return NextResponse.json({ error: 'Kode rahasia admin salah' }, { status: 401 });
    }

    if (!nama || !email || !password) {
      return NextResponse.json({ error: 'Nama, email, dan password wajib diisi' }, { status: 400 });
    }

    if (String(password).length < 6) {
      return NextResponse.json({ error: 'Password minimal 6 karakter' }, { status: 400 });
    }

    const selectedRole: AllowedRole = isAllowedRole(role) ? role : 'admin';

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { nama, role: selectedRole },
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    if (data.user) {
      const { error: profileError } = await admin.from('users').upsert({
        id: data.user.id,
        nama,
        email,
        role: selectedRole,
        account_status: selectedRole === 'external_mentor' ? 'pending' : 'active',
      });

      if (profileError) {
        return NextResponse.json({ error: profileError.message }, { status: 500 });
      }

      if (selectedRole === 'siswa') {
        const { error: studentError } = await admin
          .from('students')
          .upsert({ profile_id: data.user.id }, { onConflict: 'profile_id' });

        if (studentError) {
          return NextResponse.json({ error: studentError.message }, { status: 500 });
        }
      }

      if (selectedRole === 'external_mentor') {
        await admin.from('users').update({ account_status: 'pending' }).eq('id', data.user.id);
      }
    }

    return NextResponse.json({
      success: true,
      userId: data.user?.id,
      role: selectedRole,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'Terjadi kesalahan pada server' },
      { status: 500 }
    );
  }
}
