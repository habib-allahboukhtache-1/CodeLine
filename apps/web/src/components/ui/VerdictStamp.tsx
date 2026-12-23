import React from 'react';

export type VerdictType =
  | 'ACCEPTED'
  | 'COMPLETED'
  | 'WRONG_ANSWER'
  | 'TIME_LIMIT_EXCEEDED'
  | 'MEMORY_LIMIT_EXCEEDED'
  | 'RUNTIME_ERROR'
  | 'COMPILE_ERROR'
  | 'PENDING';

interface VerdictStampProps {
  verdict: VerdictType;
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'hero';
  animate?: boolean;
}

export function VerdictStamp({
  verdict,
  className = '',
  size = 'md',
  animate = false,
}: VerdictStampProps) {
  const isGood = verdict === 'ACCEPTED' || verdict === 'COMPLETED';
  const isPending = verdict === 'PENDING';

  let colorClass = 'text-stamp-red border-stamp-red';
  let ringClass = 'border-stamp-red/40';
  if (isGood) {
    colorClass = 'text-stamp-green border-stamp-green';
    ringClass = 'border-stamp-green/40';
  }
  if (isPending) {
    colorClass = 'text-stamp-amber border-stamp-amber';
    ringClass = 'border-stamp-amber/40';
  }

  const sizeClasses = {
    sm: 'px-2.5 py-0.5 text-[10px] sm:text-xs border-2',
    md: 'px-4 py-1 text-lg sm:text-xl border-[3px]',
    lg: 'px-5 py-1.5 text-2xl sm:text-3xl border-4',
    hero: 'px-6 py-2 sm:px-10 sm:py-4 text-3xl sm:text-5xl border-[5px]',
  };

  const rotation = animate ? '' : isGood ? '-rotate-3' : 'rotate-2';
  const text = verdict.replace(/_/g, ' ');

  return (
    <div className={`relative inline-block select-none ${rotation} ${animate ? 'animate-stamp-slam' : ''} ${className}`}>
      {animate && (
        <span
          aria-hidden="true"
          className={`absolute inset-0 border-2 ${ringClass} animate-ink-spread pointer-events-none`}
        />
      )}
      <div
        className={`font-stamp font-bold tracking-widest uppercase border-double bg-paper-card/95 ${colorClass} ${sizeClasses[size]} shadow-[2px_2px_0_0_rgba(22,24,29,0.25)]`}
      >
        {text}
      </div>
    </div>
  );
}
