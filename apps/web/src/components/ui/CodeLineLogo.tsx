import React from 'react';

interface CodeLineLogoProps {
  className?: string;
}

export function CodeLineLogo({ className = 'w-8 h-8' }: CodeLineLogoProps) {
  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      strokeWidth="12"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path stroke="#4f9dff" d="M91.1 28.9A44 44 0 1 0 91.1 91.1" />
      <path stroke="#ff7a4d" d="M52 38V76H92" />
      <circle cx="92" cy="76" r="8" fill="#ffffff" stroke="#ff7a4d" strokeWidth="5" />
    </svg>
  );
}
