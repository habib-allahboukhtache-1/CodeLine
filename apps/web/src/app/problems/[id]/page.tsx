"use client";

import React, { useState, useEffect, use, useRef } from 'react';
import Editor from '@monaco-editor/react';
import { GlobalNav, Footer, GlassBackdrop } from '../../../components/ui/Navigation';
import { DifficultyTag } from '../../../components/ui/DifficultyTag';
import { FormattedText } from '../../../components/ui/FormattedText';
import { supabase } from '../../../lib/supabase';
import { useAuth } from '../../../context/AuthContext';
import { useRouter } from 'next/navigation';
import type { Problem, TestCase } from '../../../lib/types';

const DEFAULT_SNIPPETS: Record<string, string> = {
  python: '# Write your Python 3 solution here\n',
  cpp: '#include <iostream>\nusing namespace std;\n\nint main() {\n    // Write your C++ solution here\n    return 0;\n}\n',
  java: 'public class Main {\n    public static void main(String[] args) {\n        // Write your Java solution here\n    }\n}\n',
  javascript: '// Write your JavaScript solution here\n',
};

export default function ProblemSolvePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { user } = useAuth();
  const router = useRouter();

  const [problem, setProblem] = useState<Problem | null>(null);
  const [samples, setSamples] = useState<TestCase[]>([]);
  const [language, setLanguage] = useState('python');
  const [code, setCode] = useState(DEFAULT_SNIPPETS['python']);
  const [isRunning, setIsRunning] = useState(false);
  const [judgeStatus, setJudgeStatus] = useState<'IDLE' | 'QUEUED' | 'RUNNING' | string>('IDLE');
  const [lastSubId, setLastSubId] = useState<string | null>(null);

  // Draggable split divider (percentage for left statement pane on lg+)
  const [splitPct, setSplitPct] = useState(44);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const getDraftKey = (lang: string) => `codeline_draft_${id}_${lang}`;

  useEffect(() => {
    const savedLang = localStorage.getItem('codearena_default_lang');
    const initialLang = savedLang && DEFAULT_SNIPPETS[savedLang] ? savedLang : 'python';
    setLanguage(initialLang);

    const savedDraft = localStorage.getItem(`codeline_draft_${id}_${initialLang}`);
    setCode(savedDraft !== null ? savedDraft : DEFAULT_SNIPPETS[initialLang]);

    async function loadProblem() {
      const [{ data: p }, { data: t }] = await Promise.all([
        supabase.from('problems').select('*').eq('id', id).single(),
        supabase.from('test_cases').select('*').eq('problem_id', id).eq('is_sample', true),
      ]);
      setProblem(p);
      setSamples(t || []);
    }
    loadProblem();
  }, [id]);

  // Persist code draft across refreshes
  const handleCodeChange = (val: string | undefined) => {
    const next = val || '';
    setCode(next);
    try {
      localStorage.setItem(getDraftKey(language), next);
    } catch {
      // ignore storage errors
    }
  };

  const handleLanguageChange = (nextLang: string) => {
    setLanguage(nextLang);
    try {
      const saved = localStorage.getItem(getDraftKey(nextLang));
      setCode(saved !== null ? saved : DEFAULT_SNIPPETS[nextLang] || '');
    } catch {
      setCode(DEFAULT_SNIPPETS[nextLang] || '');
    }
  };

  // Draggable divider handlers
  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      if (!draggingRef.current || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const pct = ((e.clientX - rect.left) / rect.width) * 100;
      setSplitPct(Math.max(28, Math.min(70, pct)));
    };
    const handlePointerUp = () => {
      draggingRef.current = false;
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, []);

  const handleSubmit = async () => {
    if (!user) {
      alert('Please sign in first to submit!');
      return;
    }

    if (!code.trim()) {
      alert('Please write some code before submitting.');
      return;
    }

    setIsRunning(true);
    setJudgeStatus('QUEUED');
    setLastSubId(null);
    try {
      const { data, error } = await supabase
        .from('submissions')
        .insert({
          user_id: user.id,
          problem_id: id,
          language: language,
          source_code: code,
          status: 'QUEUED',
        })
        .select()
        .single();

      if (error) throw error;

      const submission = data;
      setLastSubId(submission.id);

      // Wake up the GitHub Actions judge runner in production (no-op in local dev)
      supabase.auth.getSession().then(({ data: sessionData }) => {
        const accessToken = sessionData.session?.access_token;
        if (accessToken) {
          fetch('/api/judge', {
            method: 'POST',
            headers: { Authorization: `Bearer ${accessToken}` },
          }).catch(() => {});
        }
      });

      const channel = supabase
        .channel(`submission_${submission.id}`)
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'submissions',
            filter: `id=eq.${submission.id}`,
          },
          (payload) => {
            const status = payload.new.status;
            setJudgeStatus(status);
            if (status !== 'QUEUED' && status !== 'RUNNING') {
              setIsRunning(false);
              supabase.removeChannel(channel);
            }
          }
        )
        .subscribe();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Something went wrong.');
      setIsRunning(false);
      setJudgeStatus('IDLE');
    }
  };

  if (!problem) {
    return (
      <div className="min-h-screen flex flex-col bg-[#f4f5fb] text-[#12142b]">
        <GlassBackdrop />
        <GlobalNav />
        <main className="relative z-10 flex-grow w-full max-w-[1140px] mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 glass-solid p-7 h-[560px] animate-pulse" />
          <div className="lg:col-span-7 glass-solid p-7 h-[560px] animate-pulse" />
        </main>
      </div>
    );
  }

  const upperDiff = (problem.difficulty || 'EASY').toUpperCase();
  const diffLabel: 'Easy' | 'Medium' | 'Hard' =
    upperDiff === 'HARD' ? 'Hard' : upperDiff === 'MEDIUM' ? 'Medium' : 'Easy';

  return (
    <div className="min-h-screen flex flex-col relative bg-[#f4f5fb] text-[#12142b]">
      <GlassBackdrop />
      <GlobalNav />

      <main className="relative z-10 flex-grow w-full max-w-[1220px] mx-auto px-4 py-8 animate-glass-up">
        <div
          ref={containerRef}
          className="flex flex-col lg:flex-row items-stretch gap-4 lg:gap-0"
        >
          {/* Left: Nearly solid problem statement with thin scrollbar */}
          <div
            className="split-left glass-solid thin-scroll p-6 sm:p-7 flex flex-col justify-between gap-6 lg:max-h-[82vh] overflow-y-auto w-full lg:shrink-0"
          >
            <style>{`@media (min-width: 1024px) { .split-left { width: ${splitPct}%; } }`}</style>
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <DifficultyTag difficulty={diffLabel} />
                <span className="font-mono text-xs text-[#565d7d]">
                  {problem.time_limit_ms || 2000} ms · {problem.memory_limit_mb || 256} MB
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#12142b]">
                {problem.title}
              </h1>

              <div className="text-sm sm:text-[15px] leading-relaxed text-[#12142b] space-y-3">
                <p className="whitespace-pre-wrap">
                  <FormattedText text={problem.description} />
                </p>
                {problem.input_format && (
                  <div>
                    <strong className="block text-xs uppercase tracking-wider text-[#565d7d] mb-1">
                      Input
                    </strong>
                    <FormattedText text={problem.input_format} />
                  </div>
                )}
                {problem.output_format && (
                  <div>
                    <strong className="block text-xs uppercase tracking-wider text-[#565d7d] mb-1">
                      Output
                    </strong>
                    <FormattedText text={problem.output_format} />
                  </div>
                )}
                {problem.constraints && (
                  <div>
                    <strong className="block text-xs uppercase tracking-wider text-[#565d7d] mb-1">
                      Constraints
                    </strong>
                    <FormattedText text={problem.constraints} />
                  </div>
                )}
              </div>

              {samples.length > 0 && (
                <div className="space-y-3 pt-2">
                  {samples.map((sample, idx) => (
                    <div
                      key={sample.id}
                      className="rounded-2xl border border-[#1e235a]/12 bg-[#f4f5fb]/80 p-4 font-mono text-xs space-y-2"
                    >
                      <div>
                        <span className="text-[#565d7d] block mb-1">Sample Input {idx + 1}</span>
                        <pre className="whitespace-pre-wrap text-[#12142b]">{sample.input}</pre>
                      </div>
                      <div>
                        <span className="text-[#565d7d] block mb-1">Sample Output {idx + 1}</span>
                        <pre className="whitespace-pre-wrap text-[#12142b]">{sample.expected_output}</pre>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Draggable Divider (Desktop) */}
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize problem statement and editor"
            onPointerDown={() => {
              draggingRef.current = true;
            }}
            className="hidden lg:flex w-4 shrink-0 items-center justify-center cursor-col-resize group select-none"
          >
            <span className="w-1 h-14 rounded-full bg-[#1e235a]/18 group-hover:bg-[#4f9dff] transition-colors" />
          </div>

          {/* Right: Solid dark code editor inside glass container */}
          <div className="glass-solid overflow-hidden flex flex-col min-h-[560px] w-full flex-1">
            <div className="px-5 py-3.5 border-b border-[#1e235a]/12 flex items-center justify-between gap-3 bg-white/95">
              <span className="text-sm font-semibold text-[#12142b]">Solution Editor</span>
              <select
                value={language}
                onChange={(e) => handleLanguageChange(e.target.value)}
                aria-label="Select programming language"
                className="px-3 py-1.5 rounded-xl bg-white border border-[#1e235a]/14 text-sm font-medium text-[#12142b] focus:outline-none focus:ring-2 focus:ring-[#4f9dff]"
              >
                {problem.supported_languages?.includes('python') && <option value="python">Python 3</option>}
                {problem.supported_languages?.includes('cpp') && <option value="cpp">C++</option>}
                {problem.supported_languages?.includes('java') && <option value="java">Java</option>}
                {problem.supported_languages?.includes('javascript') && <option value="javascript">JavaScript</option>}
              </select>
            </div>

            <div className="flex-grow bg-[#0b0d1d] min-h-[420px]">
              <Editor
                height="100%"
                language={language}
                theme="vs-dark"
                value={code}
                onChange={handleCodeChange}
                options={{
                  minimap: { enabled: false },
                  fontSize: 14,
                  fontFamily: "var(--font-jetbrains-mono), ui-monospace, monospace",
                  padding: { top: 16 },
                  scrollBeyondLastLine: false,
                }}
              />
            </div>

            <div className="p-4 border-t border-[#1e235a]/12 bg-white/95 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {judgeStatus === 'QUEUED' || judgeStatus === 'RUNNING' ? (
                  <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#d89b1d]/12 border border-[#d89b1d]/40 text-[#a36f09] text-xs font-semibold">
                    <span className="w-2 h-2 rounded-full bg-[#d89b1d] animate-pulse" />
                    {judgeStatus === 'QUEUED' ? 'Queued for judge...' : 'Running test cases...'}
                  </span>
                ) : judgeStatus !== 'IDLE' ? (
                  <div className="flex items-center gap-2.5 animate-verdict-pop">
                    {judgeStatus === 'ACCEPTED' && (
                      <svg
                        viewBox="0 0 24 24"
                        className="w-5 h-5 text-[#2fbf82] animate-star-burst shrink-0"
                        fill="currentColor"
                        aria-hidden="true"
                      >
                        <path d="M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.1-1.01L12 2z" />
                      </svg>
                    )}
                    <span
                      className={`px-3.5 py-1 rounded-full border text-xs font-bold uppercase tracking-wide ${
                        judgeStatus === 'ACCEPTED'
                          ? 'text-[#1c8f60] border-[#2fbf82]/50 bg-[#2fbf82]/12'
                          : 'text-[#c94145] border-[#f0686b]/50 bg-[#f0686b]/12'
                      }`}
                    >
                      {judgeStatus.replace(/_/g, ' ')}
                    </span>
                    {lastSubId && (
                      <button
                        type="button"
                        onClick={() => router.push(`/submissions/${lastSubId}`)}
                        className="text-xs font-semibold text-[#4f9dff] hover:underline cursor-pointer"
                      >
                        Details →
                      </button>
                    )}
                  </div>
                ) : null}
              </div>

              <button
                type="button"
                onClick={handleSubmit}
                disabled={isRunning}
                className="btn-press w-full sm:w-auto px-7 py-2.5 rounded-[14px] bg-[#12142b] text-[#f4f5fb] text-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 cursor-pointer"
              >
                {isRunning ? 'Judging...' : 'Submit Code'}
              </button>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
