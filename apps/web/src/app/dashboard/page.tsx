"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { GlobalNav, Footer, GlassBackdrop } from '../../components/ui/Navigation';
import { DifficultyTag } from '../../components/ui/DifficultyTag';
import { TiltGlassCard } from '../../components/ui/TiltGlassCard';
import { CountUpNumber } from '../../components/ui/CountUpNumber';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';

interface HeatmapCell {
  date: string;
  count: number;
  intensity: number;
}

const DIFFICULTY_RANK: Record<string, number> = {
  EASY: 1,
  MEDIUM: 2,
  HARD: 3,
};

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const [loadingData, setLoadingData] = useState(true);
  const [solvedCount, setSolvedCount] = useState(0);
  const [acceptanceRate, setAcceptanceRate] = useState('0%');
  const [rank, setRank] = useState<string>('—');
  const [heatmapCells, setHeatmapCells] = useState<HeatmapCell[]>([]);
  const [hoveredCell, setHoveredCell] = useState<HeatmapCell | null>(null);
  const [nextProblem, setNextProblem] = useState<{ id: string; title: string; difficulty: 'Easy' | 'Medium' | 'Hard' } | null>(null);
  const [diffStats, setDiffStats] = useState({
    easy: { solved: 0, accepted: 0 },
    medium: { solved: 0, accepted: 0 },
    hard: { solved: 0, accepted: 0 },
  });
  const [totalSubmissions, setTotalSubmissions] = useState(0);

  useEffect(() => {
    async function loadDashboard() {
      if (!user) {
        setLoadingData(false);
        return;
      }

      const [{ data: userSubs }, { data: allAccepted }, { data: allProblems }] = await Promise.all([
        supabase
          .from('submissions')
          .select('id, status, created_at, problem_id, problems(difficulty)')
          .eq('user_id', user.id),
        supabase
          .from('submissions')
          .select('user_id, problem_id')
          .eq('status', 'ACCEPTED'),
        supabase
          .from('problems')
          .select('id, title, difficulty')
          .order('id', { ascending: true }),
      ]);

      const uniqueSolved = new Set<string>();

      if (userSubs) {
        setTotalSubmissions(userSubs.length);
        const acceptedSubs = userSubs.filter((s) => s.status === 'ACCEPTED');
        acceptedSubs.forEach((s) => uniqueSolved.add(s.problem_id));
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
          // The untyped client types the many-to-one embed as an array.
          const joinedProblem = Array.isArray(s.problems) ? s.problems[0] : s.problems;
          const rawDiff = String(joinedProblem?.difficulty || '').toLowerCase();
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
        const cells: HeatmapCell[] = [];
        for (let offset = 363; offset >= 0; offset--) {
          const d = new Date(today);
          d.setDate(today.getDate() - offset);
          const key = d.toISOString().slice(0, 10);
          const count = countsByDay.get(key) || 0;
          const intensity = count === 0 ? 0 : count === 1 ? 1 : count <= 3 ? 2 : count <= 6 ? 3 : 4;
          cells.push({ date: key, count, intensity });
        }
        setHeatmapCells(cells);
      }

      if (allProblems && allProblems.length > 0) {
        const sortedProbs = [...allProblems].sort((a, b) => {
          const ra = DIFFICULTY_RANK[(a.difficulty || 'EASY').toUpperCase()] ?? 9;
          const rb = DIFFICULTY_RANK[(b.difficulty || 'EASY').toUpperCase()] ?? 9;
          if (ra !== rb) return ra - rb;
          return String(a.title).localeCompare(String(b.title));
        });
        const next = sortedProbs.find((p) => !uniqueSolved.has(p.id)) || null;
        if (next) {
          const upper = (next.difficulty || 'EASY').toUpperCase();
          setNextProblem({
            id: next.id,
            title: next.title,
            difficulty: upper === 'HARD' ? 'Hard' : upper === 'MEDIUM' ? 'Medium' : 'Easy',
          });
        }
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

      setLoadingData(false);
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

  // Derive month labels for the 52 columns (7 cells per column)
  const monthLabels = Array.from({ length: 52 }, (_, colIdx) => {
    const cell = heatmapCells[colIdx * 7];
    if (!cell) return '';
    const d = new Date(cell.date);
    const prevCell = colIdx > 0 ? heatmapCells[(colIdx - 1) * 7] : null;
    if (!prevCell || new Date(prevCell.date).getMonth() !== d.getMonth()) {
      return d.toLocaleString('en-US', { month: 'short' });
    }
    return '';
  });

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
              className="btn-press px-4 py-2 rounded-[14px] bg-white/85 border border-[#1e235a]/14 text-sm font-semibold hover:border-[#4f9dff] transition-colors"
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
              className="btn-press inline-block px-5 py-2.5 rounded-[14px] bg-[#12142b] text-white text-sm font-semibold"
            >
              Sign in
            </Link>
          </div>
        ) : loadingData ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[0, 1, 2].map((i) => (
                <div key={i} className="glass-panel p-6 h-28 animate-pulse" />
              ))}
            </div>
            <div className="glass-panel p-6 h-40 animate-pulse" />
          </div>
        ) : (
          <>
            {/* Continue Solving Card */}
            {nextProblem && (
              <div className="glass-solid p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#4f9dff]">
                    Continue solving
                  </span>
                  <div className="flex flex-wrap items-center gap-3">
                    <h2 className="text-xl font-bold text-[#12142b]">{nextProblem.title}</h2>
                    <DifficultyTag difficulty={nextProblem.difficulty} />
                  </div>
                </div>
                <Link
                  href={`/problems/${nextProblem.id}`}
                  className="btn-press inline-flex items-center justify-center px-5 py-2.5 rounded-[14px] bg-[#12142b] text-[#f4f5fb] text-sm font-semibold hover:opacity-90 shrink-0"
                >
                  Open problem →
                </Link>
              </div>
            )}

            {/* Top 3 Stat Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <TiltGlassCard className="glass-panel p-6">
                <p className="text-sm text-[#565d7d]">Solved</p>
                <p className="text-4xl font-bold mt-2 font-mono">
                  <CountUpNumber value={solvedCount} />
                </p>
              </TiltGlassCard>
              <TiltGlassCard className="glass-panel p-6">
                <p className="text-sm text-[#565d7d]">Acceptance</p>
                <p className="text-4xl font-bold mt-2 font-mono">
                  <CountUpNumber value={parseFloat(acceptanceRate) || 0} decimals={1} suffix="%" />
                </p>
              </TiltGlassCard>
              <TiltGlassCard className="glass-panel p-6">
                <p className="text-sm text-[#565d7d]">Rank</p>
                <p className="text-4xl font-bold mt-2 font-mono">{rank}</p>
              </TiltGlassCard>
            </div>

            {/* Difficulty Breakdown (generous spacing between badge, bar, and text) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { label: 'Easy' as const, data: diffStats.easy, barColor: '#2fbf82' },
                { label: 'Medium' as const, data: diffStats.medium, barColor: '#d89b1d' },
                { label: 'Hard' as const, data: diffStats.hard, barColor: '#f0686b' },
              ].map((item) => (
                <TiltGlassCard key={item.label} className="glass-panel p-6">
                  <div className="flex flex-col gap-4">
                    <div>
                      <DifficultyTag difficulty={item.label} />
                    </div>
                    <div className="h-2.5 rounded-full bg-[#1e235a]/10 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.min(100, item.data.solved * 20)}%`,
                          backgroundColor: item.barColor,
                        }}
                      />
                    </div>
                    <p className="text-sm text-[#565d7d] pt-0.5">
                      {item.data.solved} solved · {item.data.accepted} accepted
                    </p>
                  </div>
                </TiltGlassCard>
              ))}
            </div>

            {/* Activity Heatmap with month labels + hover tooltips */}
            <div className="glass-solid p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold">Activity Heatmap</h2>
                <span className="text-xs font-mono text-[#565d7d]">
                  {hoveredCell
                    ? `${hoveredCell.count} submission${hoveredCell.count === 1 ? '' : 's'} on ${hoveredCell.date}`
                    : `${totalSubmissions} total submissions`}
                </span>
              </div>

              <div className="w-full overflow-x-auto thin-scroll pb-2">
                <div className="min-w-max space-y-1.5">
                  {/* Month Labels */}
                  <div
                    className="grid gap-[3px] text-[10px] font-mono text-[#565d7d]"
                    style={{ gridTemplateColumns: 'repeat(52, minmax(0, 1fr))' }}
                  >
                    {monthLabels.map((lbl, idx) => (
                      <div key={idx} className="w-3.5 overflow-visible whitespace-nowrap">
                        {lbl}
                      </div>
                    ))}
                  </div>

                  {/* 52 x 7 Grid */}
                  <div
                    className="grid gap-[3px] grid-flow-col"
                    style={{
                      gridTemplateColumns: 'repeat(52, minmax(0, 1fr))',
                      gridTemplateRows: 'repeat(7, minmax(0, 1fr))',
                    }}
                  >
                    {heatmapCells.map((cell) => (
                      <div
                        key={cell.date}
                        title={`${cell.count} submission${cell.count === 1 ? '' : 's'} on ${cell.date}`}
                        onMouseEnter={() => setHoveredCell(cell)}
                        onMouseLeave={() => setHoveredCell(null)}
                        className={`w-3.5 h-3.5 rounded-[3px] transition-transform hover:scale-125 ${getColorForIntensity(
                          cell.intensity
                        )}`}
                      />
                    ))}
                  </div>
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
