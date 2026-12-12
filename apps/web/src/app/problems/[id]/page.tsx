"use client";

import React, { useState, useEffect, use } from 'react';
import { GlobalNav } from '../../../components/ui/Navigation';
import Editor from '@monaco-editor/react';
import { DifficultyTag } from '../../../components/ui/DifficultyTag';

import { supabase } from '../../../lib/supabase';
import { useAuth } from '../../../context/AuthContext';
import { useRouter } from 'next/navigation';

export default function ProblemSolvePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { user } = useAuth();
  const router = useRouter();

  const defaultSnippets: Record<string, string> = {
    'python': '# Write your Python 3 solution here\n',
    'cpp': '#include <iostream>\nusing namespace std;\n\nint main() {\n    // Write your C++ solution here\n    return 0;\n}\n',
    'java': 'public class Solution {\n    public static void main(String[] args) {\n        // Write your Java solution here\n    }\n}\n',
    'javascript': '// Write your JavaScript solution here\n'
  };

  const [problem, setProblem] = useState<any>(null);
  const [samples, setSamples] = useState<any[]>([]);
  const [language, setLanguage] = useState('python');
  const [code, setCode] = useState(defaultSnippets['python']);
  const [isRunning, setIsRunning] = useState(false);
  const [testResults, setTestResults] = useState<any[] | null>(null);

  useEffect(() => {
    const savedLang = localStorage.getItem('codearena_default_lang');
    if (savedLang && defaultSnippets[savedLang]) {
      setLanguage(savedLang);
      setCode(defaultSnippets[savedLang]);
    }

    async function loadProblem() {
      const { data: p } = await supabase.from('problems').select('*').eq('id', id).single();
      const { data: t } = await supabase.from('test_cases').select('*').eq('problem_id', id).eq('is_sample', true);
      setProblem(p);
      setSamples(t || []);
    }
    loadProblem();
  }, [id]);

  const handleSubmit = async () => {
    if (!user) {
      alert("Please login first to submit!");
      return;
    }

    if (!code.trim()) {
      alert("Please write some code before submitting.");
      return;
    }

    setIsRunning(true);
    try {
      const { data, error } = await supabase.from('submissions').insert({
        user_id: user.id,
        problem_id: id,
        language: language,
        source_code: code,
        status: 'QUEUED'
      }).select().single();

      if (error) throw error;
      
      const submission = data;
      
      // Wait for Realtime update
      const channel = supabase.channel(`submission_${submission.id}`)
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'submissions',
        filter: `id=eq.${submission.id}`
      }, (payload) => {
        const status = payload.new.status;
        if (status !== 'QUEUED' && status !== 'RUNNING') {
          setIsRunning(false);
          supabase.removeChannel(channel);
          router.push(`/submissions/${submission.id}`);
        }
      })
      .subscribe();
      
    } catch (err: any) {
      alert(err.message);
      setIsRunning(false);
    }
  };

  if (!problem) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#a8b1a8]">
        <div className="font-mono text-xl uppercase tracking-widest text-ink-black">Loading Problem...</div>
      </div>
    );
  }


  return (
    <div className="min-h-screen flex flex-col relative bg-[#a8b1a8]">
      {/* 
        The background is a subtle desk/mat color matching the mockup.
        You can add actual pen/pencil graphics later if you like! 
      */}
      <GlobalNav />

      
      <main className="flex-grow w-full max-w-6xl mx-auto p-4 md:p-12 relative z-10 flex items-center justify-center">
        
        {/* Main Application Window (Floating Frame) */}
        <div className="w-full h-[80vh] min-h-[600px] flex flex-col bg-[#f4f5f0] shadow-2xl rounded-t-xl overflow-hidden border border-gray-400">
          
          {/* OS Title Bar */}
          <div className="h-8 bg-gray-200 border-b border-gray-300 flex items-center px-4 gap-2">
            <div className="w-3 h-3 rounded-full bg-gray-400"></div>
            <div className="w-3 h-3 rounded-full bg-gray-400"></div>
            <div className="w-3 h-3 rounded-full bg-gray-400"></div>
          </div>

          <div className="flex flex-1 flex-col md:flex-row overflow-hidden">
            {/* Left Pane (Description) */}
            <div className="w-full md:w-1/2 p-8 overflow-y-auto bg-[#f4f5f0]">
              <h1 className="font-stamp text-2xl font-bold uppercase text-ink-black mb-6">
                {problem.title}
              </h1>
              
              <div className="font-sans text-ink-black/90 text-sm leading-relaxed space-y-4">
                <p>{problem.description}</p>
                <p><strong>Input:</strong> {problem.input_format}</p>
                <p><strong>Output:</strong> {problem.output_format}</p>
                <p><strong>Constraints:</strong> {problem.constraints}</p>
                
                {samples.map((sample, idx) => (
                  <div key={sample.id} className="border border-ink-black p-4 mt-6 font-mono text-sm bg-transparent">
                    <p className="mb-1">Sample Input {idx + 1}:</p>
                    <p className="mb-4 whitespace-pre-wrap">{sample.input}</p>
                    <p className="mb-1">Sample Output {idx + 1}:</p>
                    <p className="whitespace-pre-wrap">{sample.expected_output}</p>
                  </div>
                ))}
              </div>

              <div className="mt-12">
                <DifficultyTag difficulty={problem.difficulty} />
              </div>
            </div>

            {/* Right Pane (Editor & Runner) */}
            <div className="w-full md:w-1/2 bg-[#1a1a1a] flex flex-col overflow-hidden border-l border-ink-black">
              
              <div className="p-4 border-b border-gray-700 flex justify-between items-center">
                <h2 className="font-stamp text-gray-300 text-lg font-bold">Solution</h2>
                <select 
                  value={language}
                  onChange={(e) => {
                    setLanguage(e.target.value);
                    setCode(defaultSnippets[e.target.value]);
                  }}
                  className="bg-[#2a2a2a] text-gray-300 font-sans text-sm p-1 rounded outline-none border border-gray-600 focus:border-gray-400"
                >
                  {problem.supported_languages.includes('python') && <option value="python">Python 3</option>}
                  {problem.supported_languages.includes('cpp') && <option value="cpp">C++</option>}
                  {problem.supported_languages.includes('java') && <option value="java">Java</option>}
                  {problem.supported_languages.includes('javascript') && <option value="javascript">JavaScript</option>}
                </select>
              </div>
              
              {/* Monaco Editor Container */}
              <div className="flex-grow relative">
                <Editor
                  height="100%"
                  language={language}
                  theme="vs-dark"
                  value={code}
                  onChange={(val) => setCode(val || '')}
                  options={{
                    minimap: { enabled: false },
                    fontSize: 14,
                    fontFamily: "'Courier New', Courier, monospace",
                    padding: { top: 16 },
                    scrollBeyondLastLine: false,
                  }}
                />
              </div>

              {/* Action Buttons */}
              <div className="p-4 flex gap-4 border-t border-gray-700">
                <button 
                  onClick={handleSubmit}
                  disabled={isRunning}
                  className="w-full py-3 font-sans font-medium uppercase text-white bg-stamp-red hover:bg-[#8f322b] transition disabled:opacity-50"
                >
                  {isRunning ? 'Submitting...' : 'Submit Code'}
                </button>
              </div>


            </div>
          </div>

        </div>
      </main>
    </div>
  );
}
