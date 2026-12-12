"use client";

import React, { useState, useEffect } from 'react';
import { GlobalNav } from '../../components/ui/Navigation';
import { VerdictStamp } from '../../components/ui/VerdictStamp';
import { HandDrawnHighlight } from '../../components/ui/HandDrawnHighlight';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import Link from 'next/link';

const VERDICT_FILTERS = ['All', 'Accepted', 'Wrong Answer', 'TLE', 'Runtime Error', 'Pending'];
const LANG_FILTERS = ['All', 'Python 3', 'Java', 'C++', 'Go'];

export default function MySubmissionsPage() {
  const { user } = useAuth();
  const [activeVerdict, setActiveVerdict] = useState('All');
  const [activeLang, setActiveLang] = useState('All');
  const [submissions, setSubmissions] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;
    async function fetchSubmissions() {
      let query = supabase.from('submissions').select(`
        id,
        created_at,
        language,
        status,
        runtime_ms,
        memory_kb,
        problems ( title )
      `).eq('user_id', user!.id).order('created_at', { ascending: false });

      if (activeVerdict !== 'All') {
        const verdictMap: any = {
          'Accepted': 'ACCEPTED',
          'Wrong Answer': 'WRONG_ANSWER',
          'TLE': 'TIME_LIMIT_EXCEEDED',
          'Runtime Error': 'RUNTIME_ERROR'
        };
        if (activeVerdict === 'Pending') {
          query = query.in('status', ['QUEUED', 'RUNNING']);
        } else if (verdictMap[activeVerdict]) {
          query = query.eq('status', verdictMap[activeVerdict]);
        }
      }

      if (activeLang !== 'All') {
        const langMap: any = {
          'Python 3': 'python',
          'Java': 'java',
          'C++': 'cpp',
          'Go': 'go'
        };
        if (langMap[activeLang]) query = query.eq('language', langMap[activeLang]);
      }

      const { data } = await query;
      if (data) setSubmissions(data);
    }
    fetchSubmissions();
  }, [user, activeVerdict, activeLang]);

  return (
    <div className="min-h-screen flex flex-col bg-graph-paper">
      <GlobalNav />
      
      <main className="flex-grow w-full max-w-6xl mx-auto p-4 md:p-8">
        
        <h1 className="font-stamp text-4xl md:text-5xl font-bold uppercase text-ink-black mb-8 tracking-tight">
          MY SUBMISSIONS
        </h1>

        {/* The Filter Bar */}
        <div className="border border-ink-black bg-paper mb-8 overflow-x-auto">
          <div className="flex flex-col md:flex-row divide-y md:divide-y-0 md:divide-x divide-ink-black min-w-max">
            
            <div className="flex items-center p-3 gap-3 font-sans text-sm font-medium">
              <span className="uppercase tracking-wider">Filter By:</span>
              <span className="uppercase tracking-wider ml-2">Verdict:</span>
              <div className="flex gap-4 ml-1">
                {VERDICT_FILTERS.map(v => (
                  <button key={v} onClick={() => setActiveVerdict(v)} className="hover:text-stamp-red transition-colors">
                    <HandDrawnHighlight active={activeVerdict === v} type="circle">
                      {v}
                    </HandDrawnHighlight>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center p-3 gap-3 font-sans text-sm font-medium">
              <span className="uppercase tracking-wider">Language:</span>
              <div className="flex gap-4 ml-1">
                {LANG_FILTERS.map(l => (
                  <button key={l} onClick={() => setActiveLang(l)} className="hover:text-stamp-red transition-colors">
                    <HandDrawnHighlight active={activeLang === l} type="box">
                      {l}
                    </HandDrawnHighlight>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* The Ruled Table */}
        <div className="border border-ink-black overflow-x-auto bg-paper">
          <table className="w-full text-left font-sans text-sm border-collapse min-w-[800px]">
            <thead>
              <tr className="border-b border-ink-black">
                <th className="p-4 font-normal text-ink-black border-r border-ink-black w-[180px]">Submission Time</th>
                <th className="p-4 font-bold text-ink-black border-r border-ink-black">Problem Title</th>
                <th className="p-4 font-normal text-ink-black border-r border-ink-black w-[120px]">Language</th>
                <th className="p-4 font-normal text-ink-black border-r border-ink-black w-[160px] text-center">Verdict</th>
                <th className="p-4 font-normal text-ink-black border-r border-ink-black w-[120px] text-right">Runtime (ms)</th>
                <th className="p-4 font-normal text-ink-black w-[120px] text-right">Memory (MB)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-black">
              {submissions.map((sub, idx) => {
                const verdict = (sub.status === 'QUEUED' || sub.status === 'RUNNING') ? 'PENDING' : sub.status;
                return (
                  <tr key={idx} className="hover:bg-grid/30 transition-colors">
                    <td className="p-4 border-r border-ink-black font-mono">
                      <Link href={`/submissions/${sub.id}`} className="hover:underline hover:text-stamp-red">
                        {new Date(sub.created_at).toLocaleString()}
                      </Link>
                    </td>
                    <td className="p-4 border-r border-ink-black font-medium">{sub.problems?.title || 'Unknown'}</td>
                    <td className="p-4 border-r border-ink-black font-mono">{sub.language}</td>
                    <td className="p-4 border-r border-ink-black text-center">
                      <VerdictStamp verdict={verdict} size="sm" />
                    </td>
                    <td className="p-4 border-r border-ink-black font-mono text-right text-lg">
                      {sub.runtime_ms != null ? sub.runtime_ms : '--'} {sub.runtime_ms != null && 'ms'}
                    </td>
                    <td className="p-4 font-mono text-right text-lg">
                      {sub.memory_kb != null ? Math.round(sub.memory_kb / 1024) : '--'} {sub.memory_kb != null && 'MB'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="mt-6 font-mono text-sm">
          <span>1 | 2 | 3 | ... NEXT</span>
        </div>

      </main>
    </div>
  );
}
