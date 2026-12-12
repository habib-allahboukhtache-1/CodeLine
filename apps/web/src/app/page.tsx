"use client";

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { GlobalNav, Footer } from '../components/ui/Navigation';
import { MetroNetworkMap, NetworkStation } from '../components/ui/MetroNetworkMap';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

const DIFFICULTY_RANK: Record<string, number> = {
  EASY: 1,
  MEDIUM: 2,
  HARD: 3,
};

function formatDifficulty(diff?: string): 'Easy' | 'Medium' | 'Hard' {
  const upper = (diff || 'EASY').toUpperCase();
  if (upper === 'HARD') return 'Hard';
  if (upper === 'MEDIUM') return 'Medium';
  return 'Easy';
}

function assignLine(tags?: string[], title?: string): 'math' | 'dp' | 'graphs' | 'greedy' {
  const haystack = `${(tags || []).join(' ')} ${title || ''}`.toLowerCase();
  if (/\b(dp|dynamic|memo|knapsack|subsequence|climb)\b/.test(haystack)) return 'dp';
  if (/\b(graph|tree|bfs|dfs|topo|dijkstra|trie|island|course)\b/.test(haystack)) return 'graphs';
  if (/\b(math|number|prime|gcd|bit|palindrome|integer|pow|sqrt)\b/.test(haystack)) return 'math';
  return 'greedy';
}

function formatCountdown(targetIso: string, nowMs: number): string {
  const diff = Math.max(0, Math.floor((new Date(targetIso).getTime() - nowMs) / 1000));
  const hrs = String(Math.floor(diff / 3600)).padStart(2, '0');
  const mins = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
  const secs = String(diff % 60).padStart(2, '0');
  return `${hrs}:${mins}:${secs}`;
}

