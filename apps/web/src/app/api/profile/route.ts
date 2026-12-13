import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const ipRequests = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = ipRequests.get(ip);
  if (!entry || now > entry.resetAt) {
    ipRequests.set(ip, { count: 1, resetAt: now + 60_000 });
    return false;
  }
  entry.count += 1;
  return entry.count > 10;
}

export async function POST(request: Request) {
  try {
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
    if (isRateLimited(ip)) {
      return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
    }

    const { id, username } = await request.json();

    if (typeof id !== 'string' || typeof username !== 'string') {
      return NextResponse.json({ error: 'Invalid id or username' }, { status: 400 });
    }

    const cleanUsername = username.trim();
    if (!/^[a-zA-Z0-9_]{3,24}$/.test(cleanUsername)) {
      return NextResponse.json(
        { error: 'Username must be 3-24 characters (letters, numbers, underscores)' },
        { status: 400 }
      );
    }

    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    // If a Bearer token is supplied, verify it matches the target user id.
    // Otherwise, verify the auth.users record exists, was just created (< 5 min), and has no profile yet.
    const authHeader = request.headers.get('authorization');
    if (authHeader?.startsWith('Bearer ')) {
      const token = authHeader.slice(7);
      const { data: authData, error: authErr } = await supabaseAdmin.auth.getUser(token);
      if (authErr || !authData.user || authData.user.id !== id) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
    } else {
      const { data: userData, error: userErr } = await supabaseAdmin.auth.admin.getUserById(id);
      if (userErr || !userData.user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
      const createdAtMs = new Date(userData.user.created_at).getTime();
      if (Date.now() - createdAtMs > 5 * 60 * 1000) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
    }

    const { error } = await supabaseAdmin.from('profiles').insert({
      id,
      username: cleanUsername,
      role: 'USER',
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
