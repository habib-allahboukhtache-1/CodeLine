"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { GlobalNav, Footer, GlassBackdrop } from '../../components/ui/Navigation';
import { TiltGlassCard } from '../../components/ui/TiltGlassCard';
import { CountUpNumber } from '../../components/ui/CountUpNumber';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';

export default function LeaderboardPage() {
  const { user } = useAuth();
  interface Ranking {
    id: string;
    username: string;
    solved: number;
    accpt: string;
    rank: number;
  }
  const [rankings, setRankings] = useState<Ranking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadRankings() {
      const [{ data: profiles }, { data: submissions }] = await Promise.all([
        supabase.from('profiles').select('id, username'),
        supabase.from('submissions').select('user_id, status, problem_id'),
      ]);

      if (profiles && submissions) {
        const statsMap = new Map<string, { total: number; accepted: number; solvedSet: Set<string> }>();
        profiles.forEach((p) => statsMap.set(p.id, { total: 0, accepted: 0, solvedSet: new Set() }));

        submissions.forEach((sub) => {
          const uStats = statsMap.get(sub.user_id);
          if (uStats) {
            uStats.total++;
            if (sub.status === 'ACCEPTED') {
              uStats.accepted++;
              uStats.solvedSet.add(sub.problem_id);
            }
          }
        });

        const newRankings = profiles
          .map((p) => {
            const st = statsMap.get(p.id)!;
            const solved = st.solvedSet.size;
            const accpt = st.total > 0 ? ((st.accepted / st.total) * 100).toFixed(1) + '%' : '0.0%';
            return {
              id: p.id,
              username: p.username,
              solved,
              accpt,
            };
          })
          .sort((a, b) => b.solved - a.solved)
          .map((r, i) => ({ ...r, rank: i + 1 }));

        setRankings(newRankings);
      }
      setLoading(false);
    }
    loadRankings();
  }, []);

  const topThree = rankings.slice(0, 3);
  const podiumOrder =
    topThree.length === 3
      ? [topThree[1], topThree[0], topThree[2]]
      : topThree;

  return (
    <div className="min-h-screen flex flex-col relative bg-[#f4f5fb] text-[#12142b]">
      <GlassBackdrop />
      <GlobalNav />

      <main className="relative z-10 flex-grow w-full max-w-[1140px] mx-auto px-4 py-9 space-y-6 animate-glass-up">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">Leaderboard</h1>
          <p className="text-[#565d7d] mt-1">Ranked by unique problems solved.</p>
        </div>

        {/* Top 3 Podium */}
        {!loading && topThree.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
            {podiumOrder.map((entry) => {
              const isFirst = entry.rank === 1;
              const accent =
                entry.rank === 1 ? '#4f9dff' : entry.rank === 2 ? '#ff7a4d' : '#2fbf82';
              const isMe = user && entry.id === user.id;

              return (
                <TiltGlassCard
                  key={entry.id}
                  className={`glass-panel p-6 ${isFirst ? 'sm:py-8' : ''}`}
                >
                  <Link href={`/users/${entry.username}`} className="block space-y-3">
                    <div className="flex items-center justify-between">
                      <span
                        className="inline-flex items-center justify-center w-8 h-8 rounded-full font-mono text-sm font-bold text-white"
                        style={{ backgroundColor: accent }}
                      >
                        #{entry.rank}
                      </span>
                      {isMe && (
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#4f9dff]/15 text-[#4f9dff]">
                          You
                        </span>
                      )}
                    </div>
                    <h2 className="text-lg font-bold text-[#12142b] truncate">{entry.username}</h2>
                    <div className="flex items-baseline justify-between">
                      <span className="font-mono text-3xl font-bold text-[#12142b]">
                        <CountUpNumber value={entry.solved} />
                      </span>
                      <span className="text-xs text-[#565d7d] font-mono">
                        {entry.accpt} accpt
                      </span>
                    </div>
                  </Link>
                </TiltGlassCard>
              );
            })}
          </div>
        )}

        {/* Full Table */}
        <div className="glass-solid overflow-hidden">
          {loading ? (
            <div className="p-6 space-y-3">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-12 rounded-xl bg-[#1e235a]/8 animate-pulse" />
              ))}
            </div>
          ) : rankings.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <h3 className="text-lg font-semibold">No solvers yet</h3>
              <p className="text-sm text-[#565d7d]">Solve a problem to claim #1 on the board.</p>
              <Link
                href="/problems"
                className="btn-press inline-block px-5 py-2.5 rounded-[14px] bg-[#12142b] text-white text-sm font-semibold"
              >
                Start solving
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#1e235a]/12 text-xs font-semibold uppercase tracking-wider text-[#565d7d]">
                    <th className="py-3.5 px-5 w-24">Rank</th>
                    <th className="py-3.5 px-5">User</th>
                    <th className="py-3.5 px-5 text-right">Solved</th>
                    <th className="py-3.5 px-5 text-right hidden sm:table-cell">Acceptance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1e235a]/10 text-sm">
                  {rankings.map((row, idx) => {
                    const isMe = user && row.id === user.id;
                    return (
                      <tr
                        key={row.id}
                        style={{ animationDelay: `${idx * 25}ms` }}
                        className={`animate-glass-up transition-colors ${
                          isMe ? 'bg-[#4f9dff]/14 font-semibold' : 'hover:bg-[#4f9dff]/8'
                        }`}
                      >
                        <td className="py-4 px-5 font-mono font-bold">
                          <span
                            className="inline-flex items-center justify-center w-7 h-7 rounded-full text-xs"
                            style={{
                              backgroundColor:
                                row.rank === 1
                                  ? '#4f9dff'
                                  : row.rank === 2
                                  ? '#ff7a4d'
                                  : row.rank === 3
                                  ? '#2fbf82'
                                  : 'transparent',
                              color: row.rank <= 3 ? '#ffffff' : '#12142b',
                            }}
                          >
                            {row.rank}
                          </span>
                        </td>
                        <td className="py-4 px-5 font-semibold text-[#12142b]">
                          <Link href={`/users/${row.username}`} className="hover:text-[#4f9dff] inline-flex items-center gap-2">
                            <span>{row.username}</span>
                            {isMe && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#4f9dff]/20 text-[#4f9dff]">
                                You
                              </span>
                            )}
                          </Link>
                        </td>
                        <td className="py-4 px-5 text-right font-mono font-semibold">{row.solved}</td>
                        <td className="py-4 px-5 text-right font-mono text-[#565d7d] hidden sm:table-cell">
                          {row.accpt}
                        </td>
                      </tr>
                    );
                  })}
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
