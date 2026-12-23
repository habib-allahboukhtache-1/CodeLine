"use client";

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { GlobalNav, Footer, GlassBackdrop } from '../../components/ui/Navigation';
import { DifficultyTag } from '../../components/ui/DifficultyTag';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import type { Problem } from '../../lib/types';

interface ProblemListItem extends Problem {
  diffLabel: 'Easy' | 'Medium' | 'Hard';
  solved: boolean;
  accpt: string;
}

const PAGE_SIZE = 10;
const DIFFICULTY_OPTIONS = ['All', 'Easy', 'Medium', 'Hard'] as const;
const STATUS_OPTIONS = ['All', 'Solved', 'Unsolved'] as const;

export default function ProblemSetPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [problems, setProblems] = useState<ProblemListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState<typeof DIFFICULTY_OPTIONS[number]>('All');
  const [statusFilter, setStatusFilter] = useState<typeof STATUS_OPTIONS[number]>('All');
  const [tagFilter, setTagFilter] = useState<string>('All');
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    async function loadProblems() {
      const [{ data: probData }, { data: allSubs }] = await Promise.all([
        supabase.from('problems').select('*').order('id', { ascending: true }),
        supabase.from('submissions').select('problem_id, status, user_id'),
      ]);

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
        setProblems(
          probData.map((p) => {
            const stats = statsByProblem.get(p.id);
            const accpt =
              stats && stats.total > 0
                ? `${Math.round((stats.accepted / stats.total) * 100)}%`
                : '—';
            const upper = (p.difficulty || 'EASY').toUpperCase();
            const diffLabel: 'Easy' | 'Medium' | 'Hard' =
              upper === 'HARD' ? 'Hard' : upper === 'MEDIUM' ? 'Medium' : 'Easy';
            return {
              ...p,
              diffLabel,
              solved: solvedIds.has(p.id),
              accpt,
            };
          })
        );
      }
      setLoading(false);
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
    return ['All', ...Array.from(tags).sort()];
  }, [problems]);

  const filteredProblems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return problems.filter((p) => {
      if (difficultyFilter !== 'All' && p.diffLabel !== difficultyFilter) return false;
      if (statusFilter === 'Solved' && !p.solved) return false;
      if (statusFilter === 'Unsolved' && p.solved) return false;
      if (tagFilter !== 'All' && !(Array.isArray(p.tags) && p.tags.includes(tagFilter))) {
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

  return (
    <div className="min-h-screen flex flex-col relative bg-[#f4f5fb] text-[#12142b]">
      <GlassBackdrop />
      <GlobalNav />

      <main className="relative z-10 flex-grow w-full max-w-[1140px] mx-auto px-4 py-9 animate-glass-up">
        <div className="mb-6">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#12142b]">
            Problem set
          </h1>
          <p className="text-[#565d7d] mt-1">
            Pick a problem and get judged in real time.
          </p>
        </div>

        {/* Glass Filters */}
        <div className="glass-panel p-5 mb-5 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search problems or topics..."
              aria-label="Search problems"
              className="flex-1 px-4 py-2.5 rounded-[13px] bg-white/85 border border-[#1e235a]/14 text-[#12142b] placeholder:text-[#565d7d]/70 focus:outline-none focus:ring-2 focus:ring-[#4f9dff]"
            />
            {availableTags.length > 1 && (
              <select
                value={tagFilter}
                onChange={(e) => {
                  setTagFilter(e.target.value);
                  setCurrentPage(1);
                }}
                aria-label="Filter by topic"
                className="px-4 py-2.5 rounded-[13px] bg-white/85 border border-[#1e235a]/14 text-sm font-medium text-[#12142b] focus:outline-none focus:ring-2 focus:ring-[#4f9dff]"
              >
                {availableTags.map((t) => (
                  <option key={t} value={t}>
                    {t === 'All' ? 'All topics' : t}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {DIFFICULTY_OPTIONS.map((d) => {
                const active = difficultyFilter === d;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => {
                      setDifficultyFilter(d);
                      setCurrentPage(1);
                    }}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#12142b] text-white border-[#12142b]'
                        : 'bg-white/75 text-[#12142b] border-[#1e235a]/12 hover:border-[#4f9dff]'
                    }`}
                  >
                    {d}
                  </button>
                );
              })}
            </div>

            {user && (
              <div className="flex flex-wrap gap-2">
                {STATUS_OPTIONS.map((st) => {
                  const active = statusFilter === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => {
                        setStatusFilter(st);
                        setCurrentPage(1);
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#4f9dff] text-white border-[#4f9dff]'
                          : 'bg-white/75 text-[#565d7d] border-[#1e235a]/12 hover:text-[#12142b]'
                      }`}
                    >
                      {st}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Nearly Solid High-Contrast Table */}
        <div className="glass-solid overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-sm text-[#565d7d]">Loading problems...</div>
          ) : paginatedProblems.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <h3 className="text-lg font-semibold text-[#12142b]">No matching problems</h3>
              <p className="text-sm text-[#565d7d]">Try clearing your search or filters.</p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setDifficultyFilter('All');
                  setStatusFilter('All');
                  setTagFilter('All');
                  setCurrentPage(1);
                }}
                className="px-4 py-2 rounded-xl bg-[#12142b] text-white text-sm font-semibold cursor-pointer"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#1e235a]/12 text-xs font-semibold uppercase tracking-wider text-[#565d7d]">
                    <th className="py-3.5 px-5">Problem</th>
                    <th className="py-3.5 px-5 hidden sm:table-cell">Topic</th>
                    <th className="py-3.5 px-5">Difficulty</th>
                    <th className="py-3.5 px-5 text-right hidden sm:table-cell">Acceptance</th>
                    <th className="py-3.5 px-5 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1e235a]/10 text-sm">
                  {paginatedProblems.map((prob, idx) => (
                    <tr
                      key={prob.id}
                      onClick={() => router.push(`/problems/${prob.id}`)}
                      style={{ animationDelay: `${idx * 25}ms` }}
                      className="animate-glass-up hover:bg-[#4f9dff]/8 transition-colors cursor-pointer"
                    >
                      <td className="py-4 px-5 font-semibold text-[#12142b]">
                        <Link href={`/problems/${prob.id}`} onClick={(e) => e.stopPropagation()} className="hover:text-[#4f9dff]">
                          {prob.title}
                        </Link>
                      </td>
                      <td className="py-4 px-5 text-[#565d7d] hidden sm:table-cell">
                        {prob.tags?.slice(0, 2).join(', ') || 'General'}
                      </td>
                      <td className="py-4 px-5">
                        <DifficultyTag difficulty={prob.diffLabel} />
                      </td>
                      <td className="py-4 px-5 text-right font-mono text-xs text-[#565d7d] hidden sm:table-cell">
                        {prob.accpt}
                      </td>
                      <td className="py-4 px-5 text-center font-bold text-[#2fbf82]">
                        {prob.solved ? '✓' : ''}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-5 flex items-center justify-center gap-2 text-sm">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 rounded-xl bg-white/80 border border-[#1e235a]/12 disabled:opacity-40 cursor-pointer"
            >
              Prev
            </button>
            <span className="px-3 text-xs font-mono text-[#565d7d]">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="px-3 py-1.5 rounded-xl bg-white/80 border border-[#1e235a]/12 disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
