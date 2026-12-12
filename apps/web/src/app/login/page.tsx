"use client";

import { useState } from 'react';
import Link from 'next/link';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabase';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    try {
      const { error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      
      if (authError) throw authError;
      
      router.push('/dashboard');
    } catch (err: any) {
      setError(err.message);
    }
  };

  const currentDate = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).toUpperCase();

  return (
    <div className="min-h-screen relative flex bg-[#e8e9e4]">
      
      {/* Background split: graph paper left, dark desk right */}
      <div className="absolute inset-0 flex z-0 pointer-events-none">
        <div className="w-[60%] h-full bg-graph-paper"></div>
        <div className="w-[40%] h-full bg-[#111111] shadow-2xl relative overflow-hidden">
          {/* Simulated stack of graded papers */}
          <div className="absolute right-[-10%] bottom-[-20%] w-[120%] h-[120%] -rotate-12 bg-white shadow-[0_0_20px_rgba(0,0,0,0.5)] border border-gray-300">
            {/* Lined paper pattern */}
            <div className="w-full h-full" style={{ backgroundImage: 'linear-gradient(transparent 95%, #cbd5e1 95%)', backgroundSize: '100% 2rem', paddingTop: '4rem' }}>
              <div className="w-[2px] h-full bg-red-400 opacity-50 absolute left-12 top-0"></div>
              
              {/* Graded circles */}
              <div className="absolute right-32 top-32 w-16 h-16 rounded-full border-4 border-stamp-red flex items-center justify-center text-stamp-red font-stamp text-4xl -rotate-12 mix-blend-multiply opacity-80">A</div>
              <div className="absolute right-40 top-64 w-16 h-16 rounded-full border-4 border-stamp-red flex items-center justify-center text-stamp-red font-stamp text-4xl rotate-6 mix-blend-multiply opacity-80">C</div>
            </div>
            {/* Fake pages underneath */}
            <div className="absolute inset-0 bg-white shadow-lg rotate-2 translate-x-2 translate-y-2 -z-10 border border-gray-300"></div>
            <div className="absolute inset-0 bg-white shadow-lg -rotate-1 translate-x-4 translate-y-4 -z-20 border border-gray-300"></div>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="w-full max-w-7xl mx-auto flex z-10">
        
        {/* Left Form Area */}
        <div className="w-full md:w-[60%] p-12 lg:p-24 flex flex-col justify-center min-h-screen">
          <div className="mb-12 text-ink-black font-mono text-sm tracking-widest uppercase">
            {currentDate}. Daily Problems Solved: 14 / 21.
          </div>
          
          <div className="bg-[#f4f5f0] p-12 shadow-2xl border border-gray-200 relative max-w-xl">
            <h1 className="font-stamp text-5xl font-bold text-ink-black mb-4 uppercase tracking-tight">Sign In</h1>
            <h2 className="font-sans text-sm tracking-[0.2em] font-bold text-ink-black mb-12 uppercase flex items-center gap-2">
              CODEARENA / THE JUDGE'S DESK <span className="w-2 h-2 rounded-full bg-ink-black inline-block"></span>
            </h2>
            
            <form onSubmit={handleSubmit} className="space-y-8 flex flex-col items-start">
              <div className="w-full flex items-center gap-4">
                <span className="w-28 font-sans text-lg font-medium text-ink-black">Username:</span>
                <div className="flex-grow">
                  <Input 
                    type="text"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>
              
              <div className="w-full flex items-center gap-4">
                <span className="w-28 font-sans text-lg font-medium text-ink-black">Password:</span>
                <div className="flex-grow relative">
                  <Input 
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    error={error}
                    required
                  />
                </div>
              </div>
              
              <Link href="#" className="font-sans text-lg text-ink-black hover:underline underline-offset-4 mt-2">
                Forgot Password?
              </Link>
              
              <div className="mt-8 flex flex-col gap-6 items-start">
                <Button type="submit" variant="primary">Sign In</Button>
                
                <div className="font-sans text-lg text-ink-black">
                  Don't have an account? <Link href="/register" className="hover:underline underline-offset-4 decoration-2">Register</Link>
                </div>
              </div>
            </form>
          </div>
        </div>
        
      </div>
    </div>
  );
}
