"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { GlobalNav, Footer } from '../../components/ui/Navigation';
import { VerdictStamp } from '../../components/ui/VerdictStamp';
import { supabase } from '../../lib/supabase';

function formatCountdown(targetIso: string, nowMs: number): string {
  const diff = Math.max(0, Math.floor((new Date(targetIso).getTime() - nowMs) / 1000));
  const hrs = String(Math.floor(diff / 3600)).padStart(2, '0');
  const mins = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
  const secs = String(diff % 60).padStart(2, '0');
  return `${hrs}:${mins}:${secs}`;
}

export default function ContestsPage() {
  const [contests, setContests] = useState<any[]>([]);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from('contests')
        .select('*, contest_problems(problem_id)')
        .order('start_time', { ascending: false });
      if (data) setContests(data);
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
    <div className="min-h-screen flex flex-col relative bg-[#e2e8e4] bg-graph-paper overflow-hidden">
      
      {/* Ink Splatter Effects (Pure CSS) */}
      <div className="absolute top-32 right-12 w-8 h-8 bg-ink-black rounded-full mix-blend-multiply opacity-60 blur-[1px]"></div>
      <div className="absolute top-48 right-8 w-4 h-4 bg-ink-black rounded-full mix-blend-multiply opacity-80 blur-[2px]"></div>
      <div className="absolute bottom-16 left-32 w-12 h-12 bg-ink-black rounded-full mix-blend-multiply opacity-40 blur-[3px]"></div>
      <div className="absolute bottom-8 left-48 w-6 h-6 bg-ink-black rounded-full mix-blend-multiply opacity-70 blur-[1px]"></div>
      
      <div className="absolute top-1/2 left-12 w-3 h-3 bg-ink-black rounded-full mix-blend-multiply opacity-50"></div>
      <div className="absolute top-[55%] left-16 w-2 h-2 bg-ink-black rounded-full mix-blend-multiply opacity-70"></div>

      {/* Decorative Pen SVG */}
      <div className="absolute bottom-12 right-12 opacity-80 pointer-events-none rotate-[-15deg]">
        <svg width="120" height="120" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" className="text-ink-black">
          <path d="M12 19l7-7 3 3-7 7-3-3z" />
          <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" />
          <path d="M2 2l7.586 7.586" />
          <circle cx="11" cy="11" r="2" />
        </svg>
      </div>

      <GlobalNav />
      
      <main className="flex-grow max-w-5xl mx-auto w-full px-6 md:px-12 py-12 relative z-10 flex flex-col">
        
        {/* ONGOING CONTESTS */}
        <section className="mb-12 relative">
          <h2 className="font-stamp text-2xl font-bold mb-4 tracking-tight">Ongoing Contests</h2>
          
          {ongoing.length === 0 ? (
            <div className="border-t border-b border-ink-black py-5 font-mono text-ink-black/60">
              No ongoing contests right now.
            </div>
          ) : (
            <>
              <div className="border-t border-b border-ink-black py-4 mb-4">
                <div className="font-mono text-4xl text-ink-black tracking-tight">
                  Time Remaining: {formatCountdown(ongoing[0].end_time, nowMs)}
                </div>
              </div>
              
              <div className="w-full font-mono text-lg">
                {ongoing.map((c) => (
                  <Link key={c.id} href={`/contests/${c.id}`} className="flex items-center justify-between py-5 border-b border-ink-black hover:bg-black/5 transition-colors cursor-pointer px-2 group">
                    <span className="w-1/2 group-hover:underline">{c.title}</span>
                    <span className="w-1/4 text-center">Problems: {c.contest_problems?.length ?? 0}</span>
                    <span className="w-1/4 text-right">Duration: {Math.floor(c.duration_minutes / 60)}h {c.duration_minutes % 60}m</span>
                  </Link>
                ))}
              </div>
            </>
          )}
        </section>

        {/* UPCOMING CONTESTS */}
        <section className="mb-12 relative">
          <h2 className="font-stamp text-2xl font-bold mb-4 tracking-tight">Upcoming Contests</h2>
          
          <div className="w-full font-mono text-lg border-t border-ink-black">
            {upcoming.length === 0 ? (
              <div className="py-5 text-center text-ink-black/50">No upcoming contests scheduled</div>
            ) : upcoming.map(c => (
              <div key={c.id} className="flex items-center justify-between py-5 border-b border-ink-black px-2">
                <span className="w-1/2">{c.title}</span>
                <span className="w-1/4 text-center">Duration: {Math.floor(c.duration_minutes / 60)}h {c.duration_minutes % 60}m</span>
                <div className="w-1/4 flex justify-end items-center">
                  <Link href={`/contests/${c.id}`}>
                    <button className="bg-stamp-red text-paper font-sans px-6 py-1 text-sm border border-ink-black hover:bg-stamp-red/90 shadow-[2px_2px_0px_0px_rgba(20,24,28,1)] uppercase font-semibold">View</button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
          <div className="absolute top-4 right-2 text-ink-black font-mono text-sm flex items-center gap-2">
            <span className="text-[10px]">●</span> Powered by Supabase
          </div>
        </section>
        
        {/* PAST CONTESTS */}
        <section className="mb-12 relative">
          <h2 className="font-stamp text-2xl font-bold mb-4 tracking-tight">Past Contests</h2>
          
          <div className="w-full font-mono text-lg border-t border-ink-black">
            {past.length === 0 ? (
              <div className="py-5 text-center text-ink-black/50">No past contests yet</div>
            ) : past.map((c) => (
              <Link key={c.id} href={`/contests/${c.id}/standings`} className="flex flex-col py-5 border-b border-ink-black px-2 relative hover:bg-black/5 transition-colors">
                <div className="flex items-center justify-between">
                  <span className="w-1/2">{c.title}</span>
                  <span className="w-1/4 text-center">Problems: {c.contest_problems?.length ?? 0}</span>
                  <span className="w-1/4 text-right">Duration: {Math.floor(c.duration_minutes / 60)}h {c.duration_minutes % 60}m</span>
                </div>
                <div className="mt-2">
                  <VerdictStamp verdict="COMPLETED" size="sm" className="bg-transparent opacity-80" />
                </div>
              </Link>
            ))}
          </div>
        </section>

      </main>
      
      <Footer />
    </div>
  );
}
