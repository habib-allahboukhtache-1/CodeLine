"use client";

import React, { useEffect, useState, use } from 'react';
import { GlobalNav } from '../../../components/ui/Navigation';
import { VerdictStamp } from '../../../components/ui/VerdictStamp';
import { supabase } from '../../../lib/supabase';
import { useRouter } from 'next/navigation';

export default function SubmissionResultPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [submission, setSubmission] = useState<any>(null);
  const [results, setResults] = useState<any[]>([]);

  useEffect(() => {
    async function loadData() {
      const { data: sub } = await supabase.from('submissions').select('*').eq('id', id).single();
      const { data: res } = await supabase.from('submission_results').select('*, test_cases(*)').eq('submission_id', id);
      if (sub) setSubmission(sub);
      if (res) setResults(res);
    }
    loadData();

    const channel = supabase.channel(`sub_result_${id}`)
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'submissions',
        filter: `id=eq.${id}`
      }, (payload) => {
        setSubmission(payload.new);
        if (payload.new.status !== 'QUEUED' && payload.new.status !== 'RUNNING') {
          loadData();
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [id]);

  if (!submission) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-graph-paper">
        <div className="font-mono text-xl uppercase tracking-widest text-ink-black">Loading Results...</div>
      </div>
    );
  }

  const status = submission.status;
  const verdict = (status === 'QUEUED' || status === 'RUNNING') ? 'PENDING' : status;
  const isFail = verdict !== 'ACCEPTED' && verdict !== 'PENDING';
  
  const failingResult = results.find(r => r.status !== 'ACCEPTED');
  
  return (
    <div className="min-h-screen flex flex-col bg-graph-paper relative overflow-hidden">
      <GlobalNav />
      
      <main className="flex-grow w-full max-w-4xl mx-auto p-4 md:p-12 relative z-10 flex flex-col">
        
        {/* Hero Section: The Stamp */}
        <div className="relative flex justify-center items-center py-20 md:py-32">
          
          {/* Blood/Ink Splatter effect if failed */}
          {isFail && (
            <div className="absolute inset-0 flex justify-center items-center pointer-events-none opacity-60 mix-blend-multiply">
              {/* Fake splatters using blurred red divs */}
              <div className="absolute w-32 h-12 bg-stamp-red/40 rounded-[100%] blur-xl transform -rotate-12 translate-x-20 translate-y-10"></div>
              <div className="absolute w-12 h-12 bg-stamp-red/60 rounded-full blur-md transform translate-x-40 -translate-y-10"></div>
              <div className="absolute w-4 h-4 bg-stamp-red/80 rounded-full blur-sm transform -translate-x-48 translate-y-20"></div>
              <div className="absolute w-6 h-3 bg-stamp-red/70 rounded-full blur-[2px] transform rotate-45 translate-x-52 translate-y-16"></div>
              <div className="absolute w-2 h-2 bg-stamp-red/90 rounded-full blur-[1px] transform -translate-x-32 -translate-y-8"></div>
              
              {/* Scattered tiny dots using radial gradient background */}
              <div className="absolute inset-0 opacity-40 bg-[radial-gradient(var(--color-stamp-red)_1px,transparent_1px)] bg-[size:40px_40px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_50%)]"></div>
            </div>
          )}

          <VerdictStamp verdict={verdict} size="hero" className="relative z-10 shadow-2xl drop-shadow-2xl" />
        </div>

        {/* Middle Section: Test Cases & Stats */}
        <div className="flex flex-col md:flex-row gap-12 mb-12">
          
          {/* Left: Test Cases Checklist */}
          <div className="flex-shrink-0 border-l border-ink-black pl-4">
            <div className="flex flex-col border border-ink-black bg-paper">
              {results.length > 0 ? results.map((r, idx) => (
                <div key={r.id} className={`flex items-center px-4 py-1 gap-3 border-b border-ink-black last:border-b-0 font-mono ${r.status !== 'ACCEPTED' ? 'bg-stamp-red/10' : ''}`}>
                  {r.status === 'ACCEPTED' ? (
                    <span className="text-stamp-green font-bold">✓</span>
                  ) : (
                    <span className="text-stamp-red font-bold">✗</span>
                  )}
                  <span className="text-lg">Test {idx + 1}</span>
                </div>
              )) : (
                <div className="px-4 py-2 font-mono text-ink-black/60">No test cases executed yet.</div>
              )}
            </div>
          </div>

          {/* Right: Runtime & Memory Stats */}
          <div className="flex flex-grow justify-start gap-12 md:gap-24 items-end pb-2">
            <div className="flex flex-col">
              <span className="font-mono text-5xl md:text-6xl text-ink-black mb-1">
                {submission.runtime_ms != null ? submission.runtime_ms : '--'} ms
              </span>
              <span className="font-sans text-lg uppercase tracking-wider border-t border-ink-black pt-1">Runtime</span>
            </div>
            
            <div className="flex flex-col">
              <span className="font-mono text-5xl md:text-6xl text-ink-black mb-1">
                {submission.memory_kb != null ? Math.round(submission.memory_kb / 1024) : '--'} MB
              </span>
              <span className="font-sans text-lg uppercase tracking-wider border-t border-ink-black pt-1">Memory</span>
            </div>
          </div>
        </div>

        {/* Bottom Section: Failing Test Case Details */}
        {isFail && failingResult && failingResult.test_cases && (
          <div className="w-full border-t border-ink-black mt-4">
            <table className="w-full font-mono text-base border-collapse">
              <tbody>
                <tr className="border-b border-ink-black bg-paper">
                  <td className="py-3 px-4 w-[220px] font-sans font-medium border-r border-ink-black">Failing Input:</td>
                  <td className="py-3 px-4 break-all whitespace-pre-wrap">{failingResult.test_cases.input}</td>
                </tr>
                <tr className="border-b border-ink-black bg-paper">
                  <td className="py-3 px-4 font-sans font-medium border-r border-ink-black">Expected Output:</td>
                  <td className="py-3 px-4 break-all whitespace-pre-wrap">{failingResult.test_cases.expected_output}</td>
                </tr>
                <tr className="border-b border-ink-black bg-paper">
                  <td className="py-3 px-4 font-sans font-medium border-r border-ink-black">
                    {(failingResult.status === 'COMPILE_ERROR' || failingResult.status === 'RUNTIME_ERROR' || failingResult.status === 'INTERNAL_ERROR') 
                      ? 'Error Details:' 
                      : 'Actual Output:'}
                  </td>
                  <td className="py-3 px-4 break-all whitespace-pre-wrap">{failingResult.output || 'No output'}</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {/* Action Button */}
        <div className="mt-8">
          <button 
            onClick={() => router.push(`/problems/${submission.problem_id}`)}
            className="bg-stamp-red hover:bg-[#8f2f25] transition-colors text-white font-sans font-medium uppercase tracking-widest px-8 py-3 shadow-md active:translate-y-[1px]">
            Submit Again
          </button>
        </div>

      </main>
    </div>
  );
}
