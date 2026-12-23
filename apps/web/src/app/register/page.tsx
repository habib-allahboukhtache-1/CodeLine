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
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (username.trim().length < 3) {
      setError('Username must be at least 3 characters.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            username: username.trim(),
          },
        },
      });

      if (signUpError) throw signUpError;

      if (data.user && data.session?.access_token) {
        const res = await fetch('/api/profile', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${data.session.access_token}`,
          },
          body: JSON.stringify({ id: data.user.id, username: username.trim() }),
        });

        if (!res.ok) {
          const body = await res.json();
          throw new Error(body.error || 'Failed to create user profile');
        }
      }

      router.push('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create account.');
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
            <div role="alert" className="mb-4 p-3 rounded-xl bg-[#f0686b]/12 border border-[#f0686b]/40 text-xs font-medium text-[#c94145]">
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
                autoComplete="email"
                placeholder="you@example.com"
                className="mt-1.5 w-full px-3.5 py-3 rounded-[13px] bg-white/85 border border-[#1e235a]/14 text-sm font-normal text-[#12142b] focus:outline-none focus:ring-2 focus:ring-[#4f9dff]"
              />
            </label>

            <label className="block text-sm font-semibold">
              Password
              <div className="relative mt-1.5">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="new-password"
                  placeholder="••••••••"
                  className="w-full px-3.5 py-3 pr-16 rounded-[13px] bg-white/85 border border-[#1e235a]/14 text-sm font-normal text-[#12142b] focus:outline-none focus:ring-2 focus:ring-[#4f9dff]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#565d7d] hover:text-[#12142b] cursor-pointer"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </label>

            <label className="block text-sm font-semibold">
              Confirm password
              <input
                type={showPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                autoComplete="new-password"
                placeholder="••••••••"
                className="mt-1.5 w-full px-3.5 py-3 rounded-[13px] bg-white/85 border border-[#1e235a]/14 text-sm font-normal text-[#12142b] focus:outline-none focus:ring-2 focus:ring-[#4f9dff]"
              />
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="btn-press w-full py-3 rounded-[14px] bg-[#12142b] text-[#f4f5fb] text-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 cursor-pointer"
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
