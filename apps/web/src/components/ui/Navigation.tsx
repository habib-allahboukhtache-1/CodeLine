"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import { CodeLineLogo } from './CodeLineLogo';

const NAV_ITEMS = [
  { href: '/problems', label: 'Problems' },
  { href: '/contests', label: 'Contests' },
  { href: '/submissions', label: 'Submissions' },
  { href: '/leaderboard', label: 'Leaderboard' },
];

export function GlassBackdrop() {
  return (
    <div aria-hidden="true" className="fixed inset-0 overflow-hidden pointer-events-none z-0">
      <div
        className="glass-orb w-[44vw] h-[44vw] -top-[14vw] -left-[8vw]"
        style={{ background: '#4f9dff' }}
      />
      <div
        className="glass-orb w-[42vw] h-[42vw] -bottom-[18vw] -right-[10vw]"
        style={{ background: '#ff7a4d' }}
      />
    </div>
  );
}

export function GlobalNav() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const isHome = pathname === '/';
  const isActive = (href: string) =>
    pathname === href || (href !== '/' && pathname?.startsWith(`${href}/`));

  return (
    <header
      className={
        isHome
          ? 'fixed top-0 left-0 right-0 z-30'
          : 'sticky top-3.5 z-30 px-4'
      }
      style={
        isHome
          ? { background: 'linear-gradient(#f4f5fb, transparent)' }
          : undefined
      }
    >
      <div
        className={
          isHome
            ? 'w-full px-[5vw] py-4 flex items-center justify-between gap-4'
            : 'max-w-[1140px] mx-auto glass-panel px-4 py-2.5 flex items-center justify-between gap-4'
        }
      >
        <div className="flex items-center gap-4 sm:gap-6 min-w-0">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-[#12142b] font-bold text-lg sm:text-xl tracking-tight shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4f9dff] rounded-full"
          >
            <CodeLineLogo className="w-7 h-7 sm:w-8 sm:h-8 shrink-0" />
            <span>CodeLine</span>
          </Link>

          <nav aria-label="Primary" className="hidden md:flex items-center gap-1 text-sm font-medium">
            {isHome && (
              <Link
                href="/"
                className="px-3 py-1.5 rounded-full bg-white/85 text-[#12142b] shadow-[inset_0_0_0_1px_rgba(30,35,90,0.13)]"
              >
                Universe
              </Link>
            )}
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3 py-1.5 rounded-full transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-white/90 text-[#12142b] shadow-[inset_0_0_0_1px_rgba(30,35,90,0.13)]'
                      : 'text-[#565d7d] hover:text-[#12142b] hover:bg-white/60'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2 text-sm font-medium">
          <div className="hidden md:flex items-center gap-2">
            {user ? (
              <>
                <Link
                  href="/dashboard"
                  className={`px-3 py-1.5 rounded-full transition-colors ${
                    isActive('/dashboard')
                      ? 'bg-white/90 text-[#12142b] shadow-[inset_0_0_0_1px_rgba(30,35,90,0.13)]'
                      : 'text-[#565d7d] hover:text-[#12142b] hover:bg-white/60'
                  }`}
                >
                  Dashboard
                </Link>
                {user.role === 'ADMIN' && (
                  <Link
                    href="/admin"
                    className="px-3 py-1.5 rounded-full text-[#ff7a4d] hover:bg-white/70 transition-colors"
                  >
                    Admin
                  </Link>
                )}
                <Link
                  href="/profile"
                  className="px-3.5 py-1.5 rounded-full bg-white/90 border border-[#1e235a]/12 text-[#12142b] hover:border-[#4f9dff] transition-colors"
                >
                  {user.username}
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  className="px-3 py-1.5 rounded-full text-[#565d7d] hover:text-[#12142b] transition-colors cursor-pointer"
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="px-3 py-1.5 rounded-full text-[#565d7d] hover:text-[#12142b] hover:bg-white/60 transition-colors"
                >
                  Sign in
                </Link>
                <Link
                  href="/register"
                  className="px-4 py-1.5 rounded-full bg-[#12142b] text-[#f4f5fb] font-semibold hover:opacity-90 transition-opacity"
                >
                  Register
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-label="Toggle navigation menu"
            className="md:hidden px-3 py-1.5 rounded-full bg-white/85 border border-[#1e235a]/13 text-[#12142b] text-sm"
          >
            {menuOpen ? 'Close' : 'Menu'}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="md:hidden max-w-[1140px] mx-auto mt-2 p-4 glass-panel space-y-2 text-sm">
          <nav aria-label="Mobile" className="flex flex-col gap-1">
            <Link
              href="/"
              onClick={() => setMenuOpen(false)}
              className="px-3 py-2 rounded-xl text-[#12142b] hover:bg-white/70"
            >
              Universe
            </Link>
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="px-3 py-2 rounded-xl text-[#12142b] hover:bg-white/70"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="pt-2 border-t border-[#1e235a]/10 flex flex-wrap gap-2">
            {user ? (
              <>
                <Link href="/dashboard" onClick={() => setMenuOpen(false)} className="px-3 py-1.5 rounded-full bg-white/80 border border-[#1e235a]/12 text-[#12142b]">
                  Dashboard
                </Link>
                <Link href="/profile" onClick={() => setMenuOpen(false)} className="px-3 py-1.5 rounded-full bg-white/80 border border-[#1e235a]/12 text-[#12142b]">
                  {user.username}
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    logout();
                  }}
                  className="px-3 py-1.5 text-[#565d7d] ml-auto"
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link href="/login" onClick={() => setMenuOpen(false)} className="px-3 py-1.5 rounded-full bg-white/80 border border-[#1e235a]/12 text-[#12142b]">
                  Sign in
                </Link>
                <Link href="/register" onClick={() => setMenuOpen(false)} className="px-4 py-1.5 rounded-full bg-[#12142b] text-[#f4f5fb] font-semibold">
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

export function Footer() {
  return (
    <footer className="relative z-10 w-full border-t border-[#1e235a]/12 bg-[#f4f5fb]/80 text-[#565d7d] py-7 px-6 mt-auto">
      <div className="max-w-[1140px] mx-auto flex flex-col sm:flex-row justify-between items-center gap-3 text-sm">
        <div className="flex items-center gap-2">
          <CodeLineLogo className="w-5 h-5" />
          <span className="font-semibold text-[#12142b]">CodeLine</span>
          <span>· © 2026</span>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-5">
          <Link href="/problems" className="hover:text-[#12142b] transition-colors">Problems</Link>
          <Link href="/contests" className="hover:text-[#12142b] transition-colors">Contests</Link>
          <Link href="/submissions" className="hover:text-[#12142b] transition-colors">Submissions</Link>
          <Link href="/leaderboard" className="hover:text-[#12142b] transition-colors">Leaderboard</Link>
        </nav>
      </div>
    </footer>
  );
}
