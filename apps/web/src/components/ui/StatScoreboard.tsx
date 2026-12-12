import React from 'react';

interface Stat {
  label: string;
  value: string;
}

interface StatScoreboardProps {
  stats: Stat[];
}

export function StatScoreboard({ stats }: StatScoreboardProps) {
  return (
    <div className="flex flex-col sm:flex-row border-y border-ink-black sm:divide-x divide-y sm:divide-y-0 divide-ink-black">
      {stats.map((stat, idx) => (
        <div key={idx} className="flex-1 flex flex-col items-start justify-center py-6 px-4 md:px-8 bg-paper">
          <span className="font-mono text-5xl md:text-[5rem] leading-none font-medium text-ink-black tracking-tighter mb-2">
            {stat.value}
          </span>
          <span className="font-sans text-lg text-ink-black tracking-wide">
            {stat.label}
          </span>
        </div>
      ))}
    </div>
  );
}
