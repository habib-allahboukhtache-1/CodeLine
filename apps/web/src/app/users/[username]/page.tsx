"use client";

import React, { useEffect, useState, use } from 'react';
import { GlobalNav } from '../../../components/ui/Navigation';
import { StatScoreboard } from '../../../components/ui/StatScoreboard';
import { ActivityHeatmap } from '../../../components/ui/ActivityHeatmap';
import { VerdictStamp, type VerdictType } from '../../../components/ui/VerdictStamp';
import { supabase } from '../../../lib/supabase';
import type { Profile } from '../../../lib/types';

interface RecentSubmission {
  id: string;
  status: string;
  language: string;
  created_at: string;
  runtime_ms: number | null;
  memory_kb: number | null;
  problem_id: string;
  problems?: { title: string; difficulty: string } | null;
}

export default function PublicProfilePage({ params }: { params: Promise<{ username: string }> }) {
  const { username: usernameParam } = use(params);
  
  const [profile, setProfile] = useState<Profile | null>(null);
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
  const [recentSubmissions, setRecentSubmissions] = useState<RecentSubmission[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      // Find user by username
      const { data: userProfile } = await supabase
        .from('profiles')
        .select('*')
        .ilike('username', usernameParam)
        .single();
        
      if (!userProfile) {
        setLoading(false);
        return;
      }
      setProfile(userProfile);

      const { data: submissions } = await supabase
        .from('submissions')
        .select('id, status, language, created_at, runtime_ms, memory_kb, problem_id, problems(title, difficulty)')
        .eq('user_id', userProfile.id)
        .order('created_at', { ascending: false });

      if (submissions) {
        // The untyped client types the many-to-one embed as an array.
        const joinedProblem = (s: { problems?: { title: string; difficulty: string }[] | { title: string; difficulty: string } | null }) =>
          (Array.isArray(s.problems) ? s.problems[0] ?? null : s.problems);

        // Calculate Top Stats
        const acceptedSubmissions = submissions.filter(s => s.status === 'ACCEPTED');
        const uniqueSolved = new Set(acceptedSubmissions.map(s => s.problem_id)).size;
        const rate = submissions.length > 0 ? ((acceptedSubmissions.length / submissions.length) * 100).toFixed(1) + '%' : '0%';
        
        setStats({
          solved: uniqueSolved,
          acceptanceRate: rate,
          rank: '1' // Hardcoded for now
        });

        // Calculate Difficulty Stats
        const getDiffStats = (diff: string) => {
          const allDiff = submissions.filter(s => joinedProblem(s)?.difficulty === diff);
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

        // Recent submissions (top 10)
        setRecentSubmissions(submissions.slice(0, 10).map(s => ({ ...s, problems: joinedProblem(s) })));

        // Heatmap over the last 52 weeks, from real submission dates.
        const days = Array.from({ length: 52 * 7 }, () => 0);
        const now = Date.now();
        submissions.forEach(sub => {
          const daysAgo = Math.floor((now - new Date(sub.created_at).getTime()) / 86_400_000);
          const idx = days.length - 1 - daysAgo;
          if (idx >= 0 && idx < days.length && days[idx] < 4) days[idx]++;
        });
        setHeatmapData(days);
      }
      setLoading(false);
    }
    
    loadData();
  }, [usernameParam]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-graph-paper">
        <div className="font-mono text-xl uppercase tracking-widest text-ink-black">Loading Profile...</div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-graph-paper">
        <div className="font-mono text-xl uppercase tracking-widest text-ink-black">User Not Found.</div>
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
        
        {/* Header */}
        <div className="mb-8 px-4 md:px-8">
          <h1 className="font-stamp text-3xl md:text-5xl font-bold uppercase text-ink-black tracking-tight mb-2">
            {profile.username}
          </h1>
          <h2 className="font-sans text-xl md:text-2xl uppercase tracking-widest text-ink-black/80">
            {profile.role === 'ADMIN' ? 'CODEARENA ADMIN' : 'CODEARENA GRANDMASTER'}
          </h2>
        </div>

        {/* Top Stats */}
        <StatScoreboard stats={statProps} />

        {/* Heatmap */}
        <ActivityHeatmap title="ACTIVITY HEATMAP (READ-ONLY)" data={heatmapData.length > 0 ? heatmapData : undefined} />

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
        <div className="py-6 px-4 md:px-8 font-mono text-sm uppercase leading-relaxed text-ink-black flex flex-col gap-2 border-b border-ink-black bg-paper">
          <div>🏆 FIRST-PLACE WINNER, CODE_WARRIORS CHALLENGE (OCT 2025)</div>
          <div>🌟 1,000 CONSECUTIVE SUBMISSIONS</div>
          <div>🏅 PROBLEM-SETTER OF THE MONTH (DEC 2025)</div>
        </div>

        {/* User Submissions (Read-Only) */}
        <div className="bg-paper pb-12">
          <div className="px-4 md:px-8 py-6 font-mono text-sm uppercase tracking-wider text-ink-black">
            USER SUBMISSIONS (READ-ONLY)
          </div>
          
          <div className="overflow-x-auto border-t border-ink-black">
            <table className="w-full text-left font-sans text-sm border-collapse min-w-[800px]">
              <thead>
                <tr className="border-b border-ink-black">
                  <th className="p-4 uppercase tracking-wider font-medium text-ink-black border-r border-ink-black w-[160px] text-center">Verdict</th>
                  <th className="p-4 uppercase tracking-wider font-medium text-ink-black border-r border-ink-black">Problem Title</th>
                  <th className="p-4 uppercase tracking-wider font-medium text-ink-black border-r border-ink-black w-[140px]">Language</th>
                  <th className="p-4 uppercase tracking-wider font-medium text-ink-black border-r border-ink-black w-[100px]">Time</th>
                  <th className="p-4 uppercase tracking-wider font-medium text-ink-black border-r border-ink-black w-[120px] text-right">Runtime</th>
                  <th className="p-4 uppercase tracking-wider font-medium text-ink-black w-[120px] text-right">Memory</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-black">
                {recentSubmissions.map((sub, idx) => {
                  // submissions.status is the DB enum; the stamp understands the same names.
                  const verdict: VerdictType = (sub.status === 'QUEUED' || sub.status === 'RUNNING') ? 'PENDING' : (sub.status as VerdictType);
                  return (
                    <tr key={idx} className="hover:bg-grid/30 transition-colors">
                      <td className="p-4 border-r border-ink-black text-center">
                        <VerdictStamp verdict={verdict} size="sm" />
                      </td>
                      <td className="p-4 border-r border-ink-black font-medium text-base">{sub.problems?.title || 'Unknown'}</td>
                      <td className="p-4 border-r border-ink-black font-mono">{sub.language}</td>
                      <td className="p-4 border-r border-ink-black font-mono text-sm">{new Date(sub.created_at).toLocaleDateString()}</td>
                      <td className="p-4 border-r border-ink-black font-mono text-right">{sub.runtime_ms != null ? sub.runtime_ms : '--'} ms</td>
                      <td className="p-4 font-mono text-right">{sub.memory_kb != null ? Math.round(sub.memory_kb/1024) : '--'} MB</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>

      </main>
    </div>
  );
}
