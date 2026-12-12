"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import { CodeLineLogo } from './CodeLineLogo';

const NAV_ITEMS = [
  { href: '/problems', label: 'Problem Set' },
  { href: '/contests', label: 'Contests' },
  { href: '/submissions', label: 'Submissions' },
  { href: '/leaderboard', label: 'Leaderboard' },
];

export function GlobalNav() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  const isHome = pathname === '/';
  const isActive = (href: string) =>
    pathname === href || (href !== '/' && pathname?.startsWith(`${href}/`));

  useEffect(() => {
    const current = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
    setTheme(current);
  }, []);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem('codeline_theme', next);
    } catch {
      // ignore storage errors
    }
  };

  if (isHome) {
    return (
      <header className="codeline-scope w-full bg-[var(--cl-bg)] text-[var(--cl-text)] border-b border-[var(--cl-border)] sticky top-0 z-50 transition-colors duration-200">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-8 min-w-0">
            <Link
              href="/"
              className="flex items-center gap-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#378ADD] rounded-md"
            >
              <CodeLineLogo className="w-8 h-8 shrink-0" />
              <span className="font-sans text-xl font-bold tracking-tight text-[var(--cl-text)]">
                CodeLine
              </span>
            </Link>

            <nav aria-label="Primary" className="hidden md:flex items-center gap-1 font-sans text-sm font-medium">
              {NAV_ITEMS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="px-3 py-2 rounded-md text-[var(--cl-muted)] hover:text-[var(--cl-text)] hover:bg-[var(--cl-surface-hover)] transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#378ADD]"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 font-sans text-sm font-medium">
            {/* Dark Mode Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-2 rounded-full border border-[var(--cl-border)] bg-[var(--cl-surface)] text-[var(--cl-text)] hover:bg-[var(--cl-surface-hover)] transition-colors cursor-pointer"
            >
              {theme === 'dark' ? (
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
                </svg>
              ) : (
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
                </svg>
              )}
            </button>

            <div className="hidden md:flex items-center gap-3">
              {user ? (
                <>
                  <Link
                    href="/dashboard"
                    className="px-3 py-1.5 rounded-md text-[var(--cl-muted)] hover:text-[var(--cl-text)] hover:bg-[var(--cl-surface-hover)] transition-colors"
                  >
                    Dashboard
                  </Link>
                  {user.role === 'ADMIN' && (
                    <Link
                      href="/admin"
                      className="px-3 py-1.5 rounded-md border border-[#D85A30]/40 text-[#D85A30] hover:bg-[#D85A30]/10 transition-colors"
                    >
                      Admin
                    </Link>
                  )}
                  <Link
                    href="/profile"
                    className="px-3 py-1.5 rounded-full border border-[var(--cl-border)] bg-[var(--cl-surface)] text-[var(--cl-text)] hover:border-[var(--cl-muted)] transition-colors"
                  >
                    {user.username}
                  </Link>
                  <button
                    type="button"
                    onClick={logout}
                    className="px-2 py-1.5 text-[var(--cl-muted)] hover:text-[var(--cl-text)] transition-colors cursor-pointer"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="px-3 py-1.5 text-[var(--cl-muted)] hover:text-[var(--cl-text)] transition-colors"
                  >
                    Sign In
                  </Link>
                  <Link
                    href="/register"
                    className="px-4 py-2 rounded-full bg-[var(--cl-cta-bg)] text-[var(--cl-cta-text)] font-medium hover:opacity-90 transition-opacity"
                  >
                    Get Started
                  </Link>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-label="Toggle navigation menu"
              className="md:hidden px-3 py-1.5 rounded-md border border-[var(--cl-border)] bg-[var(--cl-surface)] font-sans text-sm font-medium text-[var(--cl-text)]"
            >
              {menuOpen ? 'Close' : 'Menu'}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="md:hidden border-t border-[var(--cl-border)] bg-[var(--cl-bg)] px-4 py-4 space-y-3">
            <nav aria-label="Mobile" className="flex flex-col gap-1 font-sans text-sm font-medium">
              {NAV_ITEMS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="py-2.5 px-3 rounded-md text-[var(--cl-muted)] hover:text-[var(--cl-text)] hover:bg-[var(--cl-surface-hover)]"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
            <div className="pt-3 border-t border-[var(--cl-border)] flex flex-wrap items-center gap-2 font-sans text-sm">
              {user ? (
                <>
                  <Link href="/dashboard" onClick={() => setMenuOpen(false)} className="px-3 py-1.5 rounded-md border border-[var(--cl-border)] text-[var(--cl-text)]">
                    Dashboard
                  </Link>
                  <Link href="/profile" onClick={() => setMenuOpen(false)} className="px-3 py-1.5 rounded-full border border-[var(--cl-border)] bg-[var(--cl-surface)] text-[var(--cl-text)]">
                    {user.username}
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      logout();
                    }}
                    className="text-[var(--cl-muted)] hover:text-[var(--cl-text)] ml-auto px-2 py-1.5"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <>
                  <Link href="/login" onClick={() => setMenuOpen(false)} className="px-3 py-1.5 rounded-md border border-[var(--cl-border)] text-[var(--cl-text)]">
                    Sign In
                  </Link>
                  <Link href="/register" onClick={() => setMenuOpen(false)} className="px-4 py-1.5 rounded-full bg-[var(--cl-cta-bg)] text-[var(--cl-cta-text)] font-medium">
                    Get Started
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>
    );
  }

  // Existing Navbar for unredesigned routes
  return (
    <header className="w-full border-b-2 border-ink-black py-4 px-6 md:px-12 flex justify-between items-center bg-paper/95 sticky top-0 z-50 text-ink-black">
      <div className="flex items-baseline gap-8">
        <Link href="/" className="font-stamp text-2xl font-bold text-ink-black tracking-tight">
          CodeLine
        </Link>
        <nav aria-label="Primary" className="hidden md:flex gap-6 font-sans text-sm font-medium">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`text-ink-black hover:underline decoration-2 underline-offset-4 ${
                isActive(item.href) ? 'underline decoration-stamp-red font-semibold' : ''
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="flex items-center gap-4 font-sans text-sm font-medium">
        {user ? (
          <>
            <Link href="/dashboard" className="text-ink-black hover:underline decoration-2 underline-offset-4">
              Dashboard
            </Link>
            <Link href="/profile" className="text-ink-black hover:underline decoration-2 underline-offset-4 font-mono">
              {user.username}
            </Link>
            <button
              type="button"
              onClick={logout}
              className="text-ink-muted hover:text-stamp-red transition-colors cursor-pointer"
            >
              Sign Out
            </button>
          </>
        ) : (
          <Link href="/login" className="text-ink-black hover:underline decoration-2 underline-offset-4">
            Sign In
          </Link>
        )}
      </div>
    </header>
  );
}

export function Footer() {
  const pathname = usePathname();
  const isHome = pathname === '/';

  if (isHome) {
    return (
      <footer className="codeline-scope w-full border-t border-[var(--cl-border)] bg-[var(--cl-bg)] text-[var(--cl-muted)] mt-auto transition-colors duration-200">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-sm font-sans">
          <div className="flex items-center gap-2.5">
            <CodeLineLogo className="w-5 h-5" />
            <span className="font-semibold text-[var(--cl-text)]">CodeLine</span>
            <span>·</span>
            <span>© 2026</span>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap gap-6">
            <Link href="/problems" className="hover:text-[var(--cl-text)] transition-colors">
              Problem Set
            </Link>
            <Link href="/contests" className="hover:text-[var(--cl-text)] transition-colors">
              Contests
            </Link>
            <Link href="/leaderboard" className="hover:text-[var(--cl-text)] transition-colors">
              Leaderboard
            </Link>
            <Link href="/submissions" className="hover:text-[var(--cl-text)] transition-colors">
              Submissions
            </Link>
          </nav>
        </div>
      </footer>
    );
  }

  return (
    <footer className="w-full border-t border-ink-black/25 py-6 px-6 md:px-12 mt-auto bg-paper text-ink-muted">
      <div className="flex justify-between items-center text-sm font-sans">
        <div>CodeLine · © 2026</div>
        <div className="flex gap-4">
          <Link href="/problems" className="hover:text-ink-black transition-colors">Problems</Link>
          <Link href="/contests" className="hover:text-ink-black transition-colors">Contests</Link>
        </div>
      </div>
    </footer>
  );
}
