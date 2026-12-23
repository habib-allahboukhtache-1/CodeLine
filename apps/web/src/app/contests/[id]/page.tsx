"use client";

import React, { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { GlobalNav, Footer, GlassBackdrop } from '../../../components/ui/Navigation';
import { supabase } from '../../../lib/supabase';
import { useAuth } from '../../../context/AuthContext';
import type { Contest } from '../../../lib/types';

interface ContestProblemRow {
  letter: string;
  problemId: string;
  title: string;
  status: 'solved' | 'failed' | 'unsolved';
}

function formatCountdown(targetIso: string, nowMs: number): string {
  const diff = Math.max(0, Math.floor((new Date(targetIso).getTime() - nowMs) / 1000));
  const hrs = String(Math.floor(diff / 3600)).padStart(2, '0');
  const mins = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
  const secs = String(diff % 60).padStart(2, '0');
  return `${hrs}:${mins}:${secs}`;
}

export default function ContestDashboardPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { user } = useAuth();
  const [contest, setContest] = useState<Contest | null>(null);
  const [problems, setProblems] = useState<ContestProblemRow[]>([]);
  const [participant, setParticipant] = useState<{ score: number; rank: string }>({ score: 0, rank: '—' });
  const [loading, setLoading] = useState(true);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    async function loadContest() {
      const { data: contestData } = await supabase
        .from('contests')
        .select('*')
        .eq('id', id)
        .single();

      if (!contestData) {
        setLoading(false);
        return;
      }
      setContest(contestData);

      const { data: contestProblems } = await supabase
        .from('contest_problems')
        .select('label, problem_id, problems(id, title)')
        .eq('contest_id', id)
        .order('label', { ascending: true });

      let userSubs: { problem_id: string; status: string }[] = [];
      if (user) {
        const { data: subs } = await supabase
          .from('submissions')
          .select('problem_id, status')
          .eq('user_id', user.id);
        userSubs = subs || [];
      }

      const mapped = (contestProblems || []).map((cp): ContestProblemRow => {
        const subsForProb = userSubs.filter((s) => s.problem_id === cp.problem_id);
        const isSolved = subsForProb.some((s) => s.status === 'ACCEPTED');
        const hasFailed = !isSolved && subsForProb.some((s) => s.status !== 'QUEUED' && s.status !== 'RUNNING');
        // The untyped client types the many-to-one embed as an array.
        const joinedProblem = Array.isArray(cp.problems) ? cp.problems[0] : cp.problems;

        return {
          letter: cp.label,
          problemId: cp.problem_id,
          title: joinedProblem?.title || 'Untitled Problem',
          status: isSolved ? 'solved' : hasFailed ? 'failed' : 'unsolved',
        };
      });
      setProblems(mapped);

      if (user) {
        const { data: participants } = await supabase
          .from('contest_participants')
          .select('user_id, score, penalty')
          .eq('contest_id', id)
          .order('score', { ascending: false })
          .order('penalty', { ascending: true });

        if (participants) {
          const idx = participants.findIndex((p) => p.user_id === user.id);
          if (idx >= 0) {
            setParticipant({ score: participants[idx].score ?? 0, rank: `${idx + 1}` });
          }
        }
      }

      setLoading(false);
    }

    loadContest();
  }, [id, user]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-[#f4f5fb] text-[#12142b]">
        <GlassBackdrop />
        <GlobalNav />
        <div className="relative z-10 flex-grow flex items-center justify-center text-sm text-[#565d7d]">
          Loading contest...
        </div>
      </div>
    );
  }

  if (!contest) {
    return (
      <div className="min-h-screen flex flex-col bg-[#f4f5fb] text-[#12142b]">
        <GlassBackdrop />
        <GlobalNav />
        <div className="relative z-10 flex-grow flex flex-col items-center justify-center gap-3">
          <h1 className="text-2xl font-bold">Contest not found</h1>
          <Link href="/contests" className="text-sm font-semibold text-[#4f9dff] hover:underline">
            Back to contests →
          </Link>
        </div>
      </div>
    );
  }

  const hasStarted = nowMs >= new Date(contest.start_time).getTime();
  const hasEnded = nowMs > new Date(contest.end_time).getTime();

  return (
    <div className="min-h-screen flex flex-col relative bg-[#f4f5fb] text-[#12142b]">
      <GlassBackdrop />
      <GlobalNav />

      <main className="relative z-10 flex-grow w-full max-w-[960px] mx-auto px-4 py-9 space-y-6 animate-glass-up">
        <div className="glass-solid p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold">{contest.title}</h1>
            <p className="text-sm text-[#565d7d] mt-1 font-mono">
              Score: {participant.score} pts · Rank: {participant.rank}
            </p>
          </div>
          <div className="text-left sm:text-right">
            <p className="text-xs uppercase tracking-wider text-[#565d7d]">
              {hasEnded ? 'Status' : hasStarted ? 'Time remaining' : 'Starts in'}
            </p>
            <p className="font-mono text-2xl sm:text-3xl font-bold text-[#4f9dff] tabular-nums">
              {hasEnded
                ? 'Ended'
                : hasStarted
                ? formatCountdown(contest.end_time, nowMs)
                : formatCountdown(contest.start_time, nowMs)}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Problems</h2>
          <Link
            href={`/contests/${id}/standings`}
            className="text-sm font-semibold text-[#4f9dff] hover:underline"
          >
            View standings →
          </Link>
        </div>

        <div className="glass-solid overflow-hidden">
          {problems.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#565d7d]">
              No problems assigned to this contest yet.
            </div>
          ) : (
            <div className="divide-y divide-[#1e235a]/10">
              {problems.map((prob) => (
                <Link
                  key={prob.problemId}
                  href={`/problems/${prob.problemId}`}
                  className="p-5 flex items-center justify-between gap-4 hover:bg-[#4f9dff]/8 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <span className="font-mono text-sm font-bold text-[#4f9dff] w-6">
                      {prob.letter}
                    </span>
                    <span className="font-semibold text-[#12142b]">{prob.title}</span>
                  </div>
                  <span className="text-xs font-semibold">
                    {prob.status === 'solved' ? (
                      <span className="text-[#1c8f60]">✓ Solved</span>
                    ) : prob.status === 'failed' ? (
                      <span className="text-[#c94145]">✗ Attempted</span>
                    ) : (
                      <span className="text-[#565d7d]">Unsolved</span>
                    )}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
