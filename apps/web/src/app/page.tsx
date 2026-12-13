"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { GlobalNav, Footer, GlassBackdrop } from '../components/ui/Navigation';
import { UniverseCanvas, UniverseStar, UNIVERSE_TOPICS } from '../components/ui/UniverseCanvas';
import { TiltGlassCard } from '../components/ui/TiltGlassCard';
import { CountUpNumber } from '../components/ui/CountUpNumber';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

const TWO_SUM_SRC = `def two_sum(nums, target):
    seen = {}
    for i, num in enumerate(nums):
        need = target - num
        if need in seen:
            return [seen[need], i]
        seen[num] = i`;

const SAMPLE_CASES = [
  'nums [2,7,11,15], target 9',
  'nums [3,2,4], target 6',
  'nums [3,3], target 6',
];

const FALLBACK_STARS_RAW: Array<[string, number, 'Easy' | 'Medium' | 'Hard']> = [
  ['Palindrome Number', 0, 'Easy'],
  ['Add Two Numbers', 0, 'Medium'],
  ['Digits', 0, 'Hard'],
  ['Product transformation', 0, 'Hard'],
  ['Casinos and travel', 1, 'Hard'],
  ['Bob and stages', 1, 'Hard'],
  ['Neural Network country', 1, 'Hard'],
  ['Dating', 2, 'Hard'],
  ['Exploration plan', 2, 'Hard'],
  ['Two Sum', 3, 'Easy'],
  ['Long Beautiful Integer', 3, 'Medium'],
  ['Property', 3, 'Hard'],
];

const BG_STARS = Array.from({ length: 70 }, (_, i) => ({
  cx: ((i * 137.5) % 100).toFixed(2),
  cy: ((i * 73.1 + 11) % 100).toFixed(2),
  r: (0.7 + (i % 3) * 0.45).toFixed(2),
  op: (0.18 + (i % 4) * 0.08).toFixed(2),
}));

function assignTopicIndex(tags?: string[], title?: string): number {
  const haystack = `${(tags || []).join(' ')} ${title || ''}`.toLowerCase();
  if (/\b(dp|dynamic|memo|knapsack|subsequence|climb|stage)\b/.test(haystack)) return 1;
  if (/\b(graph|tree|bfs|dfs|topo|dijkstra|trie|island|exploration|dating)\b/.test(haystack)) return 2;
  if (/\b(math|number|prime|gcd|bit|palindrome|digit|product|pow)\b/.test(haystack)) return 0;
  return 3;
}

function formatDifficulty(diff?: string): 'Easy' | 'Medium' | 'Hard' {
  const upper = (diff || 'EASY').toUpperCase();
  if (upper === 'HARD') return 'Hard';
  if (upper === 'MEDIUM') return 'Medium';
  return 'Easy';
}

function formatCountdown(targetIso: string, nowMs: number): string {
  const diff = Math.max(0, Math.floor((new Date(targetIso).getTime() - nowMs) / 1000));
  const hrs = String(Math.floor(diff / 3600)).padStart(2, '0');
  const mins = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
  const secs = String(diff % 60).padStart(2, '0');
  return `${hrs}:${mins}:${secs}`;
}

function buildStarCoords(
  items: Array<{ id: string; title: string; topicIndex: number; difficulty: 'Easy' | 'Medium' | 'Hard'; solved: boolean; solves: number }>
): UniverseStar[] {
  const countsPerTopic = [0, 0, 0, 0];
  return items.map((item) => {
    const k = countsPerTopic[item.topicIndex];
    countsPerTopic[item.topicIndex] += 1;
    const g = k * 2.3 + item.topicIndex;
    const c = UNIVERSE_TOPICS[item.topicIndex].center;
    return {
      ...item,
      pos: [
        c[0] + Math.cos(g) * (50 + k * 20),
        c[1] + Math.sin(g) * (50 + k * 15),
        c[2] + Math.sin(g * 2) * 65,
      ],
    };
  });
}

