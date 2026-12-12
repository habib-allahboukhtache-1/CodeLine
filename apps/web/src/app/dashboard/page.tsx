"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { GlobalNav, Footer } from '../../components/ui/Navigation';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const [solvedCount, setSolvedCount] = useState(0);
  const [acceptanceRate, setAcceptanceRate] = useState('0%');
  const [rank, setRank] = useState<string>('—');
  const [heatmapData, setHeatmapData] = useState<number[]>(Array(52 * 7).fill(0));
  const [diffStats, setDiffStats] = useState({
    easy: { solved: 0, accepted: 0 },
    medium: { solved: 0, accepted: 0 },
    hard: { solved: 0, accepted: 0 },
  });
  const [totalSubmissions, setTotalSubmissions] = useState(0);

  useEffect(() => {
    async function loadDashboard() {
      if (!user) return;

      const { data: userSubs } = await supabase
        .from('submissions')
        .select('id, status, created_at, problem_id, problems(difficulty)')
        .eq('user_id', user.id);

      const { data: allAccepted } = await supabase
        .from('submissions')
        .select('user_id, problem_id')
        .eq('status', 'ACCEPTED');

      if (userSubs) {
        setTotalSubmissions(userSubs.length);
        const acceptedSubs = userSubs.filter((s) => s.status === 'ACCEPTED');
        const uniqueSolved = new Set(acceptedSubs.map((s) => s.problem_id));
        setSolvedCount(uniqueSolved.size);

        const rate = userSubs.length > 0
          ? `${((acceptedSubs.length / userSubs.length) * 100).toFixed(1)}%`
          : '0%';
        setAcceptanceRate(rate);

        // Difficulty breakdown
        const solvedByDiff = {
          easy: new Set<string>(),
          medium: new Set<string>(),
          hard: new Set<string>(),
        };
        const acceptedByDiff = { easy: 0, medium: 0, hard: 0 };

        for (const s of acceptedSubs) {
          const rawDiff = String((s.problems as any)?.difficulty || '').toLowerCase();
          if (rawDiff === 'easy' || rawDiff === 'medium' || rawDiff === 'hard') {
            const diffKey: 'easy' | 'medium' | 'hard' = rawDiff;
            solvedByDiff[diffKey].add(s.problem_id);
            acceptedByDiff[diffKey] += 1;
          }
        }

        setDiffStats({
          easy: { solved: solvedByDiff.easy.size, accepted: acceptedByDiff.easy },
          medium: { solved: solvedByDiff.medium.size, accepted: acceptedByDiff.medium },
          hard: { solved: solvedByDiff.hard.size, accepted: acceptedByDiff.hard },
        });

        // 52x7 heatmap (last 364 days)
        const countsByDay = new Map<string, number>();
        for (const s of userSubs) {
          const dayKey = new Date(s.created_at).toISOString().slice(0, 10);
          countsByDay.set(dayKey, (countsByDay.get(dayKey) || 0) + 1);
        }

        const today = new Date();
        const cells: number[] = [];
        for (let offset = 363; offset >= 0; offset--) {
          const d = new Date(today);
          d.setDate(today.getDate() - offset);
          const key = d.toISOString().slice(0, 10);
          const count = countsByDay.get(key) || 0;
          const intensity = count === 0 ? 0 : count === 1 ? 1 : count <= 3 ? 2 : count <= 6 ? 3 : 4;
          cells.push(intensity);
        }
        setHeatmapData(cells);
      }

      if (allAccepted) {
        const solvedMap = new Map<string, Set<string>>();
        for (const row of allAccepted) {
          const set = solvedMap.get(row.user_id) ?? new Set<string>();
          set.add(row.problem_id);
          solvedMap.set(row.user_id, set);
        }
        const sorted = Array.from(solvedMap.entries()).sort((a, b) => b[1].size - a[1].size);
        const idx = sorted.findIndex(([uid]) => uid === user.id);
        setRank(idx >= 0 ? `${idx + 1}` : 'Unranked');
      }
    }

    loadDashboard();
  }, [user]);

  const getColorForIntensity = (intensity: number) => {
    switch (intensity) {
      case 1: return 'bg-[#92b59b]';
      case 2: return 'bg-[#5c8b67]';
      case 3: return 'bg-[#3b6645]';
      case 4: return 'bg-[#1e4225]';
      default: return 'bg-[#c5d1c8]';
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f4f5f0] bg-graph-paper">
      <GlobalNav />

      <main className="flex-grow w-full max-w-5xl mx-auto px-6 py-12 relative z-10 flex flex-col">

        {/* Main Dashboard Container */}
        <div className="w-full bg-[#f4f5f0]/90 backdrop-blur-sm border border-ink-black shadow-[8px_8px_0px_0px_rgba(26,26,26,0.15)] p-8 md:p-12 font-mono text-ink-black">
          {!authLoading && !user ? (
            <div className="text-center py-12 space-y-4">
              <p className="uppercase tracking-widest text-sm">Log in to view your live dashboard metrics.</p>
              <Link
                href="/login"
                className="inline-block px-6 py-2 bg-stamp-red text-white uppercase text-sm tracking-widest font-bold border border-ink-black"
              >
                Login
              </Link>
            </div>
          ) : (
            <>
              {/* Top Stats Section */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-0 border-b border-ink-black pb-8 mb-8">
                <div className="flex flex-col justify-center px-4 md:border-r border-ink-black border-b md:border-b-0 pb-6 md:pb-0">
                  <span className="text-5xl md:text-7xl font-sans tracking-tight font-medium">{solvedCount}</span>
                  <span className="text-sm tracking-widest mt-2 uppercase">Solved Count</span>
                </div>
                <div className="flex flex-col justify-center px-4 md:px-8 md:border-r border-ink-black border-b md:border-b-0 py-6 md:py-0">
                  <span className="text-5xl md:text-7xl font-sans tracking-tight font-medium">{acceptanceRate}</span>
                  <span className="text-sm tracking-widest mt-2 uppercase">Acceptance Rate</span>
                </div>
                <div className="flex flex-col justify-center px-4 md:px-8 pt-6 md:pt-0">
                  <span className="text-5xl md:text-7xl font-sans tracking-tight font-medium">{rank}</span>
                  <span className="text-sm tracking-widest mt-2 uppercase">Current Rank</span>
                </div>
              </div>

              {/* Activity Heatmap */}
              <div className="mb-12 border-b border-ink-black pb-12">
                <h2 className="uppercase text-sm tracking-widest mb-1">Activity Heatmap</h2>
                <p className="uppercase text-xs tracking-widest text-ink-black/70 mb-6">12 Months of Competition</p>

                <div className="w-full overflow-x-auto pb-4">
                  <div
                    className="grid gap-[3px] min-w-max"
                    style={{
                      gridTemplateColumns: 'repeat(52, minmax(0, 1fr))',
                      gridTemplateRows: 'repeat(7, minmax(0, 1fr))'
                    }}
                  >
                    {heatmapData.map((intensity, i) => (
                      <div
                        key={i}
                        className={`w-4 h-4 rounded-sm ${getColorForIntensity(intensity)}`}
                      ></div>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2 mt-4 uppercase text-xs tracking-widest">
                  <span>Color Intensity</span>
                  <div className="flex gap-1">
                    <div className="w-3 h-3 rounded-sm bg-[#c5d1c8]"></div>
                    <div className="w-3 h-3 rounded-sm bg-[#92b59b]"></div>
                    <div className="w-3 h-3 rounded-sm bg-[#5c8b67]"></div>
                    <div className="w-3 h-3 rounded-sm bg-[#3b6645]"></div>
                    <div className="w-3 h-3 rounded-sm bg-[#1e4225]"></div>
                  </div>
                </div>
              </div>

              {/* Difficulty Stats */}
              <div className="mb-12 border-b border-ink-black pb-12">
                <table className="w-full text-left uppercase text-sm tracking-widest">
                  <thead>
                    <tr className="border-b border-ink-black">
                      <th className="py-2 font-normal w-1/3">Difficulty <span className="inline-block w-2 h-2 rounded-full bg-ink-black ml-1"></span></th>
                      <th className="py-2 font-normal w-1/3">Solved</th>
                      <th className="py-2 font-normal w-1/3">Accepted</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-ink-black/20">
                      <td className="py-3 flex items-center gap-2">Easy <span className="w-2 h-2 rounded-full bg-stamp-green"></span></td>
                      <td className="py-3">{diffStats.easy.solved}</td>
                      <td className="py-3">{diffStats.easy.accepted}</td>
                    </tr>
                    <tr className="border-b border-ink-black/20">
                      <td className="py-3 flex items-center gap-2">Medium <span className="w-2 h-2 rounded-full bg-yellow-500"></span></td>
                      <td className="py-3">{diffStats.medium.solved}</td>
                      <td className="py-3">{diffStats.medium.accepted}</td>
                    </tr>
                    <tr>
                      <td className="py-3 flex items-center gap-2">Hard <span className="w-2 h-2 rounded-full bg-[#d95d39]"></span></td>
                      <td className="py-3">{diffStats.hard.solved}</td>
                      <td className="py-3">{diffStats.hard.accepted}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Milestones & Settings */}
              <div>
                <ul className="space-y-2 uppercase text-sm tracking-widest mb-8">
                  <li className="flex items-center gap-3">
                    <span className="text-lg">✓</span>
                    {solvedCount} Unique Problems Solved
                  </li>
                  <li className="flex items-center gap-3">
                    <span className="text-lg">#</span>
                    {totalSubmissions} Total Submissions Recorded
                  </li>
                </ul>

                <Link
                  href="/settings"
                  className="inline-block px-6 py-2 bg-stamp-red text-white uppercase text-sm tracking-widest font-bold hover:bg-[#8f322b] transition-colors shadow-[2px_2px_0px_0px_rgba(26,26,26,1)] border border-ink-black"
                >
                  Go to Settings
                </Link>
              </div>
            </>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
