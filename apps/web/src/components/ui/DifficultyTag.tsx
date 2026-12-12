import React from 'react';

type Difficulty = 'Easy' | 'Medium' | 'Hard';

interface DifficultyTagProps {
  difficulty: Difficulty;
  variant?: 'desk' | 'arena';
  className?: string;
}

export function DifficultyTag({
  difficulty,
  variant = 'desk',
  className = '',
}: DifficultyTagProps) {
  if (variant === 'arena') {
    const arenaMap: Record<Difficulty, { bar: string; text: string; border: string }> = {
      Easy: {
        bar: 'bg-verdict-green',
        text: 'text-verdict-green',
        border: 'border-verdict-green/40 bg-verdict-green/10',
      },
      Medium: {
        bar: 'bg-verdict-amber',
        text: 'text-verdict-amber',
        border: 'border-verdict-amber/40 bg-verdict-amber/10',
      },
      Hard: {
        bar: 'bg-verdict-red',
        text: 'text-verdict-red',
        border: 'border-verdict-red/40 bg-verdict-red/10',
      },
    };
    const styles = arenaMap[difficulty] ?? arenaMap.Easy;

    return (
      <span
        className={`inline-flex items-center gap-1.5 px-2 py-0.5 border font-mono text-[11px] font-semibold uppercase tracking-wider ${styles.border} ${styles.text} ${className}`}
      >
        <span className={`w-1.5 h-3 ${styles.bar}`} aria-hidden="true" />
        <span>{difficulty}</span>
      </span>
    );
  }

  const deskMap: Record<Difficulty, string> = {
    Easy: 'bg-stamp-green',
    Medium: 'bg-stamp-amber',
    Hard: 'bg-stamp-red',
  };

  return (
    <div className={`inline-flex items-center gap-1.5 font-sans text-sm font-medium text-ink-black ${className}`}>
      <span className={`w-2.5 h-2.5 rounded-full ${deskMap[difficulty] ?? deskMap.Easy}`} aria-hidden="true" />
      <span>{difficulty}</span>
    </div>
  );
}
