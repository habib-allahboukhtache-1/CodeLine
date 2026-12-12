import React from 'react';

type Difficulty = 'Easy' | 'Medium' | 'Hard';

interface DifficultyTagProps {
  difficulty: Difficulty;
  className?: string;
}

export function DifficultyTag({ difficulty, className = '' }: DifficultyTagProps) {
  const styleMap: Record<Difficulty, string> = {
    Easy: 'text-[#1c8f60] border-[#2fbf82]/50 bg-[#2fbf82]/10',
    Medium: 'text-[#a36f09] border-[#d89b1d]/50 bg-[#d89b1d]/10',
    Hard: 'text-[#c94145] border-[#f0686b]/50 bg-[#f0686b]/10',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-xs font-semibold whitespace-nowrap ${
        styleMap[difficulty] ?? styleMap.Easy
      } ${className}`}
    >
      {difficulty}
    </span>
  );
}
