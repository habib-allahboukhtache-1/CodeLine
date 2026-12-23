import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const ipRequests = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  // Prune expired entries so the map cannot grow without bound.
  for (const [key, entry] of ipRequests) {
    if (now > entry.resetAt) ipRequests.delete(key);
  }
  const entry = ipRequests.get(ip);
  if (!entry) {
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

    const authHeader = request.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized: missing session token' }, { status: 401 });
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

    const token = authHeader.slice(7);
    const { data: authData, error: authErr } = await supabaseAdmin.auth.getUser(token);
    if (authErr || !authData.user || authData.user.id !== id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { error } = await supabaseAdmin.from('profiles').insert({
      id,
      username: cleanUsername,
      role: 'USER',
    });

    if (error) {
      // Never surface raw Postgres errors to the client.
      const message = error.code === '23505' ? 'Username is already taken' : 'Could not create profile';
      return NextResponse.json({ error: message }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}
