"use client";

import React, { useState, useEffect, use } from 'react';
import Editor from '@monaco-editor/react';
import { GlobalNav, Footer, GlassBackdrop } from '../../../components/ui/Navigation';
import { DifficultyTag } from '../../../components/ui/DifficultyTag';
import { FormattedText } from '../../../components/ui/FormattedText';
import { supabase } from '../../../lib/supabase';
import { useAuth } from '../../../context/AuthContext';
import { useRouter } from 'next/navigation';

export default function ProblemSolvePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { user } = useAuth();
  const router = useRouter();

  const defaultSnippets: Record<string, string> = {
    python: '# Write your Python 3 solution here\n',
    cpp: '#include <iostream>\nusing namespace std;\n\nint main() {\n    // Write your C++ solution here\n    return 0;\n}\n',
    java: 'public class Main {\n    public static void main(String[] args) {\n        // Write your Java solution here\n    }\n}\n',
    javascript: '// Write your JavaScript solution here\n',
  };

  const [problem, setProblem] = useState<any>(null);
  const [samples, setSamples] = useState<any[]>([]);
  const [language, setLanguage] = useState('python');
  const [code, setCode] = useState(defaultSnippets['python']);
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    const savedLang = localStorage.getItem('codearena_default_lang');
    if (savedLang && defaultSnippets[savedLang]) {
      setLanguage(savedLang);
      setCode(defaultSnippets[savedLang]);
    }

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
            if (status !== 'QUEUED' && status !== 'RUNNING') {
              setIsRunning(false);
              supabase.removeChannel(channel);
              router.push(`/submissions/${submission.id}`);
            }
          }
        )
        .subscribe();
    } catch (err: any) {
      alert(err.message);
      setIsRunning(false);
    }
  };

  if (!problem) {
    return (
      <div className="min-h-screen flex flex-col bg-[#f4f5fb] text-[#12142b]">
        <GlassBackdrop />
        <GlobalNav />
        <div className="relative z-10 flex-grow flex items-center justify-center text-sm text-[#565d7d]">
          Loading problem...
        </div>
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

      <main className="relative z-10 flex-grow w-full max-w-[1140px] mx-auto px-4 py-8 animate-glass-up">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Left: Nearly solid problem statement */}
          <div className="lg:col-span-5 glass-solid p-6 sm:p-7 flex flex-col justify-between gap-6 max-h-[82vh] overflow-y-auto">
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

          {/* Right: Solid dark code editor inside glass container */}
          <div className="lg:col-span-7 glass-solid overflow-hidden flex flex-col min-h-[560px]">
            <div className="px-5 py-3.5 border-b border-[#1e235a]/12 flex items-center justify-between gap-3 bg-white/90">
              <span className="text-sm font-semibold text-[#12142b]">Solution Editor</span>
              <select
                value={language}
                onChange={(e) => {
                  setLanguage(e.target.value);
                  setCode(defaultSnippets[e.target.value] || '');
                }}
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
                onChange={(val) => setCode(val || '')}
                options={{
                  minimap: { enabled: false },
                  fontSize: 14,
                  fontFamily: "var(--font-jetbrains-mono), ui-monospace, monospace",
                  padding: { top: 16 },
                  scrollBeyondLastLine: false,
                }}
              />
            </div>

            <div className="p-4 border-t border-[#1e235a]/12 bg-white/90 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={handleSubmit}
                disabled={isRunning}
                className="w-full sm:w-auto px-7 py-2.5 rounded-[14px] bg-[#12142b] text-[#f4f5fb] text-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 cursor-pointer"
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
