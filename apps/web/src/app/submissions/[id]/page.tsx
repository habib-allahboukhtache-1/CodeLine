"use client";

import React, { useEffect, useState, use } from 'react';
import Link from 'next/link';
import { GlobalNav, Footer, GlassBackdrop } from '../../../components/ui/Navigation';
import { supabase } from '../../../lib/supabase';
import type { Submission, SubmissionResult } from '../../../lib/types';

type SubmissionDetail = Omit<Submission, 'problems'> & {
  problems?: { id: string; title: string } | null;
};

export default function SubmissionResultPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [submission, setSubmission] = useState<SubmissionDetail | null>(null);
  const [results, setResults] = useState<SubmissionResult[]>([]);

  useEffect(() => {
    async function loadData() {
      const [{ data: sub }, { data: res }] = await Promise.all([
        supabase.from('submissions').select('*, problems(id, title)').eq('id', id).single(),
        supabase.from('submission_results').select('*, test_cases(*)').eq('submission_id', id),
      ]);
      if (sub) {
        // The untyped client types the many-to-one embed as an array.
        setSubmission({
          ...sub,
          problems: Array.isArray(sub.problems) ? sub.problems[0] ?? null : sub.problems,
        });
      }
      if (res) setResults(res);
    }
    loadData();

    const channel = supabase
      .channel(`sub_result_${id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'submissions',
          filter: `id=eq.${id}`,
        },
        (payload) => {
          setSubmission((prev) => ({ ...(prev || {}), ...(payload.new as Partial<SubmissionDetail>) }) as SubmissionDetail);
          if (payload.new.status !== 'QUEUED' && payload.new.status !== 'RUNNING') {
            loadData();
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [id]);

  if (!submission) {
    return (
      <div className="min-h-screen flex flex-col bg-[#f4f5fb] text-[#12142b]">
        <GlassBackdrop />
        <GlobalNav />
        <div className="relative z-10 flex-grow flex items-center justify-center text-sm text-[#565d7d]">
          Loading submission result...
        </div>
      </div>
    );
  }

  const status = submission.status;
  const isAccepted = status === 'ACCEPTED';
  const isPending = status === 'QUEUED' || status === 'RUNNING';
  const failingResult = results.find((r) => r.status !== 'ACCEPTED');

  return (
    <div className="min-h-screen flex flex-col relative bg-[#f4f5fb] text-[#12142b]">
      <GlassBackdrop />
      <GlobalNav />

      <main className="relative z-10 flex-grow w-full max-w-[960px] mx-auto px-4 py-9 space-y-6 animate-glass-up">
        <div className="glass-solid p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-mono uppercase tracking-wider text-[#565d7d]">
              Submission #{id.slice(0, 8)} · {submission.language}
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#12142b]">
              {submission.problems?.title || 'Problem Submission'}
            </h1>
          </div>

          <span
            className={`px-4 py-1.5 rounded-full border text-sm font-bold uppercase tracking-wide self-start sm:self-center ${
              isAccepted
                ? 'text-[#1c8f60] border-[#2fbf82]/50 bg-[#2fbf82]/10'
                : isPending
                ? 'text-[#a36f09] border-[#d89b1d]/50 bg-[#d89b1d]/10'
                : 'text-[#c94145] border-[#f0686b]/50 bg-[#f0686b]/10'
            }`}
          >
            {status.replace(/_/g, ' ')}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="glass-panel p-5">
            <p className="text-xs uppercase tracking-wider text-[#565d7d]">Runtime</p>
            <p className="text-2xl font-bold font-mono mt-1">
              {submission.runtime_ms ? `${submission.runtime_ms} ms` : '—'}
            </p>
          </div>
          <div className="glass-panel p-5">
            <p className="text-xs uppercase tracking-wider text-[#565d7d]">Test Cases</p>
            <p className="text-2xl font-bold font-mono mt-1">
              {results.filter((r) => r.status === 'ACCEPTED').length} / {results.length || '—'}
            </p>
          </div>
          <div className="glass-panel p-5 flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-wider text-[#565d7d]">Problem</p>
              <Link
                href={`/problems/${submission.problem_id}`}
                className="text-sm font-semibold text-[#4f9dff] hover:underline mt-1 inline-block"
              >
                Open editor →
              </Link>
            </div>
          </div>
        </div>

        {failingResult && (
          <div className="glass-solid p-6 space-y-3 border-[#f0686b]/40">
            <h2 className="text-base font-bold text-[#c94145]">
              Failed Case Output ({failingResult.status.replace(/_/g, ' ')})
            </h2>
            <pre className="p-4 rounded-2xl bg-[#0b0d1d] text-[#e6e9ff] font-mono text-xs overflow-auto">
              {failingResult.output || 'No output recorded.'}
            </pre>
          </div>
        )}

        <div className="glass-solid p-6 space-y-3">
          <h2 className="text-base font-bold text-[#12142b]">Submitted Source</h2>
          <pre className="p-5 rounded-2xl bg-[#0b0d1d] text-[#e6e9ff] font-mono text-xs sm:text-sm overflow-auto">
            {submission.source_code}
          </pre>
        </div>
      </main>

      <Footer />
    </div>
  );
}
