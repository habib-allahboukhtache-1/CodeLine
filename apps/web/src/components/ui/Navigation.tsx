"use client";

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import { CodeLineLogo } from './CodeLineLogo';

const BASE_NAV_ITEMS = [
  { href: '/', label: 'Home' },
  { href: '/problems', label: 'Problems' },
  { href: '/contests', label: 'Contests' },
  { href: '/submissions', label: 'Submissions' },
  { href: '/leaderboard', label: 'Leaderboard' },
];

export function GlassBackdrop() {
  return (
    <div aria-hidden="true" className="fixed inset-0 overflow-hidden pointer-events-none z-0">
      <div
        className="glass-orb w-[44vw] h-[44vw] -top-[12vw] -left-[8vw]"
        style={{ background: '#4f9dff' }}
      />
      <div
        className="glass-orb w-[36vw] h-[36vw] top-[30vh] left-[34vw]"
        style={{ background: '#8b5cf6', opacity: 0.14, animationDelay: '-9s' }}
      />
      <div
        className="glass-orb w-[42vw] h-[42vw] -bottom-[16vw] -right-[10vw]"
        style={{ background: '#ff7a4d', animationDelay: '-15s' }}
      />
    </div>
  );
}

export function GlobalNav() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const navRef = useRef<HTMLElement | null>(null);
  const linkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const [pill, setPill] = useState<{ left: number; width: number; opacity: number }>({
    left: 0,
    width: 0,
    opacity: 0,
  });

  const isSignedIn = Boolean(user);
  const navItems = useMemo(
    () =>
      isSignedIn
        ? [...BASE_NAV_ITEMS, { href: '/dashboard', label: 'Dashboard' }]
        : BASE_NAV_ITEMS,
    [isSignedIn]
  );

  const isActive = useCallback(
    (href: string) => {
      if (href === '/') return pathname === '/';
      return pathname === href || pathname?.startsWith(`${href}/`);
    },
    [pathname]
  );

  const updatePill = useCallback(() => {
    const activeItem = navItems.find((item) => isActive(item.href));
    if (!activeItem || !navRef.current) {
      setPill((p) => (p.opacity === 0 ? p : { ...p, opacity: 0 }));
      return;
    }
    const el = linkRefs.current[activeItem.href];
    if (!el) {
      setPill((p) => (p.opacity === 0 ? p : { ...p, opacity: 0 }));
      return;
    }
    const next = {
      left: el.offsetLeft,
      width: el.offsetWidth,
      opacity: 1,
    };
    setPill((p) =>
      p.left === next.left && p.width === next.width && p.opacity === next.opacity ? p : next
    );
  }, [navItems, isActive]);

  useLayoutEffect(() => {
    updatePill();
  }, [updatePill]);

  useEffect(() => {
    window.addEventListener('resize', updatePill);
    return () => window.removeEventListener('resize', updatePill);
  }, [updatePill]);

  return (
    <header className="sticky top-3.5 z-30 px-4">
      <div className="max-w-[1140px] mx-auto bg-white/75 backdrop-blur-2xl border border-[#1e235a]/12 border-t-white/95 shadow-[0_14px_40px_rgba(79,157,255,0.12),0_4px_16px_rgba(18,20,43,0.06)] rounded-[22px] px-4 py-2.5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4 sm:gap-6 min-w-0">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-[#12142b] font-bold text-lg sm:text-xl tracking-tight shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4f9dff] rounded-full"
          >
            <CodeLineLogo className="w-7 h-7 sm:w-8 sm:h-8 shrink-0" />
            <span>CodeLine</span>
          </Link>

          <nav
            ref={navRef}
            aria-label="Primary"
            className="relative hidden md:flex items-center gap-1 text-sm font-medium"
          >
            {/* Sliding Active Pill */}
            <span
              aria-hidden="true"
              className="absolute top-0 bottom-0 rounded-full bg-white/95 shadow-[0_2px_10px_rgba(18,20,43,0.08),inset_0_0_0_1px_rgba(30,35,90,0.1)] transition-all duration-200 ease-out pointer-events-none"
              style={{
                left: pill.left,
                width: pill.width,
                opacity: pill.opacity,
              }}
            />

            {navItems.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  ref={(el) => {
                    linkRefs.current[item.href] = el;
                  }}
                  className={`relative z-[1] px-3 py-1.5 rounded-full transition-colors whitespace-nowrap ${
                    active ? 'text-[#12142b] font-semibold' : 'text-[#565d7d] hover:text-[#12142b]'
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
                {user.role === 'ADMIN' && (
                  <Link
                    href="/admin"
                    className="px-3 py-1.5 rounded-full text-[#ff7a4d] hover:bg-white/70 transition-colors"
                  >
                    Admin
                  </Link>
                )}
                <button
                  type="button"
                  onClick={logout}
                  className="px-3.5 py-1.5 rounded-full bg-white/80 border border-[#1e235a]/12 text-[#565d7d] hover:text-[#12142b] transition-colors cursor-pointer"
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
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className={`px-3 py-2 rounded-xl ${
                  isActive(item.href)
                    ? 'bg-white/90 font-semibold text-[#12142b]'
                    : 'text-[#12142b] hover:bg-white/70'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="pt-2 border-t border-[#1e235a]/10 flex flex-wrap gap-2">
            {user ? (
              <>
                {user.role === 'ADMIN' && (
                  <Link href="/admin" onClick={() => setMenuOpen(false)} className="px-3 py-1.5 rounded-full bg-white/80 border border-[#1e235a]/12 text-[#ff7a4d]">
                    Admin
                  </Link>
                )}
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
    <footer className="relative z-10 w-full border-t border-[#1e235a]/12 bg-white/60 backdrop-blur-md text-[#565d7d] py-7 px-6 mt-auto">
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
