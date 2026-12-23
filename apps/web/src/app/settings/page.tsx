"use client";

import React, { useEffect, useState } from 'react';
import { GlobalNav, Footer, GlassBackdrop } from '../../components/ui/Navigation';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';

export default function SettingsPage() {
  const { user } = useAuth();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [defaultLanguage, setDefaultLanguage] = useState('python');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (user) {
      setUsername(user.username || '');
      setEmail(user.email || '');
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
      setMessage({ type: 'error', text: 'Please sign in to save account settings.' });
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

      localStorage.setItem('codearena_default_lang', defaultLanguage);
      setMessage({ type: 'success', text: 'Settings saved successfully.' });
    } catch (err) {
      setMessage({ type: 'error', text: err instanceof Error ? err.message : 'Failed to save settings.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col relative bg-[#f4f5fb] text-[#12142b]">
      <GlassBackdrop />
      <GlobalNav />

      <main className="relative z-10 flex-grow w-full max-w-[760px] mx-auto px-4 py-9 animate-glass-up">
        <div className="mb-6">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">Settings</h1>
          <p className="text-[#565d7d] mt-1">Manage your account profile and default editor language.</p>
        </div>

        <form onSubmit={handleSave} className="glass-panel p-6 sm:p-8 space-y-6">
          <div className="space-y-4">
            <h2 className="text-base font-bold">Account Info</h2>

            <label className="block text-sm font-semibold">
              Username
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={user ? 'username' : 'Not signed in'}
                className="mt-1.5 w-full px-3.5 py-2.5 rounded-[13px] bg-white/85 border border-[#1e235a]/14 text-sm font-normal text-[#12142b] focus:outline-none focus:ring-2 focus:ring-[#4f9dff]"
              />
            </label>

            <label className="block text-sm font-semibold">
              Email Address
              <input
                type="text"
                value={email}
                readOnly
                className="mt-1.5 w-full px-3.5 py-2.5 rounded-[13px] bg-white/50 border border-[#1e235a]/10 text-sm font-normal text-[#565d7d] cursor-not-allowed"
              />
            </label>
          </div>

          <div className="space-y-3 pt-4 border-t border-[#1e235a]/10">
            <h2 className="text-base font-bold">Default Editor Language</h2>
            <select
              value={defaultLanguage}
              onChange={(e) => setDefaultLanguage(e.target.value)}
              aria-label="Default editor language"
              className="w-full px-3.5 py-2.5 rounded-[13px] bg-white/85 border border-[#1e235a]/14 text-sm text-[#12142b] focus:outline-none focus:ring-2 focus:ring-[#4f9dff]"
            >
              <option value="python">Python 3</option>
              <option value="cpp">C++</option>
              <option value="java">Java</option>
              <option value="javascript">JavaScript</option>
            </select>
          </div>

          {message && (
            <div
              className={`p-3 rounded-xl border text-xs font-medium ${
                message.type === 'success'
                  ? 'bg-[#2fbf82]/12 border-[#2fbf82]/40 text-[#1c8f60]'
                  : 'bg-[#f0686b]/12 border-[#f0686b]/40 text-[#c94145]'
              }`}
            >
              {message.text}
            </div>
          )}

          <div>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-[14px] bg-[#12142b] text-[#f4f5fb] text-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </form>
      </main>

      <Footer />
    </div>
  );
}
