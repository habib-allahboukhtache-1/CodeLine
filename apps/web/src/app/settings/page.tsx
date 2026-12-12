"use client";

import React, { useEffect, useState } from 'react';
import { GlobalNav } from '../../components/ui/Navigation';
import { TornEdge } from '../../components/ui/TornEdge';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';

export default function SettingsPage() {
  const { user } = useAuth();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [theme, setTheme] = useState<'paper' | 'workbench'>('paper');
  const [defaultLanguage, setDefaultLanguage] = useState('python');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (user) {
      setUsername(user.username || '');
      setEmail(user.email || '');
    }
    const savedTheme = localStorage.getItem('codearena_theme');
    if (savedTheme === 'paper' || savedTheme === 'workbench') {
      setTheme(savedTheme);
    }
    const savedLang = localStorage.getItem('codearena_default_lang');
    if (savedLang) {
      setDefaultLanguage(savedLang);
    }
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    if (!user) {
      setMessage({ type: 'error', text: 'Please log in to save account settings.' });
      return;
    }

    const trimmedUsername = username.trim();
    if (trimmedUsername.length < 3) {
      setMessage({ type: 'error', text: 'Username must be at least 3 characters.' });
      return;
    }

    setSaving(true);
    try {
      if (trimmedUsername !== user.username) {
        const { error } = await supabase
          .from('profiles')
          .update({ username: trimmedUsername })
          .eq('id', user.id);

        if (error) throw error;
      }

      localStorage.setItem('codearena_theme', theme);
      localStorage.setItem('codearena_default_lang', defaultLanguage);
      setMessage({ type: 'success', text: 'Settings saved successfully.' });
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Failed to save settings.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col relative bg-[#e2e8e4] bg-graph-paper overflow-hidden text-ink-black font-sans pb-32">
      <TornEdge />

      <GlobalNav />

      <main className="flex-grow max-w-4xl mx-auto w-full px-6 md:px-12 py-8 relative z-10 flex flex-col">
        <h1 className="font-stamp text-4xl font-bold tracking-tighter uppercase mb-1">SETTINGS</h1>
        <p className="font-sans text-sm mb-12">Manage your account profile and editor preferences.</p>

        <form onSubmit={handleSave} className="w-full flex flex-col gap-8 font-mono text-base">
          
          {/* SECTION 1 */}
          <div className="flex flex-col border-b border-ink-black pb-8">
            <h2 className="font-bold uppercase tracking-wide mb-6">1. ACCOUNT INFO</h2>
            
            <div className="flex flex-col gap-6 w-full">
              <div className="flex items-center gap-4 w-full">
                <label className="w-1/3 md:w-1/4">Username:</label>
                <input 
                  type="text" 
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={user ? 'username' : 'Not logged in'}
                  className="bg-transparent border-b border-ink-black outline-none w-full md:w-3/4 pb-1"
                />
              </div>
              <div className="flex items-center gap-4 w-full">
                <label className="w-1/3 md:w-1/4">Email Address:</label>
                <input 
                  type="text" 
                  value={email}
                  readOnly
                  className="bg-transparent border-b border-ink-black/40 text-ink-black/70 outline-none w-full md:w-3/4 pb-1 cursor-not-allowed"
                />
              </div>
            </div>
          </div>

          {/* SECTION 2 */}
          <div className="flex flex-col border-b border-ink-black pb-8">
            <h2 className="font-bold uppercase tracking-wide mb-6">2: THEME</h2>
            
            <div className="flex items-center gap-4 w-full">
              <label className="w-1/3 md:w-1/4">Mode Selection:</label>
              <div className="w-full md:w-3/4 flex gap-6">
                
                <button
                  type="button"
                  onClick={() => setTheme('paper')}
                  className={`flex flex-col gap-2 cursor-pointer text-left ${theme === 'paper' ? 'opacity-100' : 'opacity-70 hover:opacity-100'}`}
                >
                  <span className="font-sans text-sm">Paper</span>
                  <div className={`w-32 h-12 bg-[#F8F9FA] rounded-[2px] shadow-sm border-2 ${theme === 'paper' ? 'border-stamp-red' : 'border-transparent'}`}></div>
                </button>

                <button
                  type="button"
                  onClick={() => setTheme('workbench')}
                  className={`flex flex-col gap-2 cursor-pointer text-left transition-opacity ${theme === 'workbench' ? 'opacity-100' : 'opacity-70 hover:opacity-100'}`}
                >
                  <span className="font-sans text-sm">Workbench</span>
                  <div className={`w-32 h-12 bg-[#1B1F1A] rounded-[2px] shadow-sm drop-shadow-md border-2 ${theme === 'workbench' ? 'border-stamp-red' : 'border-transparent'}`}></div>
                </button>

              </div>
            </div>
          </div>

          {/* SECTION 3 */}
          <div className="flex flex-col border-b border-ink-black pb-8">
            <h2 className="font-bold uppercase tracking-wide mb-6">3: DEFAULT EDITOR LANGUAGE</h2>
            
            <div className="flex items-center gap-4 w-full">
              <label className="w-1/3 md:w-1/4">Language:</label>
              <select
                value={defaultLanguage}
                onChange={(e) => setDefaultLanguage(e.target.value)}
                className="bg-transparent border-b border-ink-black outline-none w-full md:w-3/4 pb-1 font-mono"
              >
                <option value="python">Python 3</option>
                <option value="cpp">C++</option>
                <option value="java">Java</option>
                <option value="javascript">JavaScript</option>
              </select>
            </div>
          </div>

          {message && (
            <div className={`text-sm font-mono ${message.type === 'success' ? 'text-stamp-green' : 'text-stamp-red'}`}>
              {message.text}
            </div>
          )}

          <div className="mt-4">
            <button
              type="submit"
              disabled={saving}
              className="bg-stamp-red text-paper font-sans px-6 py-2 text-sm border border-ink-black hover:bg-stamp-red/90 shadow-[2px_2px_0px_0px_rgba(20,24,28,1)] uppercase font-semibold disabled:opacity-50"
            >
              {saving ? 'SAVING...' : 'SAVE CHANGES'}
            </button>
          </div>

        </form>
      </main>

    </div>
  );
}
