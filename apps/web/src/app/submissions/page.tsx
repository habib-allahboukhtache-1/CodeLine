"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { GlobalNav, Footer, GlassBackdrop } from '../../components/ui/Navigation';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import type { Submission } from '../../lib/types';

type SubmissionRow = Pick<Submission, 'id' | 'created_at' | 'language' | 'status' | 'runtime_ms' | 'memory_kb'> & {
  problems?: { title: string } | null;
};

const VERDICT_FILTERS = ['All', 'Accepted', 'Wrong Answer', 'TLE', 'Runtime Error', 'Pending'];
const LANG_FILTERS = ['All', 'Python 3', 'C++', 'Java', 'JavaScript'];

function verdictBadgeClass(status: string): string {
  if (status === 'ACCEPTED') return 'text-[#1c8f60] border-[#2fbf82]/50 bg-[#2fbf82]/10';
  if (status === 'QUEUED' || status === 'RUNNING') return 'text-[#a36f09] border-[#d89b1d]/50 bg-[#d89b1d]/10';
  return 'text-[#c94145] border-[#f0686b]/50 bg-[#f0686b]/10';
}

export default function MySubmissionsPage() {
  const { user, loading: authLoading } = useAuth();
  const [activeVerdict, setActiveVerdict] = useState('All');
  const [activeLang, setActiveLang] = useState('All');
  const [submissions, setSubmissions] = useState<SubmissionRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }

    async function fetchSubmissions() {
      let query = supabase
        .from('submissions')
        .select('id, created_at, language, status, runtime_ms, memory_kb, problems ( title )')
        .eq('user_id', user!.id)
        .order('created_at', { ascending: false });

      if (activeVerdict !== 'All') {
        const verdictMap: Record<string, string> = {
          Accepted: 'ACCEPTED',
          'Wrong Answer': 'WRONG_ANSWER',
          TLE: 'TIME_LIMIT_EXCEEDED',
          'Runtime Error': 'RUNTIME_ERROR',
        };
        if (activeVerdict === 'Pending') {
          query = query.in('status', ['QUEUED', 'RUNNING']);
        } else if (verdictMap[activeVerdict]) {
          query = query.eq('status', verdictMap[activeVerdict]);
        }
      }

      if (activeLang !== 'All') {
        const langMap: Record<string, string> = {
          'Python 3': 'python',
          Java: 'java',
          'C++': 'cpp',
          JavaScript: 'javascript',
        };
        if (langMap[activeLang]) query = query.eq('language', langMap[activeLang]);
      }

      const { data } = await query;
      if (data) {
        // The embed cardinality is unknown to the untyped client: normalize to one row.
        setSubmissions(
          data.map((row) => ({
            ...row,
            problems: Array.isArray(row.problems) ? row.problems[0] ?? null : row.problems,
          }))
        );
      }
      setLoading(false);
    }

    fetchSubmissions();
  }, [user, authLoading, activeVerdict, activeLang]);

  return (
    <div className="min-h-screen flex flex-col relative bg-[#f4f5fb] text-[#12142b]">
      <GlassBackdrop />
      <GlobalNav />

      <main className="relative z-10 flex-grow w-full max-w-[1140px] mx-auto px-4 py-9 animate-glass-up">
        <div className="mb-6">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">Submissions</h1>
          <p className="text-[#565d7d] mt-1">Every attempt, with its verdict and runtime.</p>
        </div>

        {/* Glass Filters */}
        <div className="glass-panel p-5 mb-5 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#565d7d] mr-2">
              Verdict:
            </span>
            {VERDICT_FILTERS.map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setActiveVerdict(v)}
                className={`px-3 py-1 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                  activeVerdict === v
                    ? 'bg-[#12142b] text-white border-[#12142b]'
                    : 'bg-white/75 text-[#565d7d] border-[#1e235a]/12 hover:text-[#12142b]'
                }`}
              >
                {v}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#565d7d] mr-2">
              Language:
            </span>
            {LANG_FILTERS.map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setActiveLang(l)}
                className={`px-3 py-1 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                  activeLang === l
                    ? 'bg-[#4f9dff] text-white border-[#4f9dff]'
                    : 'bg-white/75 text-[#565d7d] border-[#1e235a]/12 hover:text-[#12142b]'
                }`}
              >
                {l}
              </button>
            ))}
          </div>
        </div>

        {/* Table / Empty State */}
        <div className="glass-solid overflow-hidden">
          {!authLoading && !user ? (
            <div className="p-12 text-center space-y-3">
              <h3 className="text-lg font-semibold">Sign in to view your submissions</h3>
              <p className="text-sm text-[#565d7d]">Your judged runs and verdicts appear here.</p>
              <Link
                href="/login"
                className="inline-block px-5 py-2.5 rounded-[14px] bg-[#12142b] text-white text-sm font-semibold"
              >
                Sign in
              </Link>
            </div>
          ) : loading ? (
            <div className="p-12 text-center text-sm text-[#565d7d]">Loading submissions...</div>
          ) : submissions.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <h3 className="text-lg font-semibold">No submissions yet</h3>
              <p className="text-sm text-[#565d7d]">Solve a problem and your results show up here.</p>
              <Link
                href="/problems"
                className="inline-block px-5 py-2.5 rounded-[14px] bg-[#12142b] text-white text-sm font-semibold"
              >
                Solve your first
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#1e235a]/12 text-xs font-semibold uppercase tracking-wider text-[#565d7d]">
                    <th className="py-3.5 px-5">Time</th>
                    <th className="py-3.5 px-5">Problem</th>
                    <th className="py-3.5 px-5 hidden sm:table-cell">Language</th>
                    <th className="py-3.5 px-5">Verdict</th>
                    <th className="py-3.5 px-5 text-right hidden sm:table-cell">Runtime</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1e235a]/10 text-sm">
                  {submissions.map((sub, idx) => (
                    <tr
                      key={sub.id}
                      style={{ animationDelay: `${idx * 25}ms` }}
                      className="animate-glass-up hover:bg-[#4f9dff]/8 transition-colors"
                    >
                      <td className="py-4 px-5 text-xs font-mono text-[#565d7d] whitespace-nowrap">
                        {new Date(sub.created_at).toLocaleString()}
                      </td>
                      <td className="py-4 px-5 font-semibold text-[#12142b]">
                        <Link href={`/submissions/${sub.id}`} className="hover:text-[#4f9dff]">
                          {sub.problems?.title || 'Problem'}
                        </Link>
                      </td>
                      <td className="py-4 px-5 text-[#565d7d] uppercase font-mono text-xs hidden sm:table-cell">
                        {sub.language}
                      </td>
                      <td className="py-4 px-5">
                        <Link href={`/submissions/${sub.id}`}>
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full border text-xs font-semibold ${verdictBadgeClass(
                              sub.status
                            )}`}
                          >
                            {sub.status.replace(/_/g, ' ')}
                          </span>
                        </Link>
                      </td>
                      <td className="py-4 px-5 text-right font-mono text-xs text-[#565d7d] hidden sm:table-cell">
                        {sub.runtime_ms ? `${sub.runtime_ms} ms` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