export default function LandingPage() {
  const { user } = useAuth();
  const [rawProblems, setRawProblems] = useState<any[]>([]);
  const [solvedIds, setSolvedIds] = useState<Set<string>>(new Set());
  const [solveCounts, setSolveCounts] = useState<Map<string, number>>(new Map());
  const [departures, setDepartures] = useState<any[]>([]);
  const [topThree, setTopThree] = useState<{ id: string; username: string; solved: number }[]>([]);
  const [loading, setLoading] = useState(true);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    async function loadData() {
      const [
        { data: probs },
        { data: subs },
        { data: contests },
        { data: profiles },
      ] = await Promise.all([
        supabase.from('problems').select('id, title, difficulty, tags').order('id', { ascending: true }),
        supabase.from('submissions').select('problem_id, user_id, status').eq('status', 'ACCEPTED'),
        supabase.from('contests').select('id, title, start_time, end_time, duration_minutes').order('start_time', { ascending: true }),
        supabase.from('profiles').select('id, username'),
      ]);

      const counts = new Map<string, number>();
      const mySolved = new Set<string>();
      const userSolvedMap = new Map<string, Set<string>>();

      if (subs) {
        for (const s of subs) {
          counts.set(s.problem_id, (counts.get(s.problem_id) || 0) + 1);
          if (user && s.user_id === user.id) {
            mySolved.add(s.problem_id);
          }
          const uSet = userSolvedMap.get(s.user_id) ?? new Set<string>();
          uSet.add(s.problem_id);
          userSolvedMap.set(s.user_id, uSet);
        }
      }

      if (contests) {
        const now = Date.now();
        const activeOrUpcoming = contests.filter(
          (c) => new Date(c.end_time).getTime() >= now
        );
        setDepartures(activeOrUpcoming.slice(0, 4));
      }

      if (profiles) {
        const ranked = profiles
          .map((p) => ({
            id: p.id,
            username: p.username,
            solved: userSolvedMap.get(p.id)?.size ?? 0,
          }))
          .filter((r) => r.solved > 0)
          .sort((a, b) => b.solved - a.solved)
          .slice(0, 3);
        setTopThree(ranked);
      }

      setSolveCounts(counts);
      setSolvedIds(mySolved);
      setRawProblems(probs || []);
      setLoading(false);
    }

    loadData();
  }, [user]);

  const { stations, nextStopProblem, solvedCount, totalCount } = useMemo(() => {
    const sorted = [...rawProblems].sort((a, b) => {
      const ra = DIFFICULTY_RANK[(a.difficulty || 'EASY').toUpperCase()] ?? 9;
      const rb = DIFFICULTY_RANK[(b.difficulty || 'EASY').toUpperCase()] ?? 9;
      if (ra !== rb) return ra - rb;
      return String(a.title).localeCompare(String(b.title));
    });

    const easiestUnsolved = sorted.find((p) => !solvedIds.has(p.id)) || null;

    const mapped: NetworkStation[] = sorted.map((p) => ({
      id: p.id,
      title: p.title,
      difficulty: formatDifficulty(p.difficulty),
      tags: Array.isArray(p.tags) ? p.tags : [],
      solves: solveCounts.get(p.id) || 0,
      solved: solvedIds.has(p.id),
      isNextStop: easiestUnsolved ? p.id === easiestUnsolved.id : false,
      lineId: assignLine(p.tags, p.title),
    }));

    return {
      stations: mapped,
      nextStopProblem: easiestUnsolved,
      solvedCount: solvedIds.size,
      totalCount: rawProblems.length,
    };
  }, [rawProblems, solvedIds, solveCounts]);

  const progressPct = totalCount > 0 ? Math.round((solvedCount / totalCount) * 100) : 0;

  return (
    <div className="codeline-scope min-h-screen flex flex-col bg-[var(--cl-bg)] text-[var(--cl-text)] font-sans transition-colors duration-200">
      <GlobalNav />

      <main className="flex-grow w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex flex-col gap-10">
        {/* HERO: Fits in one laptop screen */}
        <section
          aria-label="CodeLine Network Hero"
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center"
        >
          {/* Left: Narrow Intro + CTA + Progress */}
          <div className="lg:col-span-4 flex flex-col gap-5">
            <div className="space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#378ADD]">
                Problem Transit Map
              </p>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[var(--cl-text)] leading-[1.12]">
                Navigate algorithms line by line.
              </h1>
              <p className="text-sm sm:text-base text-[var(--cl-muted)] leading-relaxed">
                Four connected topic lines ordered from Easy to Hard—hop on at your next stop.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {nextStopProblem ? (
                <Link
                  href={`/problems/${nextStopProblem.id}`}
                  className="inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-[var(--cl-cta-bg)] text-[var(--cl-cta-text)] text-sm font-semibold hover:opacity-90 transition-opacity"
                >
                  Start at next stop →
                </Link>
              ) : (
                <Link
                  href="/problems"
                  className="inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-[var(--cl-cta-bg)] text-[var(--cl-cta-text)] text-sm font-semibold hover:opacity-90 transition-opacity"
                >
                  Browse problem set →
                </Link>
              )}
            </div>

            {/* My Progress */}
            <div className="rounded-xl border border-[var(--cl-border)] bg-[var(--cl-surface)] p-4 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold uppercase tracking-wider text-[var(--cl-muted)]">
                  My Progress
                </span>
                <span className="font-mono font-semibold text-[var(--cl-text)]">
                  {user ? `${solvedCount} / ${totalCount} solved` : `${totalCount} stations`}
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-[var(--cl-border)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#378ADD] transition-all duration-300"
                  style={{ width: `${user ? progressPct : 0}%` }}
                />
              </div>
              {nextStopProblem && (
                <p className="text-xs text-[var(--cl-muted)] truncate">
                  Next: <span className="font-medium text-[var(--cl-text)]">{nextStopProblem.title}</span> ({formatDifficulty(nextStopProblem.difficulty)})
                </p>
              )}
            </div>
          </div>

          {/* Right: Large Connected SVG Metro Network */}
          <div className="lg:col-span-8">
            {loading ? (
              <div className="h-[340px] rounded-2xl border border-[var(--cl-border)] bg-[var(--cl-surface)] flex items-center justify-center text-sm text-[var(--cl-muted)]">
                Loading transit network...
              </div>
            ) : stations.length === 0 ? (
              <div className="h-[340px] rounded-2xl border border-[var(--cl-border)] bg-[var(--cl-surface)] flex flex-col items-center justify-center gap-3 p-6 text-center">
                <p className="text-sm font-medium text-[var(--cl-text)]">No stations on the map yet.</p>
                <Link
                  href="/admin/problems/new"
                  className="px-4 py-2 rounded-full bg-[var(--cl-cta-bg)] text-[var(--cl-cta-text)] text-xs font-semibold"
                >
                  Create First Problem
                </Link>
              </div>
            ) : (
              <MetroNetworkMap stations={stations} />
            )}
          </div>
        </section>

        {/* BELOW THE MAP: Departures Board + Top 3 Leaderboard */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Departures Board */}
          <div className="lg:col-span-7 rounded-2xl border border-[var(--cl-border)] bg-[var(--cl-surface)] overflow-hidden flex flex-col">
            <div className="px-5 py-4 border-b border-[var(--cl-border)] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-2 h-2 rounded-full bg-[#D85A30]" aria-hidden="true" />
                <h2 className="text-base font-bold text-[var(--cl-text)]">Departures</h2>
              </div>
              <Link
                href="/contests"
                className="text-xs font-medium text-[#378ADD] hover:underline"
              >
                All contests →
              </Link>
            </div>

            {departures.length === 0 ? (
              <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="text-sm text-[var(--cl-muted)]">
                  No live or upcoming contests scheduled right now.
                </p>
                <Link
                  href="/contests"
                  className="text-xs font-semibold text-[#378ADD] hover:underline shrink-0"
                >
                  View past contests →
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-[var(--cl-border)]">
                {departures.map((c) => {
                  const isLive =
                    nowMs >= new Date(c.start_time).getTime() &&
                    nowMs <= new Date(c.end_time).getTime();
                  return (
                    <Link
                      key={c.id}
                      href={`/contests/${c.id}`}
                      className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-[var(--cl-surface-hover)] transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <span
                            className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                              isLive
                                ? 'bg-[#2E8B57]/15 text-[#2E8B57]'
                                : 'bg-[#378ADD]/15 text-[#378ADD]'
                            }`}
                          >
                            {isLive ? 'Boarding Now' : 'Upcoming'}
                          </span>
                          <span className="text-xs text-[var(--cl-muted)]">
                            {c.duration_minutes}m
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-[var(--cl-text)] truncate">
                          {c.title}
                        </p>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="font-mono text-sm font-bold text-[var(--cl-text)] tabular-nums">
                          {formatCountdown(isLive ? c.end_time : c.start_time, nowMs)}
                        </div>
                        <div className="text-[11px] text-[var(--cl-muted)]">
                          {isLive ? 'remaining' : 'to start'}
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {/* Top 3 Leaderboard */}
          <div className="lg:col-span-5 rounded-2xl border border-[var(--cl-border)] bg-[var(--cl-surface)] overflow-hidden flex flex-col">
            <div className="px-5 py-4 border-b border-[var(--cl-border)] flex items-center justify-between">
              <h2 className="text-base font-bold text-[var(--cl-text)]">Top Conductors</h2>
              <Link
                href="/leaderboard"
                className="text-xs font-medium text-[#378ADD] hover:underline"
              >
                Full standings →
              </Link>
            </div>

            {topThree.length === 0 ? (
              <div className="p-6 flex flex-col items-start gap-3">
                <p className="text-sm text-[var(--cl-muted)]">
                  No solved stations recorded yet.
                </p>
                <Link
                  href="/problems"
                  className="text-xs font-semibold text-[#378ADD] hover:underline"
                >
                  Solve the first problem →
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-[var(--cl-border)]">
                {topThree.map((entry, idx) => (
                  <Link
                    key={entry.id}
                    href={`/users/${entry.username}`}
                    className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-[var(--cl-surface-hover)] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-6 h-6 rounded-full flex items-center justify-center font-mono text-xs font-bold text-white shrink-0"
                        style={{
                          backgroundColor:
                            idx === 0 ? '#378ADD' : idx === 1 ? '#D85A30' : '#2E8B57',
                        }}
                      >
                        {idx + 1}
                      </span>
                      <span className="text-sm font-semibold text-[var(--cl-text)] truncate">
                        {entry.username}
                      </span>
                    </div>
                    <span className="font-mono text-xs font-semibold text-[var(--cl-muted)] shrink-0">
                      {entry.solved} solved
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
