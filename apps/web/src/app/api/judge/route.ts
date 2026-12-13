import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.slice(7);
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );

    const { data: authData, error: authErr } = await supabase.auth.getUser(token);
    if (authErr || !authData.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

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
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
