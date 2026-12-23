"use client";

import React, { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { GlobalNav, Footer, GlassBackdrop } from '../../../../components/ui/Navigation';
import { supabase } from '../../../../lib/supabase';
import { useAuth } from '../../../../context/AuthContext';
import type { Contest } from '../../../../lib/types';

interface StandingRow {
  rank: number;
  userId: string;
  username: string;
  score: number;
  penalty: number;
  highlighted: boolean;
}

export default function ContestStandingsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { user } = useAuth();
  const [contest, setContest] = useState<Contest | null>(null);
  const [standings, setStandings] = useState<StandingRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadStandings() {
      const [{ data: contestData }, { data: participants }] = await Promise.all([
        supabase.from('contests').select('*').eq('id', id).single(),
        supabase
          .from('contest_participants')
          .select('user_id, score, penalty, profiles(username)')
          .eq('contest_id', id)
          .order('score', { ascending: false })
          .order('penalty', { ascending: true }),
      ]);

      if (contestData) setContest(contestData);
      if (participants) {
        setStandings(
          participants.map((p, idx): StandingRow => {
            // The untyped client types the many-to-one embed as an array.
            const joinedProfile = Array.isArray(p.profiles) ? p.profiles[0] : p.profiles;
            return {
              rank: idx + 1,
              userId: p.user_id,
              username: joinedProfile?.username || 'Anonymous',
              score: p.score ?? 0,
              penalty: p.penalty ?? 0,
              highlighted: user ? p.user_id === user.id : false,
            };
          })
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
        () => loadStandings()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [id, user]);

  return (
    <div className="min-h-screen flex flex-col relative bg-[#f4f5fb] text-[#12142b]">
      <GlassBackdrop />
      <GlobalNav />

      <main className="relative z-10 flex-grow w-full max-w-[1140px] mx-auto px-4 py-9 space-y-6 animate-glass-up">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Standings{contest ? ` · ${contest.title}` : ''}
            </h1>
            <p className="text-sm text-[#565d7d] mt-1">Live updating via Supabase Realtime.</p>
          </div>
          <Link
            href={`/contests/${id}`}
            className="text-sm font-semibold text-[#4f9dff] hover:underline"
          >
            Back to contest →
          </Link>
        </div>

        <div className="glass-solid overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-sm text-[#565d7d]">Loading standings...</div>
          ) : standings.length === 0 ? (
            <div className="p-12 text-center text-sm text-[#565d7d]">
              No participants recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#1e235a]/12 text-xs font-semibold uppercase tracking-wider text-[#565d7d]">
                    <th className="py-3.5 px-5 w-20">Rank</th>
                    <th className="py-3.5 px-5">User</th>
                    <th className="py-3.5 px-5 text-right">Score</th>
                    <th className="py-3.5 px-5 text-right">Penalty</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1e235a]/10 text-sm">
                  {standings.map((row) => (
                    <tr
                      key={row.userId}
                      className={row.highlighted ? 'bg-[#4f9dff]/12 font-semibold' : 'hover:bg-[#4f9dff]/6'}
                    >
                      <td className="py-4 px-5 font-mono">{row.rank}</td>
                      <td className="py-4 px-5">
                        <Link href={`/users/${row.username}`} className="hover:text-[#4f9dff]">
                          {row.username}
                        </Link>
                      </td>
                      <td className="py-4 px-5 text-right font-mono">{row.score} pts</td>
                      <td className="py-4 px-5 text-right font-mono text-[#565d7d]">{row.penalty}m</td>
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
