import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Best-effort per-user cooldown (per serverless instance). The real guard is
// the queued-submission check below; this just avoids duplicate dispatches.
const lastDispatch = new Map<string, number>();
const DISPATCH_COOLDOWN_MS = 60_000;

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.slice(7);
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

    const supabase = createClient(supabaseUrl, supabaseAnonKey);
    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
    });

    const { data: authData, error: authErr } = await supabase.auth.getUser(token);
    if (authErr || !authData.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Only dispatch a judge run when this user actually has work waiting.
    // RLS scopes the read to their own submissions.
    const { data: queued, error: queuedError } = await userClient
      .from('submissions')
      .select('id')
      .eq('user_id', authData.user.id)
      .eq('status', 'QUEUED')
      .limit(1);

    if (queuedError) {
      return NextResponse.json({ triggered: false, error: queuedError.message }, { status: 500 });
    }
    if (!queued || queued.length === 0) {
      return NextResponse.json({ triggered: false, reason: 'no-queued-submission' });
    }

    const now = Date.now();
    const last = lastDispatch.get(authData.user.id) ?? 0;
    if (now - last < DISPATCH_COOLDOWN_MS) {
      return NextResponse.json({ triggered: false, reason: 'cooldown' });
    }
    lastDispatch.set(authData.user.id, now);

    const ghToken = process.env.GITHUB_DISPATCH_TOKEN;
    const ghRepo = process.env.GITHUB_REPO || 'habib-allahboukhtache-1/CodeLine';

    if (!ghToken) {
      return NextResponse.json({ triggered: false, reason: 'local-mode' });
    }

    const resp = await fetch(`https://api.github.com/repos/${ghRepo}/dispatches`, {
      method: 'POST',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${ghToken}`,
        'X-GitHub-Api-Version': '2022-11-28',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ event_type: 'judge_submission' }),
    });

    if (!resp.ok) {
      const text = await resp.text();
      return NextResponse.json(
        { triggered: false, error: `GitHub dispatch failed (${resp.status}): ${text}` },
        { status: 502 }
      );
    }

    return NextResponse.json({ triggered: true });
  } catch (err) {
    return NextResponse.json({ error: errorMessage(err) }, { status: 500 });
  }
}
