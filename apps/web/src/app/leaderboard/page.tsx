"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { GlobalNav, Footer, GlassBackdrop } from '../../components/ui/Navigation';
import { supabase } from '../../lib/supabase';

export default function LeaderboardPage() {
  const [rankings, setRankings] = useState<any[]>([]);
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

  return (
    <div className="min-h-screen flex flex-col relative bg-[#f4f5fb] text-[#12142b]">
      <GlassBackdrop />
      <GlobalNav />

      <main className="relative z-10 flex-grow w-full max-w-[1140px] mx-auto px-4 py-9 animate-glass-up">
        <div className="mb-6">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">Leaderboard</h1>
          <p className="text-[#565d7d] mt-1">Ranked by unique problems solved.</p>
        </div>

        <div className="glass-solid overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-sm text-[#565d7d]">Loading rankings...</div>
          ) : rankings.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <h3 className="text-lg font-semibold">No solvers yet</h3>
              <p className="text-sm text-[#565d7d]">Solve a problem to claim #1 on the board.</p>
              <Link
                href="/problems"
                className="inline-block px-5 py-2.5 rounded-[14px] bg-[#12142b] text-white text-sm font-semibold"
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
                  {rankings.map((user, idx) => (
                    <tr
                      key={user.id}
                      style={{ animationDelay: `${idx * 25}ms` }}
                      className="animate-glass-up hover:bg-[#4f9dff]/8 transition-colors"
                    >
                      <td className="py-4 px-5 font-mono font-bold">
                        <span
                          className="inline-flex items-center justify-center w-7 h-7 rounded-full text-xs"
                          style={{
                            backgroundColor:
                              user.rank === 1
                                ? '#4f9dff'
                                : user.rank === 2
                                ? '#ff7a4d'
                                : user.rank === 3
                                ? '#2fbf82'
                                : 'transparent',
                            color: user.rank <= 3 ? '#ffffff' : '#12142b',
                          }}
                        >
                          {user.rank}
                        </span>
                      </td>
                      <td className="py-4 px-5 font-semibold text-[#12142b]">
                        <Link href={`/users/${user.username}`} className="hover:text-[#4f9dff]">
                          {user.username}
                        </Link>
                      </td>
                      <td className="py-4 px-5 text-right font-mono font-semibold">{user.solved}</td>
                      <td className="py-4 px-5 text-right font-mono text-[#565d7d] hidden sm:table-cell">
                        {user.accpt}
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
