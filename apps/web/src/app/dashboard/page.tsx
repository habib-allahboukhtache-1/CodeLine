"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { GlobalNav, Footer, GlassBackdrop } from '../../components/ui/Navigation';
import { DifficultyTag } from '../../components/ui/DifficultyTag';
import { TiltGlassCard } from '../../components/ui/TiltGlassCard';
import { CountUpNumber } from '../../components/ui/CountUpNumber';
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

      const [{ data: userSubs }, { data: allAccepted }] = await Promise.all([
        supabase
          .from('submissions')
          .select('id, status, created_at, problem_id, problems(difficulty)')
          .eq('user_id', user.id),
        supabase
          .from('submissions')
          .select('user_id, problem_id')
          .eq('status', 'ACCEPTED'),
      ]);

      if (userSubs) {
        setTotalSubmissions(userSubs.length);
        const acceptedSubs = userSubs.filter((s) => s.status === 'ACCEPTED');
        const uniqueSolved = new Set(acceptedSubs.map((s) => s.problem_id));
        setSolvedCount(uniqueSolved.size);

        const rate =
          userSubs.length > 0
            ? `${((acceptedSubs.length / userSubs.length) * 100).toFixed(1)}%`
            : '0%';
        setAcceptanceRate(rate);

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
        setRank(idx >= 0 ? `#${idx + 1}` : '—');
      }
    }

    loadDashboard();
  }, [user]);

  const getColorForIntensity = (intensity: number) => {
    switch (intensity) {
      case 1: return 'bg-[#4f9dff]/35';
      case 2: return 'bg-[#4f9dff]/60';
      case 3: return 'bg-[#4f9dff]/85';
      case 4: return 'bg-[#12142b]';
      default: return 'bg-[#1e235a]/10';
    }
  };

  return (
    <div className="min-h-screen flex flex-col relative bg-[#f4f5fb] text-[#12142b]">
      <GlassBackdrop />
      <GlobalNav />

      <main className="relative z-10 flex-grow w-full max-w-[1140px] mx-auto px-4 py-9 space-y-6 animate-glass-up">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
              {user ? user.username : 'Dashboard'}
            </h1>
            <p className="text-[#565d7d] mt-1">Your progress and activity.</p>
          </div>
          {user && (
            <Link
              href="/settings"
              className="px-4 py-2 rounded-[14px] bg-white/85 border border-[#1e235a]/14 text-sm font-semibold hover:border-[#4f9dff] transition-colors"
            >
              Settings
            </Link>
          )}
        </div>

        {!authLoading && !user ? (
          <div className="glass-panel p-12 text-center space-y-3">
            <h3 className="text-lg font-semibold">Sign in to view your dashboard</h3>
            <p className="text-sm text-[#565d7d]">Track your solved problems, acceptance rate, and rank.</p>
            <Link
              href="/login"
              className="inline-block px-5 py-2.5 rounded-[14px] bg-[#12142b] text-white text-sm font-semibold"
            >
              Sign in
            </Link>
          </div>
        ) : (
          <>
            {/* Top 3 Stat Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <TiltGlassCard className="glass-panel p-6">
                <p className="text-sm text-[#565d7d]">Solved</p>
                <p className="text-4xl font-bold mt-1 font-mono">
                  <CountUpNumber value={solvedCount} />
                </p>
              </TiltGlassCard>
              <TiltGlassCard className="glass-panel p-6">
                <p className="text-sm text-[#565d7d]">Acceptance</p>
                <p className="text-4xl font-bold mt-1 font-mono">
                  <CountUpNumber value={parseFloat(acceptanceRate) || 0} decimals={1} suffix="%" />
                </p>
              </TiltGlassCard>
              <TiltGlassCard className="glass-panel p-6">
                <p className="text-sm text-[#565d7d]">Rank</p>
                <p className="text-4xl font-bold mt-1 font-mono">{rank}</p>
              </TiltGlassCard>
            </div>

            {/* Difficulty Breakdown */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { label: 'Easy' as const, data: diffStats.easy, barColor: '#2fbf82' },
                { label: 'Medium' as const, data: diffStats.medium, barColor: '#d89b1d' },
                { label: 'Hard' as const, data: diffStats.hard, barColor: '#f0686b' },
              ].map((item) => (
                <TiltGlassCard key={item.label} className="glass-panel p-6 space-y-3">
                  <DifficultyTag difficulty={item.label} />
                  <div className="h-2 rounded-full bg-[#1e235a]/10 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.min(100, item.data.solved * 20)}%`,
                        backgroundColor: item.barColor,
                      }}
                    />
                  </div>
                  <p className="text-sm text-[#565d7d]">
                    {item.data.solved} solved · {item.data.accepted} accepted
                  </p>
                </TiltGlassCard>
              ))}
            </div>

            {/* Activity Heatmap */}
            <div className="glass-solid p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold">Activity Heatmap</h2>
                <span className="text-xs font-mono text-[#565d7d]">{totalSubmissions} total submissions</span>
              </div>

              <div className="w-full overflow-x-auto pb-2">
                <div
                  className="grid gap-[3px] min-w-max"
                  style={{
                    gridTemplateColumns: 'repeat(52, minmax(0, 1fr))',
                    gridTemplateRows: 'repeat(7, minmax(0, 1fr))',
                  }}
                >
                  {heatmapData.map((intensity, i) => (
                    <div
                      key={i}
                      className={`w-3.5 h-3.5 rounded-[3px] ${getColorForIntensity(intensity)}`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}
