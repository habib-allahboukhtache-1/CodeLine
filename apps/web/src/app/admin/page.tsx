"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { TornEdge } from '../../components/ui/TornEdge';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import type { Role } from '../../lib/types';

interface AdminUser {
  id: string;
  rank: number;
  username: string;
  solved: number;
  role: Role;
}

interface AdminContest {
  id: string;
  title: string;
  problems: number;
  duration: string;
  status: string;
  liveTime?: string;
}

export default function AdminDashboardPage() {
  const { user, loading } = useAuth();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [contests, setContests] = useState<AdminContest[]>([]);
  const [roleError, setRoleError] = useState<string | null>(null);

  useEffect(() => {
    if (!user || user.role !== 'ADMIN') return;
    async function fetchData() {
      const { data: profiles } = await supabase.from('profiles').select('*');
      if (profiles) {
        setUsers(profiles.map((p, idx) => ({
          id: p.id,
          rank: idx + 1,
          username: p.username,
          solved: 0,
          role: p.role
        })));
      }

      const { data: ct } = await supabase.from('contests').select('*');
      if (ct) {
        setContests(ct.map(c => ({
          id: c.id,
          title: c.title,
          problems: 0,
          duration: `${Math.floor(c.duration_minutes / 60)}h ${c.duration_minutes % 60}m`,
          status: 'Upcoming'
        })));
      }
    }
    fetchData();
  }, [user]);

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

  const handleRoleChange = async (userId: string, currentRole: string) => {
    const newRole = currentRole === 'USER' ? 'ADMIN' : 'USER';
    setRoleError(null);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      setRoleError('Not signed in.');
      return;
    }
    const resp = await fetch('/api/admin/role', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ userId, role: newRole }),
    });
    const payload = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      setRoleError(payload.error || 'Failed to change role.');
      return;
    }
    setUsers(users.map(u => u.id === userId ? { ...u, role: newRole } : u));
  };

  return (
    <div className="min-h-screen flex flex-col relative bg-[#e2e8e4] bg-graph-paper overflow-hidden text-ink-black font-sans pb-32">
      <TornEdge />

      {/* Admin Nav */}
      <nav className="flex justify-between items-center px-6 py-6 max-w-6xl mx-auto w-full z-10">
        <div className="font-stamp text-xl font-bold flex items-center gap-2">
          {/* Mock logo box */}
          <div className="w-6 h-6 border-2 border-ink-black flex items-center justify-center relative">
            <div className="absolute top-0 bottom-0 left-0 right-0 border border-white/50 m-0.5"></div>
          </div>
          CodeArena
        </div>
        <div className="flex gap-6 font-mono text-xs md:text-sm uppercase tracking-wide">
          <Link href="/admin/problems/new" className="hover:underline hover:text-stamp-red transition-colors">Manage Problems</Link>
          <div className="border border-stamp-red px-2 text-stamp-red">Admin Dashboard</div>
          <Link href="/admin/users" className="hover:underline hover:text-stamp-red transition-colors">Manage Users</Link>
          <Link href="/admin/contests" className="hover:underline hover:text-stamp-red transition-colors">Manage Contests</Link>
          <Link href="/dashboard" className="hover:underline transition-colors">Back</Link>
        </div>
      </nav>

      <main className="flex-grow max-w-5xl mx-auto w-full px-6 md:px-12 py-8 relative z-10 flex flex-col">
        <h1 className="font-stamp text-4xl font-bold mb-12 tracking-tighter">ADMIN DASHBOARD.</h1>

        {/* USER MANAGEMENT SECTION */}
        <section className="mb-16">
          <h2 className="font-stamp text-2xl font-bold mb-4">USER MANAGEMENT</h2>
          <div className="w-full font-mono text-lg overflow-x-auto">
            <table className="w-full text-left border-collapse border-y border-ink-black min-w-[600px]">
              <thead>
                <tr className="border-b-2 border-ink-black text-sm">
                  <th className="py-2 px-2 w-16">Rank</th>
                  <th className="py-2 px-2">Username</th>
                  <th className="py-2 px-2 w-40">Solved Count</th>
                  <th className="py-2 px-2 w-40">Role</th>
                  <th className="py-2 px-2 w-48">Actions</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {users.map((u) => (
                  <tr key={u.id} className="border-b border-ink-black/50 hover:bg-black/5">
                    <td className="py-3 px-2">{u.rank}</td>
                    <td className="py-3 px-2">{u.username}</td>
                    <td className="py-3 px-2">{u.solved}</td>
                    <td className="py-3 px-2">{u.role}</td>
                    <td className="py-3 px-2 text-stamp-red flex gap-2">
                      <button onClick={() => handleRoleChange(u.id, u.role)} className="hover:underline">[{u.role === 'USER' ? 'promote' : 'demote'}]</button>
                      <button className="hover:underline">[edit]</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {roleError && (
            <p className="mt-2 text-sm text-stamp-red font-mono">Role change failed: {roleError}</p>
          )}
          <button className="mt-4 text-stamp-red font-mono text-sm uppercase font-bold hover:underline">
            ADD NEW USER
          </button>
        </section>

        {/* CONTEST MANAGEMENT SECTION */}
        <section className="mb-12">
          <h2 className="font-stamp text-2xl font-bold mb-4">CONTEST MANAGEMENT</h2>
          <div className="w-full font-mono text-lg overflow-x-auto">
            <table className="w-full text-left border-collapse border-y border-ink-black min-w-[700px]">
              <thead>
                <tr className="border-b-2 border-ink-black text-sm">
                  <th className="py-2 px-2">Title</th>
                  <th className="py-2 px-2 w-40">Problem Count</th>
                  <th className="py-2 px-2 w-32">Duration</th>
                  <th className="py-2 px-2 w-32">Status</th>
                  <th className="py-2 px-2 w-56">Actions</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {contests.map((c, i) => (
                  <tr key={i} className="border-b border-ink-black/50 hover:bg-black/5">
                    <td className="py-3 px-2">{c.title}</td>
                    <td className="py-3 px-2">{c.problems}</td>
                    <td className="py-3 px-2">{c.duration}</td>
                    <td className="py-3 px-2">{c.status}</td>
                    <td className="py-3 px-2 text-stamp-red flex flex-col gap-1 text-xs">
                      <div className="flex gap-2">
                        <button className="hover:underline">edit contest</button>
                        <span>|</span>
                        <button className="hover:underline">{c.status === 'Ongoing' ? 'view results' : 'duplicate'}</button>
                      </div>
                      {c.liveTime && <div className="text-ink-black">{c.liveTime}</div>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button className="mt-4 text-stamp-red font-mono text-sm uppercase font-bold hover:underline">
            ADD NEW CONTEST
          </button>
        </section>
      </main>

      {/* Floating Action Buttons */}
      <div className="fixed bottom-12 right-24 z-50 flex items-center gap-4">
        <button className="bg-stamp-red text-paper font-sans px-6 py-2 text-sm border border-ink-black hover:bg-stamp-red/90 shadow-[2px_2px_0px_0px_rgba(20,24,28,1)] uppercase font-semibold">
          SAVE CHANGES
        </button>
        <button className="font-mono text-sm text-ink-black hover:underline uppercase">
          CANCEL
        </button>
      </div>

    </div>
  );
}
