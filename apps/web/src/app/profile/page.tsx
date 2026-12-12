"use client";

import React, { useEffect, useState } from 'react';
import { GlobalNav } from '../../components/ui/Navigation';
import { StatScoreboard } from '../../components/ui/StatScoreboard';
import { ActivityHeatmap } from '../../components/ui/ActivityHeatmap';
import Link from 'next/link';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';

export default function ProfilePage() {
  const { user } = useAuth();
  
  const [stats, setStats] = useState({
    solved: 0,
    acceptanceRate: '0%',
    rank: 'Unranked'
  });
  const [diffStats, setDiffStats] = useState({
    easy: { solved: 0, accepted: 0 },
    medium: { solved: 0, accepted: 0 },
    hard: { solved: 0, accepted: 0 }
  });
  const [heatmapData, setHeatmapData] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    async function loadData() {
      const { data: submissions } = await supabase
        .from('submissions')
        .select('id, status, created_at, problem_id, problems(difficulty)')
        .eq('user_id', user!.id);

      if (submissions) {
        // Calculate Top Stats
        const acceptedSubmissions = submissions.filter(s => s.status === 'ACCEPTED');
        const uniqueSolved = new Set(acceptedSubmissions.map(s => s.problem_id)).size;
        const rate = submissions.length > 0 ? ((acceptedSubmissions.length / submissions.length) * 100).toFixed(1) + '%' : '0%';
        
        setStats({
          solved: uniqueSolved,
          acceptanceRate: rate,
          rank: '1' // Hardcoded for now until leaderboard is built
        });

        // Calculate Difficulty Stats
        const getDiffStats = (diff: string) => {
          const allDiff = submissions.filter(s => (s.problems as any)?.difficulty === diff);
          const accDiff = allDiff.filter(s => s.status === 'ACCEPTED');
          return {
            solved: new Set(accDiff.map(s => s.problem_id)).size,
            accepted: accDiff.length
          };
        };

        setDiffStats({
          easy: getDiffStats('EASY'),
          medium: getDiffStats('MEDIUM'),
          hard: getDiffStats('HARD')
        });

        // Calculate Heatmap Data (simplified logic: just distribute randomly based on submissions count for prototype, 
        // since exact calendar mapping in JS requires a bit of date math)
        // A true implementation would bucket `created_at` dates into the 364 day array.
        const days = Array.from({ length: 52 * 7 }, () => 0);
        submissions.forEach(sub => {
          // Just randomizing for visual prototype since we don't have 12 months of mock data in the DB
          const randomDay = Math.floor(Math.random() * days.length);
          if (days[randomDay] < 4) days[randomDay]++;
        });
        setHeatmapData(days);
      }
      setLoading(false);
    }
    
    loadData();
  }, [user]);

  if (!user || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-graph-paper">
        <div className="font-mono text-xl uppercase tracking-widest text-ink-black">Loading Profile...</div>
      </div>
    );
  }

  const statProps = [
    { label: 'Solved Count', value: stats.solved.toString() },
    { label: 'Acceptance Rate', value: stats.acceptanceRate },
    { label: 'Current Rank', value: stats.rank }
  ];

  return (
    <div className="min-h-screen flex flex-col bg-graph-paper">
      <GlobalNav />
      
      <main className="flex-grow w-full max-w-6xl mx-auto p-4 md:p-8 flex flex-col">
        
        {/* Top Stats */}
        <StatScoreboard stats={statProps} />

        {/* Heatmap */}
        <ActivityHeatmap data={heatmapData.length > 0 ? heatmapData : undefined} />

        {/* Difficulty Table */}
        <div className="w-full border-b border-ink-black bg-paper">
          <table className="w-full text-left font-sans text-sm border-collapse">
            <thead>
              <tr className="border-b border-ink-black">
                <th className="py-4 px-4 md:px-8 uppercase tracking-wider font-medium text-ink-black">
                  Difficulty <span className="inline-block w-1.5 h-1.5 rounded-full bg-ink-black ml-1 -translate-y-0.5"></span>
                </th>
                <th className="py-4 px-4 md:px-8 uppercase tracking-wider font-medium text-ink-black border-l border-ink-black w-[30%]">Solved</th>
                <th className="py-4 px-4 md:px-8 uppercase tracking-wider font-medium text-ink-black border-l border-ink-black w-[30%]">Accepted</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-black font-mono text-base text-ink-black">
              <tr className="hover:bg-grid/30 transition-colors">
                <td className="py-4 px-4 md:px-8 flex items-center gap-2 font-sans font-medium text-lg">
                  Easy <span className="w-1.5 h-1.5 rounded-full bg-stamp-green ml-1"></span>
                </td>
                <td className="py-4 px-4 md:px-8 border-l border-ink-black text-lg">{diffStats.easy.solved}</td>
                <td className="py-4 px-4 md:px-8 border-l border-ink-black text-lg">{diffStats.easy.accepted}</td>
              </tr>
              <tr className="hover:bg-grid/30 transition-colors">
                <td className="py-4 px-4 md:px-8 flex items-center gap-2 font-sans font-medium text-lg">
                  Medium <span className="w-1.5 h-1.5 rounded-full bg-stamp-amber ml-1"></span>
                </td>
                <td className="py-4 px-4 md:px-8 border-l border-ink-black text-lg">{diffStats.medium.solved}</td>
                <td className="py-4 px-4 md:px-8 border-l border-ink-black text-lg">{diffStats.medium.accepted}</td>
              </tr>
              <tr className="hover:bg-grid/30 transition-colors">
                <td className="py-4 px-4 md:px-8 flex items-center gap-2 font-sans font-medium text-lg">
                  Hard <span className="w-1.5 h-1.5 rounded-full bg-stamp-red ml-1"></span>
                </td>
                <td className="py-4 px-4 md:px-8 border-l border-ink-black text-lg">{diffStats.hard.solved}</td>
                <td className="py-4 px-4 md:px-8 border-l border-ink-black text-lg">{diffStats.hard.accepted}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Achievements */}
        <div className="py-6 px-4 md:px-8 font-mono text-sm uppercase leading-relaxed text-ink-black flex flex-col gap-2">
          <div>🏆 FIRST-PLACE WINNER, CODE_WARRIORS CHALLENGE (OCT 2025)</div>
          <div>🌟 1,000 CONSECUTIVE SUBMISSIONS</div>
          <div>🏅 PROBLEM-SETTER OF THE MONTH (DEC 2025)</div>
        </div>

        {/* Actions */}
        <div className="mt-8 px-4 md:px-8 mb-12">
          <Link href="/settings" className="inline-block bg-stamp-red hover:bg-[#8f2f25] transition-colors text-white font-sans font-medium uppercase tracking-widest px-6 py-2 shadow-md active:translate-y-[1px]">
            Go To Settings
          </Link>
        </div>

      </main>
    </div>
  );
}
