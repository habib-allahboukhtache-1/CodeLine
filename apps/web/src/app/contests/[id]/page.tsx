"use client";

import React, { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '../../../lib/supabase';
import { useAuth } from '../../../context/AuthContext';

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
  const [contest, setContest] = useState<any>(null);
  const [problems, setProblems] = useState<any[]>([]);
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

      let userSubs: any[] = [];
      if (user) {
        const { data: subs } = await supabase
          .from('submissions')
          .select('problem_id, status')
          .eq('user_id', user.id);
        userSubs = subs || [];
      }

      const mapped = (contestProblems || []).map((cp: any) => {
        const subsForProb = userSubs.filter((s) => s.problem_id === cp.problem_id);
        const isSolved = subsForProb.some((s) => s.status === 'ACCEPTED');
        const hasFailed = !isSolved && subsForProb.some((s) => s.status !== 'QUEUED' && s.status !== 'RUNNING');

        const status = isSolved ? 'solved' : hasFailed ? 'failed' : 'unsolved';
        const dot = isSolved ? 'text-stamp-green' : hasFailed ? 'text-stamp-red' : 'text-stamp-amber';

        return {
          letter: cp.label,
          problemId: cp.problem_id,
          title: cp.problems?.title || 'Untitled Problem',
          status,
          dot,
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
      <div className="min-h-screen flex items-center justify-center bg-[#1B1F1A] text-[#EEF0EC] font-mono uppercase tracking-widest">
        Loading Contest...
      </div>
    );
  }

  if (!contest) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#1B1F1A] text-[#EEF0EC] font-mono space-y-4">
        <div className="text-xl uppercase tracking-widest">Contest Not Found</div>
        <Link href="/contests" className="text-stamp-red hover:underline text-sm">
          Back to Contests
        </Link>
      </div>
    );
  }

  const hasStarted = nowMs >= new Date(contest.start_time).getTime();
  const hasEnded = nowMs > new Date(contest.end_time).getTime();

  return (
    <div className="min-h-screen flex flex-col relative bg-[#1B1F1A] text-[#EEF0EC] font-sans selection:bg-white/20">
      
      {/* Top minimal nav */}
      <nav className="flex justify-between items-center px-6 py-4 border-b border-white/10">
        <Link href="/" className="font-stamp text-xl font-bold uppercase tracking-tight">CodeArena</Link>
        <div className="font-sans text-sm text-white/50">The Judge&apos;s Desk</div>
      </nav>

      <main className="flex-grow max-w-4xl mx-auto w-full px-6 md:px-12 py-12 flex flex-col">
        
        <h1 className="font-stamp text-2xl font-bold mb-8 uppercase tracking-widest text-white/90">
          {contest.title}
        </h1>
        
        <div className="flex flex-col items-center justify-center mb-16 space-y-4">
          <div className="font-mono text-4xl md:text-6xl tracking-tight text-white">
            {hasEnded
              ? 'CONTEST ENDED'
              : hasStarted
              ? `TIME REMAINING: ${formatCountdown(contest.end_time, nowMs)}`
              : `STARTS IN: ${formatCountdown(contest.start_time, nowMs)}`}
          </div>
          <div className="font-mono text-lg text-white/70 space-y-1 text-center">
            <div>CURRENT SCORE: {participant.score} pts</div>
            <div>CURRENT RANK: {participant.rank}</div>
          </div>
        </div>

        <div className="w-full relative">
          <Link href={`/contests/${id}/standings`} className="absolute -top-8 right-0 text-stamp-red hover:underline font-mono text-sm">
            View Leaderboard
          </Link>
          <Link href="/problems" className="absolute -top-8 left-0 text-stamp-red hover:underline font-mono text-sm">
            Open Problem Set
          </Link>

          <div className="border-t border-white/20">
            {problems.length === 0 ? (
              <div className="py-8 text-center font-mono text-white/50 border-b border-white/10">
                No problems assigned to this contest yet.
              </div>
            ) : problems.map((prob) => (
              <Link key={prob.problemId} href={`/problems/${prob.problemId}`} className="flex items-center justify-between py-6 border-b border-white/10 hover:bg-white/5 transition-colors group cursor-pointer px-4">
                
                <div className="flex items-center gap-6">
                  <span className="font-mono text-xl text-white/80 w-8">{prob.letter}</span>
                  <span className={`text-xs ${prob.dot}`}>●</span>
                  <span className="font-sans text-lg">{prob.title}</span>
                </div>
                
                <div className="font-sans text-sm">
                  {prob.status === 'solved' && (
                    <span className="text-white/70 text-xl">✓</span>
                  )}
                  {prob.status === 'failed' && (
                    <span className="text-stamp-red font-mono">✗ Attempted</span>
                  )}
                </div>

              </Link>
            ))}
          </div>
        </div>

      </main>

    </div>
  );
}
