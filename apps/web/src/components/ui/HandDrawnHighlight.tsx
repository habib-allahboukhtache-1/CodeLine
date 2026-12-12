import React from 'react';

interface HandDrawnHighlightProps {
  children: React.ReactNode;
  active?: boolean;
  type?: 'circle' | 'box';
  className?: string;
}

export function HandDrawnHighlight({ children, active = false, type = 'circle', className = '' }: HandDrawnHighlightProps) {
  if (!active) {
    return <span className={`inline-block ${className}`}>{children}</span>;
  }

  // Pure CSS approximation of a hand-drawn circle/box using slight rotations and irregular border radius
  const shapeClasses = type === 'circle' 
    ? 'border-stamp-red border-2 rounded-[50%_60%_50%_40%/40%_50%_60%_50%] -rotate-2 px-2 py-0.5 -mx-2 -my-0.5' 
    : 'border-stamp-red border-2 rounded-[3px_5px_2px_4px] rotate-1 px-1.5 py-0.5 -mx-1.5 -my-0.5';

  return (
    <span className="relative inline-block">
      <span className={`absolute inset-0 ${shapeClasses} pointer-events-none opacity-80`} aria-hidden="true" />
      <span className={`relative z-10 ${className}`}>{children}</span>
    </span>
  );
}
