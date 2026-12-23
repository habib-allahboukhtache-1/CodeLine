"use client";

import { useState } from 'react';
import Link from 'next/link';
import { GlobalNav, Footer, GlassBackdrop } from '../../components/ui/Navigation';
import { supabase } from '../../lib/supabase';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus(null);
    setSubmitting(true);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/login`,
      });
      if (error) throw error;
      setStatus({
        type: 'success',
        text: 'Password reset link sent. Check your inbox.',
      });
    } catch (err) {
      setStatus({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not send reset email.',
      });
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
          <h1 className="text-3xl font-bold tracking-tight">Reset password</h1>
          <p className="text-sm text-[#565d7d] mt-1 mb-6">
            Enter your email and we&apos;ll send a reset link.
          </p>

          {status && (
            <div
              className={`mb-4 p-3 rounded-xl border text-xs font-medium ${
                status.type === 'success'
                  ? 'bg-[#2fbf82]/12 border-[#2fbf82]/40 text-[#1c8f60]'
                  : 'bg-[#f0686b]/12 border-[#f0686b]/40 text-[#c94145]'
              }`}
            >
              {status.text}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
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

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-[14px] bg-[#12142b] text-[#f4f5fb] text-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Sending...' : 'Send reset link'}
            </button>
          </form>

          <p className="mt-5 text-sm text-[#565d7d] text-center">
            Remembered it?{' '}
            <Link href="/login" className="font-semibold text-[#12142b] hover:text-[#4f9dff]">
              Back to sign in
            </Link>
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
}
