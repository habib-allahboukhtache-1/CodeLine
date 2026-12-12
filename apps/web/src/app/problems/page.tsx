"use client";

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { GlobalNav, Footer } from '../../components/ui/Navigation';
import { DifficultyTag } from '../../components/ui/DifficultyTag';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';

const PAGE_SIZE = 10;
const DIFFICULTY_OPTIONS = ['ALL', 'EASY', 'MEDIUM', 'HARD'] as const;
const STATUS_OPTIONS = ['ALL', 'SOLVED', 'UNSOLVED'] as const;

export default function ProblemSetPage() {
  const { user } = useAuth();
  const [problems, setProblems] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState<typeof DIFFICULTY_OPTIONS[number]>('ALL');
  const [statusFilter, setStatusFilter] = useState<typeof STATUS_OPTIONS[number]>('ALL');
  const [tagFilter, setTagFilter] = useState<string>('ALL');
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    async function loadProblems() {
      const { data: probData } = await supabase.from('problems').select('*').order('id', { ascending: true });
      const { data: allSubs } = await supabase.from('submissions').select('problem_id, status, user_id');

      const statsByProblem = new Map<string, { total: number; accepted: number }>();
      const solvedIds = new Set<string>();

      if (allSubs) {
        for (const s of allSubs) {
          const entry = statsByProblem.get(s.problem_id) ?? { total: 0, accepted: 0 };
          entry.total += 1;
          if (s.status === 'ACCEPTED') {
            entry.accepted += 1;
            if (user && s.user_id === user.id) {
              solvedIds.add(s.problem_id);
            }
          }
          statsByProblem.set(s.problem_id, entry);
        }
      }

      if (probData) {
        setProblems(probData.map(p => {
          const stats = statsByProblem.get(p.id);
          const accpt = stats && stats.total > 0
            ? `${Math.round((stats.accepted / stats.total) * 100)}%`
            : 'N/A';
          return {
            ...p,
            solved: solvedIds.has(p.id),
            accpt,
          };
        }));
      }
    }
    loadProblems();
  }, [user]);

  const availableTags = useMemo(() => {
    const tags = new Set<string>();
    for (const p of problems) {
      if (Array.isArray(p.tags)) {
        for (const t of p.tags) tags.add(t);
      }
    }
    return ['ALL', ...Array.from(tags).sort()];
  }, [problems]);

  const filteredProblems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return problems.filter((p) => {
      if (difficultyFilter !== 'ALL' && p.difficulty?.toUpperCase() !== difficultyFilter) {
        return false;
      }
      if (statusFilter === 'SOLVED' && !p.solved) return false;
      if (statusFilter === 'UNSOLVED' && p.solved) return false;
      if (tagFilter !== 'ALL' && !(Array.isArray(p.tags) && p.tags.includes(tagFilter))) {
        return false;
      }
      if (q) {
        const titleMatch = p.title?.toLowerCase().includes(q);
        const tagMatch = Array.isArray(p.tags) && p.tags.some((t: string) => t.toLowerCase().includes(q));
        if (!titleMatch && !tagMatch) return false;
      }
      return true;
    });
  }, [problems, searchQuery, difficultyFilter, statusFilter, tagFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredProblems.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedProblems = filteredProblems.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const cycleDifficulty = () => {
    const next = DIFFICULTY_OPTIONS[(DIFFICULTY_OPTIONS.indexOf(difficultyFilter) + 1) % DIFFICULTY_OPTIONS.length];
    setDifficultyFilter(next);
    setCurrentPage(1);
  };

  const cycleStatus = () => {
    const next = STATUS_OPTIONS[(STATUS_OPTIONS.indexOf(statusFilter) + 1) % STATUS_OPTIONS.length];
    setStatusFilter(next);
    setCurrentPage(1);
  };

  const cycleTag = () => {
    const next = availableTags[(availableTags.indexOf(tagFilter) + 1) % availableTags.length] || 'ALL';
    setTagFilter(next);
    setCurrentPage(1);
  };

  const resetFilters = () => {
    setSearchQuery('');
    setDifficultyFilter('ALL');
    setStatusFilter('ALL');
    setTagFilter('ALL');
    setCurrentPage(1);
  };

  return (
    <div className="min-h-screen flex flex-col relative bg-[#f4f5f0]">
      <GlobalNav />
      
      <main className="flex-grow w-full max-w-5xl mx-auto px-6 py-12 relative z-10 flex flex-col">
        
        {/* Blueprint outer frame */}
        <div className="w-full border border-ink-black shadow-[4px_4px_0px_0px_rgba(26,26,26,0.1)] relative bg-transparent overflow-hidden">
          
          {/* Blueprint decorative lines */}
          <div className="absolute top-12 left-0 right-0 h-[1px] bg-ink-black/20" />
          <div className="absolute top-0 bottom-0 left-12 w-[1px] bg-ink-black/20" />
          <div className="absolute -top-12 -right-12 w-64 h-64 border-[1px] border-ink-black/20 rounded-full pointer-events-none" />
          <div className="absolute -bottom-12 -left-12 w-48 h-48 border-[1px] border-ink-black/20 rounded-full pointer-events-none" />

          {/* Header */}
          <div className="p-4 border-b border-ink-black relative z-10 bg-[#f4f5f0]">
            <h1 className="font-mono text-lg font-bold tracking-widest text-ink-black uppercase">
              CODEARENA: PROBLEM SET
            </h1>
          </div>
          
          <div className="p-6 relative z-10 bg-[#f4f5f0]">
            {/* Search and Filters */}
            <div className="flex flex-col md:flex-row justify-between items-end mb-8 gap-8">
              
              <div className="w-full md:w-1/2 relative">
                <svg className="w-5 h-5 absolute left-0 bottom-2 text-ink-black" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                <input 
                  type="text" 
                  value={searchQuery}
                  onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                  placeholder="SEARCH PROBLEMS..." 
                  className="w-full pl-8 pb-2 bg-transparent border-b border-ink-black outline-none font-mono text-sm placeholder:text-ink-black/50"
                />
              </div>

              <div className="flex flex-wrap gap-6 font-mono text-sm tracking-wider">
                <button
                  type="button"
                  onClick={cycleDifficulty}
                  className={`hover:underline underline-offset-4 decoration-2 ${difficultyFilter !== 'ALL' ? 'underline font-bold' : ''}`}
                >
                  DIFFICULTY{difficultyFilter !== 'ALL' ? `: ${difficultyFilter}` : ''}
                </button>
                <button
                  type="button"
                  onClick={cycleTag}
                  className={`hover:underline underline-offset-4 decoration-2 ${tagFilter !== 'ALL' ? 'underline font-bold' : ''}`}
                >
                  TAGS{tagFilter !== 'ALL' ? `: ${tagFilter}` : ''}
                </button>
                <button
                  type="button"
                  onClick={cycleStatus}
                  className={`hover:underline underline-offset-4 decoration-2 ${statusFilter !== 'ALL' ? 'underline font-bold' : ''}`}
                >
                  STATUS{statusFilter !== 'ALL' ? `: ${statusFilter}` : ''}
                </button>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="underline underline-offset-4 decoration-2"
                >
                  LIST
                </button>
              </div>
            </div>

            {/* Table */}
            <div className="border border-ink-black mb-8 overflow-x-auto">
              <table className="w-full text-left font-mono text-sm whitespace-nowrap">
                <thead>
                  <tr className="border-b border-ink-black text-ink-black">
                    <th className="py-3 px-4 border-r border-ink-black font-normal tracking-wider w-32">DIFF</th>
                    <th className="py-3 px-4 border-r border-ink-black font-normal tracking-wider">TITLE</th>
                    <th className="py-3 px-4 border-r border-ink-black font-normal tracking-wider">TAGS</th>
                    <th className="py-3 px-4 border-r border-ink-black font-normal tracking-wider text-right w-24">ACCPT %</th>
                    <th className="py-3 px-4 font-normal tracking-wider text-center w-24">SOLVED</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedProblems.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-6 px-4 text-center text-ink-black/60">
                        No problems match your filters.
                      </td>
                    </tr>
                  ) : paginatedProblems.map((prob, idx) => (
                    <tr key={prob.id} className={idx !== paginatedProblems.length - 1 ? "border-b border-ink-black" : ""}>
                      <td className="py-3 px-4 border-r border-ink-black">
                        <DifficultyTag difficulty={prob.difficulty.charAt(0).toUpperCase() + prob.difficulty.slice(1).toLowerCase()} />
                      </td>
                      <td className="py-3 px-4 border-r border-ink-black">
                        <Link href={`/problems/${prob.id}`} className="hover:underline decoration-1 underline-offset-2">
                          {prob.title}
                        </Link>
                      </td>
                      <td className="py-3 px-4 border-r border-ink-black text-ink-black/80 font-sans text-xs">
                        {prob.tags?.join(' ') || ''}
                      </td>
                      <td className="py-3 px-4 border-r border-ink-black text-right">
                        {prob.accpt}
                      </td>
                      <td className="py-3 px-4 text-center text-xl font-bold">
                        {prob.solved ? '✓' : ''}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="text-center font-mono text-sm tracking-widest flex items-center justify-center gap-3">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="disabled:opacity-30 hover:underline"
              >
                PREV
              </button>
              <span>|</span>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                <button
                  key={pageNum}
                  type="button"
                  onClick={() => setCurrentPage(pageNum)}
                  className={pageNum === safePage ? 'font-bold underline underline-offset-4' : 'opacity-60 hover:opacity-100'}
                >
                  {pageNum}
                </button>
              ))}
              <span>|</span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="disabled:opacity-30 hover:underline"
              >
                NEXT
              </button>
            </div>
          </div>
        </div>

      </main>

      <Footer />
    </div>
  );
}
