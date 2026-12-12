"use client";

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { GlobalNav, Footer, GlassBackdrop } from '../../components/ui/Navigation';
import { supabase } from '../../lib/supabase';

export default function RegisterPage() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setSubmitting(true);
    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
      });

      if (signUpError) throw signUpError;

      if (data.user) {
        const res = await fetch('/api/profile', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: data.user.id, username }),
        });

        if (!res.ok) {
          const body = await res.json();
          throw new Error(body.error || 'Failed to create user profile');
        }
      }

      router.push('/dashboard');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col relative bg-[#f4f5fb] text-[#12142b]">
      <GlassBackdrop />
      <GlobalNav />

      <main className="relative z-10 flex-grow flex items-center justify-center px-4 py-12 animate-glass-up">
        <div className="w-full max-w-[440px] glass-panel p-7 sm:p-8">
          <h1 className="text-3xl font-bold tracking-tight">Create account</h1>
          <p className="text-sm text-[#565d7d] mt-1 mb-6">Join CodeLine to track solves and contests.</p>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-[#f0686b]/12 border border-[#f0686b]/40 text-xs font-medium text-[#c94145]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block text-sm font-semibold">
              Username
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                placeholder="code_wizard"
                className="mt-1.5 w-full px-3.5 py-3 rounded-[13px] bg-white/85 border border-[#1e235a]/14 text-sm font-normal text-[#12142b] focus:outline-none focus:ring-2 focus:ring-[#4f9dff]"
              />
            </label>

            <label className="block text-sm font-semibold">
              Email
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="you@example.com"
                className="mt-1.5 w-full px-3.5 py-3 rounded-[13px] bg-white/85 border border-[#1e235a]/14 text-sm font-normal text-[#12142b] focus:outline-none focus:ring-2 focus:ring-[#4f9dff]"
              />
            </label>

            <label className="block text-sm font-semibold">
              Password
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="••••••••"
                className="mt-1.5 w-full px-3.5 py-3 rounded-[13px] bg-white/85 border border-[#1e235a]/14 text-sm font-normal text-[#12142b] focus:outline-none focus:ring-2 focus:ring-[#4f9dff]"
              />
            </label>

            <label className="block text-sm font-semibold">
              Confirm password
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                placeholder="••••••••"
                className="mt-1.5 w-full px-3.5 py-3 rounded-[13px] bg-white/85 border border-[#1e235a]/14 text-sm font-normal text-[#12142b] focus:outline-none focus:ring-2 focus:ring-[#4f9dff]"
              />
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-[14px] bg-[#12142b] text-[#f4f5fb] text-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Creating account...' : 'Register'}
            </button>
          </form>

          <p className="mt-5 text-sm text-[#565d7d] text-center">
            Have an account?{' '}
            <Link href="/login" className="font-semibold text-[#12142b] hover:text-[#4f9dff]">
              Sign in
            </Link>
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
}