function renderHighlightedPython(code: string) {
  const tokenRegex = /(\b(?:def|for|in|if|return|enumerate)\b|\b(?:two_sum|nums|target|seen|need|num|i)\b|[{}[\]():,=+-])/g;
  return code.split('\n').map((line, lineIdx) => {
    const parts = line.split(tokenRegex);
    return (
      <div key={lineIdx} className="leading-[1.75]">
        {parts.map((part, idx) => {
          if (!part) return null;
          if (/^(def|for|in|if|return)$/.test(part)) {
            return <span key={idx} className="text-[#ff7a4d]">{part}</span>;
          }
          if (part === 'enumerate') {
            return <span key={idx} className="text-[#4f9dff]">{part}</span>;
          }
          if (part === 'two_sum') {
            return <span key={idx} className="text-[#35d39a]">{part}</span>;
          }
          if (/^[{}[\]():,=+-]$/.test(part)) {
            return <span key={idx} className="text-[#9aa3c7]">{part}</span>;
          }
          return <span key={idx} className="text-[#e6e9ff]">{part}</span>;
        })}
      </div>
    );
  });
}

export default function LandingPage() {
  const { user } = useAuth();
  const lightMode = true;
  const [stars, setStars] = useState<UniverseStar[]>(() =>
    buildStarCoords(
      FALLBACK_STARS_RAW.map(([title, topicIndex, difficulty], idx) => ({
        id: `demo-${idx}`,
        title,
        topicIndex,
        difficulty,
        solved: false,
        solves: 0,
      }))
    )
  );
  const [selectedStarId, setSelectedStarId] = useState<string | null>(null);
  const [focusedTopic, setFocusedTopic] = useState<number>(-1);
  const [flyToStarId, setFlyToStarId] = useState<string | null>(null);

  const [nextContest, setNextContest] = useState<any>(null);
  const [topSolvers, setTopSolvers] = useState<Array<{ id: string; username: string; solved: number }>>([]);
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Sample Judge Animation State
  const [typedCode, setTypedCode] = useState('');
  const [passedCount, setPassedCount] = useState(0);
  const [verdictOn, setVerdictOn] = useState(false);
  const [topicsLit, setTopicsLit] = useState(false);
  const [stepsLit, setStepsLit] = useState(false);

  const judgeTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const judgeStartedRef = useRef(false);
  const topicsSectionRef = useRef<HTMLElement | null>(null);
  const judgeSectionRef = useRef<HTMLElement | null>(null);
  const stepsSectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    async function loadUniverseData() {
      const [{ data: probs }, { data: subs }, { data: contests }, { data: profiles }] =
        await Promise.all([
          supabase.from('problems').select('id, title, difficulty, tags').order('id', { ascending: true }),
          supabase.from('submissions').select('problem_id, user_id, status').eq('status', 'ACCEPTED'),
          supabase.from('contests').select('id, title, start_time, end_time').order('start_time', { ascending: true }),
          supabase.from('profiles').select('id, username'),
        ]);

      const solveCounts = new Map<string, number>();
      const mySolved = new Set<string>();
      const userSolvedMap = new Map<string, Set<string>>();

      if (subs) {
        for (const s of subs) {
          solveCounts.set(s.problem_id, (solveCounts.get(s.problem_id) || 0) + 1);
          if (user && s.user_id === user.id) {
            mySolved.add(s.problem_id);
          }
          const uSet = userSolvedMap.get(s.user_id) ?? new Set<string>();
          uSet.add(s.problem_id);
          userSolvedMap.set(s.user_id, uSet);
        }
      }

      if (probs && probs.length > 0) {
        setStars(
          buildStarCoords(
            probs.map((p) => ({
              id: p.id,
              title: p.title,
              topicIndex: assignTopicIndex(p.tags, p.title),
              difficulty: formatDifficulty(p.difficulty),
              solved: mySolved.has(p.id),
              solves: solveCounts.get(p.id) || 0,
            }))
          )
        );
      }

      if (contests) {
        const now = Date.now();
        const activeOrNext = contests.find((c) => new Date(c.end_time).getTime() >= now) || null;
        setNextContest(activeOrNext);
      }

      if (profiles) {
        const top3 = profiles
          .map((p) => ({ id: p.id, username: p.username, solved: userSolvedMap.get(p.id)?.size ?? 0 }))
          .filter((r) => r.solved > 0)
          .sort((a, b) => b.solved - a.solved)
          .slice(0, 3);
        setTopSolvers(top3);
      }
    }

    loadUniverseData();
  }, [user]);

  const clearJudgeTimers = useCallback(() => {
    judgeTimersRef.current.forEach(clearTimeout);
    judgeTimersRef.current = [];
  }, []);

  const runJudgeDemo = useCallback(() => {
    clearJudgeTimers();
    const still =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (still) {
      setTypedCode(TWO_SUM_SRC);
      setPassedCount(SAMPLE_CASES.length);
      setVerdictOn(true);
      return;
    }

    setTypedCode('');
    setPassedCount(0);
    setVerdictOn(false);

    for (let i = 1; i <= TWO_SUM_SRC.length; i++) {
      judgeTimersRef.current.push(
        setTimeout(() => setTypedCode(TWO_SUM_SRC.slice(0, i)), i * 14)
      );
    }

    const end = TWO_SUM_SRC.length * 14;
    SAMPLE_CASES.forEach((_, idx) => {
      judgeTimersRef.current.push(
        setTimeout(() => setPassedCount(idx + 1), end + 400 * (idx + 1))
      );
    });
    judgeTimersRef.current.push(
      setTimeout(() => setVerdictOn(true), end + 1700)
    );
  }, [clearJudgeTimers]);

  useEffect(() => {
    const sections = Array.from(document.querySelectorAll('.universe-rv'));
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            if (entry.target === topicsSectionRef.current) {
              setTopicsLit(true);
            }
            if (!judgeStartedRef.current && entry.target === judgeSectionRef.current) {
              judgeStartedRef.current = true;
              runJudgeDemo();
            }
            if (entry.target === stepsSectionRef.current) {
              setStepsLit(true);
            }
          }
        }
      },
      { threshold: 0.2 }
    );

    sections.forEach((el) => io.observe(el));

    return () => {
      io.disconnect();
      clearJudgeTimers();
    };
  }, [runJudgeDemo, clearJudgeTimers]);

  const selectedStar = useMemo(
    () => stars.find((s) => s.id === selectedStarId) || null,
    [stars, selectedStarId]
  );

  const flyToNextStar = () => {
    const order: Array<'Easy' | 'Medium' | 'Hard'> = ['Easy', 'Medium', 'Hard'];
    const nextStar = order.flatMap((d) => stars.filter((s) => s.difficulty === d && !s.solved))[0];
    if (!nextStar) return;
    setFocusedTopic(-1);
    setFlyToStarId(nextStar.id);
    setSelectedStarId(nextStar.id);
  };

  const toggleDemoSolved = () => {
    if (!selectedStar) return;
    setStars((prev) =>
      prev.map((s) => (s.id === selectedStar.id ? { ...s, solved: !s.solved } : s))
    );
  };

  const isContestLive =
    nextContest &&
    nowMs >= new Date(nextContest.start_time).getTime() &&
    nowMs <= new Date(nextContest.end_time).getTime();

  return (
    <div className="universe-scope relative min-h-screen flex flex-col bg-[var(--u-bg)] text-[var(--u-ink)] font-sans">
      <GlassBackdrop />
      {/* Faint background starfield behind the whole page */}
      <svg
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 w-full h-full z-0"
        preserveAspectRatio="none"
      >
        {BG_STARS.map((s, idx) => (
          <circle
            key={idx}
            cx={`${s.cx}%`}
            cy={`${s.cy}%`}
            r={s.r}
            fill={lightMode ? '#7e88b5' : '#cdd4ff'}
            opacity={s.op}
          />
        ))}
      </svg>

      <GlobalNav />

      <main className="relative z-[1] flex-grow">
        {/* HERO STAGE */}
        <header className="relative h-[calc(100vh-76px)] min-h-[580px] overflow-hidden">
          <UniverseCanvas
            stars={stars}
            selectedId={selectedStarId}
            focusedTopic={focusedTopic}
            lightMode={lightMode}
            flyToStarId={flyToStarId}
            onSelectStar={(st) => setSelectedStarId(st ? st.id : null)}
            onFlyComplete={() => setFlyToStarId(null)}
          />

          <div className="absolute left-[5vw] top-[18vh] right-[5vw] md:right-auto max-w-[430px] z-[2] pointer-events-none">
            <h1 className="text-[clamp(36px,5vw,66px)] font-bold leading-[1.02] tracking-[-0.035em]">
              Light up your{' '}
              <span className="bg-gradient-to-r from-[#4f9dff] to-[#ff7a4d] bg-clip-text text-transparent">
                universe.
              </span>
            </h1>
            <p className="hidden md:block text-[var(--u-mut)] my-5 text-[17px]">
              Every problem is a star. Solve it and it ignites. Drag to look around.
            </p>
            <button
              type="button"
              onClick={flyToNextStar}
              className="pointer-events-auto mt-4 md:mt-0 px-[22px] py-[13px] rounded-full bg-[var(--u-ink)] text-[var(--u-bg)] font-semibold cursor-pointer hover:opacity-90 transition-opacity"
            >
              Fly to my next star
            </button>
          </div>

          {/* Constellation Legend */}
          <div
            className="absolute left-[5vw] bottom-4 md:bottom-[6vh] z-[2] flex flex-wrap gap-1 p-1.5 max-w-[90vw] md:max-w-[60vw] rounded-[18px] bg-[var(--u-card)] border border-[var(--u-bd)] backdrop-blur-md"
            role="group"
            aria-label="Filter constellations"
          >
            {UNIVERSE_TOPICS.map((topic) => {
              const active = focusedTopic === topic.id;
              return (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => setFocusedTopic(active ? -1 : topic.id)}
                  className={`px-3 py-1.5 rounded-full text-sm flex items-center cursor-pointer transition-colors ${
                    active
                      ? 'bg-[var(--u-card)] shadow-[inset_0_0_0_1px_var(--u-bd)] text-[var(--u-ink)]'
                      : 'text-[var(--u-ink)] hover:bg-white/5'
                  }`}
                >
                  <i
                    className="inline-block w-[9px] h-[9px] rounded-full mr-[7px]"
                    style={{ backgroundColor: topic.color }}
                    aria-hidden="true"
                  />
                  <span>{topic.name}</span>
                </button>
              );
            })}
          </div>

          {/* Selected Star Card */}
          <div
            className={`absolute right-[5vw] left-[5vw] md:left-auto bottom-[136px] md:bottom-[6vh] md:w-[300px] z-[2] p-5 rounded-[18px] bg-[var(--u-card)] border border-[var(--u-bd)] backdrop-blur-md transition-all duration-300 ${
              selectedStar
                ? 'opacity-100 translate-y-0'
                : 'opacity-0 translate-y-3.5 pointer-events-none'
            }`}
          >
            {selectedStar && (
              <>
                <small className="text-[var(--u-mut)] block">
                  {UNIVERSE_TOPICS[selectedStar.topicIndex].name} · {selectedStar.difficulty}
                </small>
                <h3 className="text-[21px] font-bold mt-1 mb-3.5 leading-snug">
                  {selectedStar.title}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {!selectedStar.id.startsWith('demo-') ? (
                    <Link
                      href={`/problems/${selectedStar.id}`}
                      className="px-4 py-2 rounded-full bg-[var(--u-ink)] text-[var(--u-bg)] text-sm font-semibold hover:opacity-90 transition-opacity"
                    >
                      {selectedStar.solved ? 'Review →' : 'Solve →'}
                    </Link>
                  ) : null}
                  <button
                    type="button"
                    onClick={toggleDemoSolved}
                    className="px-4 py-2 rounded-full border border-[var(--u-bd)] text-[var(--u-ink)] text-sm hover:bg-white/5 cursor-pointer"
                  >
                    {selectedStar.solved ? 'Solved ✓' : 'Demo: mark solved'}
                  </button>
                </div>
              </>
            )}
          </div>

          <div className="universe-hint hidden md:block absolute bottom-2.5 left-1/2 text-[var(--u-mut)] text-xs z-[2]">
            Scroll to explore
          </div>
        </header>

        {/* SECTION 1: Four Constellations with mini SVG constellation inside each card */}
        <section ref={topicsSectionRef} className="universe-rv max-w-[1100px] mx-auto px-6 py-12">
          <h2 className="text-[clamp(28px,4vw,44px)] font-bold leading-[1.1] tracking-[-0.03em] mb-2">
            Four constellations.
            <br />
            Pick where to start.
          </h2>
          <p className="text-[var(--u-mut)] text-[17px] mb-7">
            Each topic fills up as you solve its stars.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {UNIVERSE_TOPICS.map((topic) => {
              const topicStars = stars.filter((s) => s.topicIndex === topic.id);
              const litCount = topicStars.filter((s) => s.solved).length;
              const pct = topicStars.length > 0 ? (litCount / topicStars.length) * 100 : 0;

              // Map topic stars into mini 180x64 constellation SVG
              const miniPts = topicStars.slice(0, 6).map((st, idx, arr) => {
                const x = arr.length === 1 ? 90 : 18 + (idx / (arr.length - 1)) * 144;
                const y = 32 + Math.sin(idx * 1.9 + topic.id) * 16;
                return { x, y, solved: st.solved };
              });

              const polyPoints = miniPts.map((pt) => `${pt.x},${pt.y}`).join(' ');

              return (
                <TiltGlassCard
                  key={topic.id}
                  className="glass-panel p-5 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <i
                        className="inline-block w-[9px] h-[9px] rounded-full"
                        style={{ backgroundColor: topic.color }}
                        aria-hidden="true"
                      />
                      <span className="font-mono text-xs text-[var(--u-mut)]">
                        <CountUpNumber value={litCount} />/{topicStars.length}
                      </span>
                    </div>

                    {/* Mini Constellation Drawing */}
                    <svg viewBox="0 0 180 64" className="w-full h-14 mb-2" aria-hidden="true">
                      {miniPts.length > 1 && (
                        <polyline
                          points={polyPoints}
                          fill="none"
                          stroke={topic.color}
                          strokeWidth="1.8"
                          strokeOpacity="0.65"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          style={{
                            strokeDasharray: 260,
                            strokeDashoffset: topicsLit ? 0 : 260,
                            transition: 'stroke-dashoffset 700ms cubic-bezier(0.22, 1, 0.36, 1)',
                          }}
                        />
                      )}
                      {miniPts.map((pt, idx) => (
                        <g key={`c-${idx}`}>
                          {pt.solved && (
                            <circle
                              cx={pt.x}
                              cy={pt.y}
                              r={9}
                              fill={topic.color}
                              opacity={0.28}
                            />
                          )}
                          <circle
                            cx={pt.x}
                            cy={pt.y}
                            r={pt.solved ? 4.5 : 3.5}
                            fill={pt.solved ? '#ffffff' : 'transparent'}
                            stroke={topic.color}
                            strokeWidth="2"
                          />
                        </g>
                      ))}
                    </svg>

                    <h3 className="text-lg font-bold mt-1 mb-1">{topic.name}</h3>
                    <p className="text-[var(--u-mut)] text-sm">
                      {litCount} of {topicStars.length} stars lit
                    </p>
                  </div>

                  <div className="h-1.5 rounded-full bg-[var(--u-bd)] mt-4 overflow-hidden">
                    <div
                      className="h-full transition-all duration-700"
                      style={{ width: `${pct}%`, backgroundColor: topic.color }}
                    />
                  </div>
                </TiltGlassCard>
              );
            })}
          </div>
        </section>

        {/* SECTION 2: From first line to Accepted (Syntax Highlighted + Window Header) */}
        <section
          ref={judgeSectionRef}
          className="universe-rv max-w-[1100px] mx-auto px-6 py-12"
        >
          <h2 className="text-[clamp(28px,4vw,44px)] font-bold leading-[1.1] tracking-[-0.03em] mb-2">
            From first line to Accepted.
          </h2>
          <p className="text-[var(--u-mut)] text-[17px] mb-7">
            Write your solution, run it, and watch every test case land.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-[1.3fr_1fr] gap-4">
            <div className="bg-[#0b0d1d] rounded-[20px] border border-[var(--u-bd)] overflow-hidden flex flex-col">
              {/* Editor Window Header */}
              <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#ff5f56]" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#ffbd2e]" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#27c93f]" />
                  <span className="ml-2 font-mono text-xs text-[#9aa3c7]">two_sum.py</span>
                </div>
                <span className="font-mono text-[11px] text-[#9aa3c7]/70">Python 3</span>
              </div>
              <pre className="p-6 font-mono text-sm overflow-auto min-h-[250px] text-[#e6e9ff]">
                {renderHighlightedPython(typedCode)}
              </pre>
            </div>

            <div className="bg-[var(--u-card)] border border-[var(--u-bd)] rounded-[20px] p-6 flex flex-col justify-between">
              <div>
                <p className="text-[var(--u-mut)] text-sm mb-4">Two Sum · sample run</p>
                {SAMPLE_CASES.map((label, idx) => {
                  const ok = passedCount > idx;
                  return (
                    <div
                      key={label}
                      className={`flex justify-between px-4 py-3.5 rounded-xl border mb-2.5 text-sm transition-colors duration-300 ${
                        ok
                          ? 'border-[#35d39a] text-[var(--u-ink)] bg-[#35d39a]/12'
                          : 'border-[var(--u-bd)] text-[var(--u-mut)]'
                      }`}
                    >
                      <span>{label}</span>
                      <span>{ok ? '✓ pass' : '…'}</span>
                    </div>
                  );
                })}
              </div>
              <div className="flex items-center justify-between pt-2">
                <div
                  className={`text-3xl font-extrabold text-[#35d39a] transition-all duration-300 ${
                    verdictOn ? 'opacity-100 scale-100' : 'opacity-0 scale-125'
                  }`}
                >
                  Accepted
                </div>
                <button
                  type="button"
                  onClick={runJudgeDemo}
                  className="px-4 py-2 rounded-full border border-[var(--u-bd)] text-sm text-[var(--u-ink)] hover:bg-white/5 cursor-pointer"
                >
                  Replay
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 3: How you light a star (connected line + igniting star) */}
        <section
          ref={stepsSectionRef}
          className="universe-rv max-w-[1100px] mx-auto px-6 py-12"
        >
          <h2 className="text-[clamp(28px,4vw,44px)] font-bold leading-[1.1] tracking-[-0.03em] mb-2">
            How you light a star
          </h2>
          <p className="text-[var(--u-mut)] text-[17px] mb-7">Three steps, every time.</p>

          {/* Connecting Line + Igniting Star */}
          <div className="hidden sm:block mb-4 px-4" aria-hidden="true">
            <svg viewBox="0 0 900 36" className="w-full h-9 overflow-visible">
              <defs>
                <linearGradient id="step-line-grad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#4f9dff" />
                  <stop offset="50%" stopColor="#ff7a4d" />
                  <stop offset="100%" stopColor="#35d39a" />
                </linearGradient>
              </defs>
              <line
                x1="20"
                y1="18"
                x2="862"
                y2="18"
                stroke="var(--u-bd)"
                strokeWidth="2"
              />
              <line
                x1="20"
                y1="18"
                x2="862"
                y2="18"
                stroke="url(#step-line-grad)"
                strokeWidth="3"
                strokeLinecap="round"
                style={{
                  strokeDasharray: 860,
                  strokeDashoffset: stepsLit ? 0 : 860,
                  transition: 'stroke-dashoffset 800ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              />
              {/* Star that ignites at the end */}
              <g
                transform="translate(874, 18)"
                style={{
                  opacity: stepsLit ? 1 : 0.3,
                  transform: `translate(874px, 18px) scale(${stepsLit ? 1.15 : 0.85})`,
                  transition: 'opacity 400ms ease 500ms, transform 400ms ease 500ms',
                }}
              >
                <circle r="13" fill="#35d39a" opacity={stepsLit ? 0.25 : 0} />
                <path
                  d="M0 -10 L2.9 -3.2 L10 -2.4 L4.6 2.5 L6.2 9.6 L0 5.8 L-6.2 9.6 L-4.6 2.5 L-10 -2.4 L-2.9 -3.2 Z"
                  fill={stepsLit ? '#35d39a' : 'transparent'}
                  stroke="#35d39a"
                  strokeWidth="1.5"
                />
              </g>
            </svg>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { num: '01', title: 'Pick', desc: 'Choose a star in any constellation.', color: '#4f9dff' },
              { num: '02', title: 'Code', desc: 'Solve it in the editor and submit.', color: '#ff7a4d' },
              { num: '03', title: 'Ignite', desc: 'Pass every test and your star lights up.', color: '#35d39a' },
            ].map((step) => (
              <TiltGlassCard key={step.num} className="glass-panel p-6">
                <div className="font-mono text-[40px] font-bold" style={{ color: step.color }}>
                  {step.num}
                </div>
                <h3 className="text-lg font-bold mt-2 mb-1">{step.title}</h3>
                <p className="text-[var(--u-mut)] text-sm">{step.desc}</p>
              </TiltGlassCard>
            ))}
          </div>
        </section>

        {/* SECTION 4: Real Contests & Top 3 Leaderboard */}
        <section className="universe-rv max-w-[1100px] mx-auto px-6 py-12">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Contests Card */}
            <div className="bg-[var(--u-card)] border border-[var(--u-bd)] rounded-[20px] p-6 flex flex-col justify-between gap-5">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-lg font-bold">Contests</h3>
                  <span className="text-xs font-mono text-[#b084ff]">
                    {isContestLive ? 'LIVE NOW' : nextContest ? 'UPCOMING' : 'SCHEDULE'}
                  </span>
                </div>

                {nextContest ? (
                  <div className="space-y-2">
                    <p className="text-base font-semibold text-[var(--u-ink)]">{nextContest.title}</p>
                    <p className="font-mono text-2xl font-bold text-[#b084ff] tabular-nums">
                      {formatCountdown(isContestLive ? nextContest.end_time : nextContest.start_time, nowMs)}
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-[var(--u-mut)]">
                    No live or upcoming contests right now.
                  </p>
                )}
              </div>

              <div>
                <Link
                  href={nextContest ? `/contests/${nextContest.id}` : '/contests'}
                  className="inline-block px-4 py-2 rounded-full bg-[var(--u-ink)] text-[var(--u-bg)] text-sm font-semibold hover:opacity-90 transition-opacity"
                >
                  {nextContest ? 'Enter contest →' : 'Browse contests →'}
                </Link>
              </div>
            </div>

            {/* Top 3 Leaderboard Card */}
            <div className="bg-[var(--u-card)] border border-[var(--u-bd)] rounded-[20px] p-6 flex flex-col justify-between gap-5">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-lg font-bold">Leaderboard</h3>
                  <span className="text-xs font-mono text-[#ff7a4d]">TOP 3</span>
                </div>

                {topSolvers.length > 0 ? (
                  <div className="space-y-2.5">
                    {topSolvers.map((solver, idx) => (
                      <Link
                        key={solver.id}
                        href={`/users/${solver.username}`}
                        className="flex items-center justify-between text-sm hover:opacity-80 transition-opacity"
                      >
                        <span className="flex items-center gap-2.5 font-medium">
                          <span className="font-mono text-xs text-[#ff7a4d] w-5">#{idx + 1}</span>
                          <span>{solver.username}</span>
                        </span>
                        <span className="font-mono text-xs text-[var(--u-mut)]">
                          {solver.solved} solved
                        </span>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-[var(--u-mut)]">
                    No solved problems recorded yet.
                  </p>
                )}
              </div>

              <div>
                <Link
                  href={topSolvers.length > 0 ? '/leaderboard' : '/problems'}
                  className="inline-block px-4 py-2 rounded-full border border-[var(--u-bd)] text-[var(--u-ink)] text-sm font-semibold hover:bg-white/5 transition-colors"
                >
                  {topSolvers.length > 0 ? 'Full leaderboard →' : 'Solve first problem →'}
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 5: Final CTA */}
        <section className="universe-rv max-w-[1100px] mx-auto px-6 py-14 text-center">
          <h2 className="text-[clamp(28px,4vw,44px)] font-bold leading-[1.1] tracking-[-0.03em] mb-2">
            Your sky is still dark.
          </h2>
          <p className="text-[var(--u-mut)] text-[17px] mb-6">Light the first star.</p>
          <button
            type="button"
            onClick={() => {
              window.scrollTo({ top: 0, behavior: 'smooth' });
              flyToNextStar();
            }}
            className="px-6 py-3.5 rounded-full bg-[var(--u-ink)] text-[var(--u-bg)] font-semibold cursor-pointer hover:opacity-90 transition-opacity"
          >
            Start solving
          </button>
        </section>
      </main>

      <Footer />
    </div>
  );
}
