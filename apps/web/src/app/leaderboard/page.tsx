"use client";

import React, { useEffect, useState } from 'react';
import { GlobalNav, Footer } from '../../components/ui/Navigation';
import { supabase } from '../../lib/supabase';

export default function LeaderboardPage() {
  const [rankings, setRankings] = useState<any[]>([]);

  useEffect(() => {
    async function loadRankings() {
      const { data: profiles } = await supabase.from('profiles').select('id, username');
      const { data: submissions } = await supabase.from('submissions').select('user_id, status, problem_id');

      if (profiles && submissions) {
        const statsMap = new Map<string, { total: number; accepted: number; solvedSet: Set<string> }>();
        profiles.forEach(p => statsMap.set(p.id, { total: 0, accepted: 0, solvedSet: new Set() }));

        submissions.forEach(sub => {
          const uStats = statsMap.get(sub.user_id);
          if (uStats) {
            uStats.total++;
            if (sub.status === 'ACCEPTED') {
              uStats.accepted++;
              uStats.solvedSet.add(sub.problem_id);
            }
          }
        });

        let newRankings = profiles.map(p => {
          const st = statsMap.get(p.id)!;
          const solved = st.solvedSet.size;
          const accpt = st.total > 0 ? ((st.accepted / st.total) * 100).toFixed(1) + '%' : '0.0%';
          return {
            id: p.id,
            username: p.username,
            solved,
            accpt
          };
        });

        newRankings.sort((a, b) => b.solved - a.solved);
        
        setRankings(newRankings.map((r, i) => ({ ...r, rank: i + 1 })));
      }
    }
    loadRankings();
  }, []);

  const getRankColor = (rank: number) => {
    switch (rank) {
      case 1: return 'bg-[#1d4ed8]'; // Blue
      case 2: return 'bg-[#15803d]'; // Green
      case 3: return 'bg-[#831843]'; // Maroon
      default: return 'bg-transparent';
    }
  };

  return (
    <div className="min-h-screen flex flex-col relative bg-[#e2e8e4] bg-graph-paper overflow-hidden">
      
      {/* Ink Splatter Effects (Pure CSS) */}
      <div className="absolute top-12 right-12 w-16 h-16 bg-ink-black rounded-full mix-blend-multiply opacity-80 blur-[2px]"></div>
      <div className="absolute top-8 right-24 w-8 h-8 bg-ink-black rounded-full mix-blend-multiply opacity-60 blur-[1px]"></div>
      <div className="absolute top-24 right-8 w-12 h-12 bg-ink-black rounded-full mix-blend-multiply opacity-90 blur-[3px]"></div>
      <div className="absolute top-16 right-32 w-4 h-4 bg-ink-black rounded-full mix-blend-multiply opacity-70"></div>
      
      <div className="absolute bottom-24 right-48 w-12 h-12 bg-ink-black rounded-full mix-blend-multiply opacity-40 blur-[2px]"></div>
      <div className="absolute bottom-16 right-56 w-6 h-6 bg-ink-black rounded-full mix-blend-multiply opacity-50 blur-[1px]"></div>

      <GlobalNav />
      
      <main className="flex-grow w-full max-w-4xl mx-auto px-6 py-12 relative z-10 flex flex-col">
        
        {/* Main Paper Container */}
        <div className="w-full bg-[#f4f5f0]/80 backdrop-blur-sm shadow-xl p-8 md:p-12 rotate-[-1deg]">
          
          <h1 className="font-stamp text-4xl md:text-5xl font-bold tracking-tight text-[#1a232c] mb-6">
            GLOBAL RANKINGS
          </h1>

          {/* Tabs */}
          <div className="flex gap-6 border-b-2 border-ink-black/20 mb-8 font-sans font-medium uppercase tracking-wider text-sm">
            <button className="text-stamp-red pb-2 border-b-2 border-stamp-red -mb-[2px]">Global</button>
            <button className="text-ink-black/70 hover:text-ink-black pb-2 transition-colors">Monthly</button>
            <button className="text-ink-black/70 hover:text-ink-black pb-2 transition-colors">Problem-Specific</button>
          </div>

          {/* Rankings Table */}
          <div className="w-full overflow-x-auto">
            <table className="w-full text-left font-sans text-lg">
              <thead>
                <tr className="border-b-2 border-ink-black uppercase text-sm tracking-widest text-ink-black/80">
                  <th className="py-3 px-4 font-normal text-center w-24">Rank</th>
                  <th className="py-3 px-4 font-normal">Username</th>
                  <th className="py-3 px-4 font-normal text-center">Solved</th>
                  <th className="py-3 px-4 font-normal text-center">Acceptance Rate</th>
                </tr>
              </thead>
              <tbody>
                {rankings.map((user) => (
                  <tr key={user.rank} className="border-b border-ink-black/30 hover:bg-black/5 transition-colors">
                    <td className="py-4 px-4 text-center relative flex items-center justify-center gap-3 font-mono text-xl">
                      {user.rank <= 3 && (
                        <div className={`w-4 h-4 rounded-full ${getRankColor(user.rank)}`}></div>
                      )}
                      {user.rank > 3 && <div className="w-4 h-4"></div> /* Spacer */}
                      {user.rank}
                    </td>
                    <td className="py-4 px-4 font-mono">{user.username}</td>
                    <td className="py-4 px-4 text-center font-mono">{user.solved}</td>
                    <td className="py-4 px-4 text-center font-mono">{user.accpt}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

        </div>
      </main>

      <Footer />
    </div>
  );
}
