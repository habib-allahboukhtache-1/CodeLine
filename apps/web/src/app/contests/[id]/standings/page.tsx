"use client";

import React, { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '../../../../lib/supabase';
import { useAuth } from '../../../../context/AuthContext';

function formatCountdown(targetIso: string, nowMs: number): string {
  const diff = Math.max(0, Math.floor((new Date(targetIso).getTime() - nowMs) / 1000));
  const hrs = String(Math.floor(diff / 3600)).padStart(2, '0');
  const mins = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
  const secs = String(diff % 60).padStart(2, '0');
  return `${hrs}:${mins}:${secs}`;
}

export default function ContestStandingsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { user } = useAuth();
  const [contest, setContest] = useState<any>(null);
  const [contestProblems, setContestProblems] = useState<any[]>([]);
  const [standings, setStandings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    async function loadStandings() {
      const { data: contestData } = await supabase
        .from('contests')
        .select('*')
        .eq('id', id)
        .single();

      if (contestData) setContest(contestData);

      const { data: probs } = await supabase
        .from('contest_problems')
        .select('label, problem_id')
        .eq('contest_id', id)
        .order('label', { ascending: true });

      setContestProblems(probs || []);

      const { data: participants } = await supabase
        .from('contest_participants')
        .select('user_id, score, penalty, profiles(username)')
        .eq('contest_id', id)
        .order('score', { ascending: false })
        .order('penalty', { ascending: true });

      if (participants) {
        setStandings(
          participants.map((p: any, idx: number) => ({
            rank: idx + 1,
            userId: p.user_id,
            username: p.profiles?.username || 'Anonymous',
            score: p.score ?? 0,
            penalty: p.penalty ?? 0,
            highlighted: user ? p.user_id === user.id : false,
          }))
        );
      }

      setLoading(false);
    }

    loadStandings();

    const channel = supabase
      .channel(`contest_standings_${id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'contest_participants', filter: `contest_id=eq.${id}` },
        () => {
          loadStandings();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [id, user]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#1B1F1A] text-[#EEF0EC] font-mono uppercase tracking-widest">
        Loading Standings...
      </div>
    );
  }

  const hasEnded = contest ? nowMs > new Date(contest.end_time).getTime() : true;

  return (
    <div className="min-h-screen flex flex-col relative bg-[#1B1F1A] text-[#EEF0EC] font-sans selection:bg-white/20 pb-16">
      
      <main className="max-w-6xl mx-auto w-full px-4 md:px-8 py-12 flex flex-col">
        
        <div className="flex items-center justify-between mb-2">
          <h1 className="font-stamp text-2xl font-bold uppercase tracking-widest text-white/90">
            CONTEST LEADERBOARD{contest ? ` - ${contest.title}` : ''}
          </h1>
          <Link href={`/contests/${id}`} className="text-stamp-red hover:underline font-mono text-sm">
            Back to Contest
          </Link>
        </div>
        
        <div className="font-sans text-sm text-white/70 mb-8">
          <div>Live Updating</div>
          <div>
            {contest
              ? hasEnded
                ? 'Contest Ended'
                : `Time Remaining: ${formatCountdown(contest.end_time, nowMs)}`
              : ''}
          </div>
        </div>

        <div className="w-full overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead>
              <tr className="border-b-2 border-white/20 font-mono text-sm text-white/90">
                <th className="py-3 px-4 w-16 text-center">Rank</th>
                <th className="py-3 px-4">Username</th>
                {contestProblems.map((cp) => (
                  <th key={cp.problem_id} className="py-3 px-4 text-center">
                    <span className="text-stamp-red text-[10px] mr-1">●</span>Probl {cp.label}
                  </th>
                ))}
                <th className="py-3 px-4 text-right">Score / Penalty</th>
              </tr>
            </thead>
            <tbody className="font-mono text-sm">
              {standings.length === 0 ? (
                <tr>
                  <td colSpan={3 + contestProblems.length} className="py-8 text-center text-white/50">
                    No participants recorded yet.
                  </td>
                </tr>
              ) : standings.map((row) => (
                <tr key={row.userId} className={`border-b border-white/10 relative ${row.highlighted ? 'bg-white/10 shadow-[inset_0_0_20px_rgba(255,255,255,0.05)]' : 'hover:bg-white/5'} transition-colors`}>
                  <td className="py-3 px-4 text-center">{row.rank}</td>
                  <td className="py-3 px-4">
                    <Link href={`/users/${row.username}`} className="hover:underline">
                      {row.username}
                    </Link>
                  </td>
                  {contestProblems.map((cp) => (
                    <td key={cp.problem_id} className="py-3 px-4 text-center text-white/40">—</td>
                  ))}
                  <td className="py-3 px-4 text-right">{row.score} pts ({row.penalty}m)</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

      </main>
    </div>
  );
}
