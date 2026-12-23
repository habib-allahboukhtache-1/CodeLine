"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { GlobalNav, Footer, GlassBackdrop } from '../../components/ui/Navigation';
import { supabase } from '../../lib/supabase';
import type { Contest } from '../../lib/types';

interface ContestWithProblems extends Contest {
  contest_problems: { problem_id: string }[];
}

function formatCountdown(targetIso: string, nowMs: number): string {
  const diff = Math.max(0, Math.floor((new Date(targetIso).getTime() - nowMs) / 1000));
  const hrs = String(Math.floor(diff / 3600)).padStart(2, '0');
  const mins = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
  const secs = String(diff % 60).padStart(2, '0');
  return `${hrs}:${mins}:${secs}`;
}

export default function ContestsPage() {
  const [contests, setContests] = useState<ContestWithProblems[]>([]);
  const [loading, setLoading] = useState(true);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from('contests')
        .select('*, contest_problems(problem_id)')
        .order('start_time', { ascending: false });
      if (data) setContests(data);
      setLoading(false);
    }
    load();

    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const ongoing = contests.filter((c) => {
    const start = new Date(c.start_time).getTime();
    const end = new Date(c.end_time).getTime();
    return nowMs >= start && nowMs <= end;
  });

  const upcoming = contests.filter((c) => new Date(c.start_time).getTime() > nowMs);
  const past = contests.filter((c) => new Date(c.end_time).getTime() < nowMs);

  return (
    <div className="min-h-screen flex flex-col relative bg-[#f4f5fb] text-[#12142b]">
      <GlassBackdrop />
      <GlobalNav />

      <main className="relative z-10 flex-grow w-full max-w-[1140px] mx-auto px-4 py-9 space-y-8 animate-glass-up">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">Contests</h1>
          <p className="text-[#565d7d] mt-1">Live and upcoming timed rounds.</p>
        </div>

        {loading ? (
          <div className="glass-panel p-12 text-center text-sm text-[#565d7d]">
            Loading contests...
          </div>
        ) : contests.length === 0 ? (
          <div className="glass-panel p-12 text-center space-y-3">
            <h3 className="text-lg font-semibold">No contest running</h3>
            <p className="text-sm text-[#565d7d]">
              The next round will appear here with a countdown.
            </p>
            <Link
              href="/problems"
              className="inline-block px-5 py-2.5 rounded-[14px] bg-[#12142b] text-white text-sm font-semibold"
            >
              Practice meanwhile
            </Link>
          </div>
        ) : (
          <>
            {/* Ongoing */}
            {ongoing.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-xl font-bold">Live now</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {ongoing.map((c) => (
                    <div key={c.id} className="glass-solid p-6 space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#2fbf82]/15 text-[#1c8f60] border border-[#2fbf82]/40">
                          LIVE
                        </span>
                        <span className="font-mono text-xs text-[#565d7d]">
                          {c.contest_problems?.length ?? 0} problems · {c.duration_minutes}m
                        </span>
                      </div>
                      <h3 className="text-xl font-bold">{c.title}</h3>
                      <div className="font-mono text-3xl font-bold text-[#4f9dff] tabular-nums">
                        {formatCountdown(c.end_time, nowMs)}
                      </div>
                      <Link
                        href={`/contests/${c.id}`}
                        className="inline-block px-5 py-2.5 rounded-[14px] bg-[#12142b] text-white text-sm font-semibold"
                      >
                        Enter contest →
                      </Link>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Upcoming */}
            <section className="space-y-3">
              <h2 className="text-xl font-bold">Upcoming</h2>
              {upcoming.length === 0 ? (
                <div className="glass-panel p-8 text-center space-y-2">
                  <p className="text-sm text-[#565d7d]">No upcoming contests scheduled yet.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {upcoming.map((c) => (
                    <div key={c.id} className="glass-panel p-6 flex items-center justify-between gap-4">
                      <div>
                        <h3 className="text-lg font-bold">{c.title}</h3>
                        <p className="text-xs text-[#565d7d] mt-1 font-mono">
                          Starts in {formatCountdown(c.start_time, nowMs)} · {c.duration_minutes}m
                        </p>
                      </div>
                      <Link
                        href={`/contests/${c.id}`}
                        className="px-4 py-2 rounded-[14px] bg-white/85 border border-[#1e235a]/14 text-sm font-semibold hover:border-[#4f9dff] transition-colors"
                      >
                        View
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Past */}
            {past.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-xl font-bold">Past contests</h2>
                <div className="glass-solid overflow-hidden">
                  <div className="divide-y divide-[#1e235a]/10">
                    {past.map((c) => (
                      <Link
                        key={c.id}
                        href={`/contests/${c.id}/standings`}
                        className="p-5 flex items-center justify-between gap-4 hover:bg-[#4f9dff]/8 transition-colors"
                      >
                        <div>
                          <p className="font-semibold text-[#12142b]">{c.title}</p>
                          <p className="text-xs text-[#565d7d] mt-0.5">
                            {c.contest_problems?.length ?? 0} problems · {c.duration_minutes}m
                          </p>
                        </div>
                        <span className="text-xs font-semibold text-[#4f9dff]">Standings →</span>
                      </Link>
                    ))}
                  </div>
                </div>
              </section>
            )}
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}
