import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(request: Request) {
  try {
    const { id, username } = await request.json();
    
    if (!id || !username) {
      return NextResponse.json({ error: 'Missing id or username' }, { status: 400 });
    }
    
    // Initialize Supabase with the Service Role Key to bypass RLS
    // This allows us to create the profile row right after signup
    // even if the user isn't technically fully "logged in" yet due to email confirmation
    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    const { error } = await supabaseAdmin.from('profiles').insert({
      id,
      username,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
