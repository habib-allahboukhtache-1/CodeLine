"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { TornEdge } from '../../../../components/ui/TornEdge';
import { supabase } from '../../../../lib/supabase';
import { useAuth } from '../../../../context/AuthContext';

export default function CreateProblemPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [constraints, setConstraints] = useState('');
  const [timeLimit, setTimeLimit] = useState(1);
  const [memoryLimit, setMemoryLimit] = useState(256);
  const [testCases, setTestCases] = useState([{ id: 1, input: '', expected_output: '', is_sample: true }]);

  const addTestCase = () => {
    setTestCases([...testCases, { id: Date.now(), input: '', expected_output: '', is_sample: false }]);
  };

  const updateTestCase = (id: number, field: string, value: string) => {
    setTestCases(testCases.map(tc => tc.id === id ? { ...tc, [field]: value } : tc));
  };

  const removeTestCase = (id: number) => {
    setTestCases(testCases.filter(tc => tc.id !== id));
  };

  const handleSave = async () => {
    if (!user || user.role !== 'ADMIN') return;
    const { data: prob, error: probErr } = await supabase.from('problems').insert({
      title,
      description,
      constraints,
      input_format: 'Default input format',
      output_format: 'Default output format',
      difficulty: 'MEDIUM',
      tags: [],
      time_limit_ms: timeLimit * 1000,
      memory_limit_mb: memoryLimit,
      supported_languages: ['python', 'cpp', 'javascript']
    }).select().single();

    if (probErr || !prob) {
      alert("Error saving problem: " + (probErr?.message || 'Unknown'));
      return;
    }

    if (testCases.length > 0) {
      const tcData = testCases.map(tc => ({
        problem_id: prob.id,
        input: tc.input,
        expected_output: tc.expected_output,
        is_sample: tc.is_sample
      }));
      await supabase.from('test_cases').insert(tcData);
    }

    router.push('/admin');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f4f5fb] text-[#12142b] text-sm">
        Checking permissions...
      </div>
    );
  }

  if (!user || user.role !== 'ADMIN') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#f4f5fb] text-[#12142b] gap-3 px-4">
        <h1 className="text-2xl font-bold">Admin access required</h1>
        <Link href="/dashboard" className="text-sm font-semibold text-[#4f9dff] hover:underline">
          Back to Dashboard →
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col relative bg-[#e2e8e4] bg-graph-paper overflow-hidden text-ink-black font-sans pb-32">
      <TornEdge />

      <nav className="flex justify-between items-center px-6 py-6 max-w-6xl mx-auto w-full z-10">
        <div className="font-stamp text-xl font-bold flex items-center gap-2">
          <div className="w-6 h-6 border-2 border-ink-black flex items-center justify-center relative">
            <div className="absolute top-0 bottom-0 left-0 right-0 border border-white/50 m-0.5"></div>
          </div>
          CodeArena
        </div>
        <div className="flex gap-6 font-mono text-xs md:text-sm uppercase tracking-wide">
          <div className="border border-stamp-red px-2 text-stamp-red">Manage Problems</div>
          <Link href="/admin" className="hover:underline transition-colors">Back</Link>
        </div>
      </nav>

      <main className="flex-grow max-w-5xl mx-auto w-full px-6 md:px-12 py-8 relative z-10 flex flex-col">
        <h1 className="font-stamp text-4xl font-bold mb-8 tracking-tighter uppercase">CREATE PROBLEM</h1>

        <form className="w-full flex flex-col gap-6 font-mono text-sm">
          
          <div className="flex flex-col gap-2 border-b border-ink-black pb-4">
            <label className="font-bold uppercase tracking-wide">TITLE:</label>
            <input 
              type="text" 
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="&quot;Valid Parentheses&quot; or &quot;Two Sum&quot;" 
              className="bg-transparent border-none outline-none font-mono w-full text-base placeholder:text-ink-black/50"
            />
          </div>

          <div className="flex flex-col gap-2 border-b border-ink-black pb-4">
            <label className="font-bold uppercase tracking-wide">DESCRIPTION (MARKDOWN EDITOR):</label>
            <div className="flex gap-4 font-sans font-bold text-lg mb-2">
              <button type="button" className="hover:text-stamp-red">B</button>
              <button type="button" className="italic hover:text-stamp-red">I</button>
              <button type="button" className="hover:text-stamp-red">🔗</button>
              <button type="button" className="hover:text-stamp-red">&lt;&gt;</button>
              <button type="button" className="hover:text-stamp-red">Ξ</button>
              <button type="button" className="hover:text-stamp-red">H1</button>
              <button type="button" className="hover:text-stamp-red">H2</button>
            </div>
            <textarea 
              rows={4}
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="# Description\n\nGiven an array with n integers... to class ifier] a main list of thems."
              className="bg-transparent border border-ink-black outline-none p-2 font-mono w-full resize-y"
            ></textarea>
          </div>

          <div className="flex items-center gap-4 border-b border-ink-black pb-4">
            <label className="font-bold uppercase tracking-wide whitespace-nowrap">CONSTRAINTS:</label>
            <input 
              type="text" 
              value={constraints}
              onChange={e => setConstraints(e.target.value)}
              placeholder="Example data {1, 0, 1}, & constraints of data -5}" 
              className="bg-transparent border-none outline-none font-mono w-full"
            />
          </div>

          <div className="flex gap-8 border-b border-ink-black pb-4 items-center">
            <div className="flex items-center gap-2">
              <label className="font-bold uppercase tracking-wide whitespace-nowrap font-sans text-base">Time Limit (sec):</label>
              <input type="number" value={timeLimit} onChange={e => setTimeLimit(Number(e.target.value))} className="bg-transparent border-none outline-none font-sans text-3xl w-16" />
            </div>
            <div className="flex items-center gap-2">
              <label className="font-bold uppercase tracking-wide whitespace-nowrap font-sans text-base">Memory Limit (MB):</label>
              <input type="number" value={memoryLimit} onChange={e => setMemoryLimit(Number(e.target.value))} className="bg-transparent border-none outline-none font-sans text-3xl w-24" />
            </div>
          </div>

          <div className="flex flex-col gap-4 border-b border-ink-black pb-4">
            <label className="font-bold uppercase tracking-wide">TEST-CASE LIST:</label>
            
            {testCases.map((tc, idx) => (
              <div key={tc.id} className="flex flex-col md:flex-row gap-4 py-4 border-b border-ink-black/30">
                <div className="w-full md:w-1/4 font-sans text-base">{idx + 1}. Test Case</div>
                <div className="w-full md:w-3/4 flex flex-col md:flex-row gap-4">
                  <div className="w-full md:w-1/2 flex flex-col gap-1">
                    <label>Input:</label>
                    <textarea value={tc.input} onChange={e => updateTestCase(tc.id, 'input', e.target.value)} rows={3} className="bg-transparent border-none outline-none resize-none font-mono border-b border-ink-black" />
                  </div>
                  <div className="w-full md:w-1/2 flex flex-col gap-1 relative">
                    <label>Expected Output:</label>
                    <textarea value={tc.expected_output} onChange={e => updateTestCase(tc.id, 'expected_output', e.target.value)} rows={3} className="bg-transparent border-none outline-none resize-none font-mono border-b border-ink-black" />
                    <button type="button" onClick={() => removeTestCase(tc.id)} className="absolute top-0 right-0 text-xs underline">Remove Test Case</button>
                  </div>
                </div>
              </div>
            ))}

            <button type="button" onClick={addTestCase} className="mt-2 self-start text-stamp-red font-bold uppercase hover:underline">
              ADD TEST CASE
            </button>
          </div>

        </form>
      </main>

      <div className="fixed bottom-12 right-24 z-50 flex items-center gap-4">
        <button onClick={handleSave} className="bg-stamp-red text-paper font-sans px-6 py-2 text-sm border border-ink-black hover:bg-stamp-red/90 shadow-[2px_2px_0px_0px_rgba(20,24,28,1)] uppercase font-semibold">
          SAVE PROBLEM
        </button>
        <Link href="/admin" className="font-mono text-sm text-ink-black hover:underline uppercase">
          CANCEL
        </Link>
      </div>

    </div>
  );
}
