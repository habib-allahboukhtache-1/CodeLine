import React from 'react';

export function TornEdge() {
  return (
    <>
      {/* Ink Splatter Effects for the Torn Edge (Pure CSS) */}
      <div className="fixed top-32 right-12 w-8 h-8 bg-ink-black rounded-full mix-blend-multiply opacity-60 blur-[1px] pointer-events-none z-40"></div>
      <div className="fixed top-48 right-8 w-4 h-4 bg-ink-black rounded-full mix-blend-multiply opacity-80 blur-[2px] pointer-events-none z-40"></div>
      <div className="fixed bottom-1/3 right-16 w-3 h-3 bg-ink-black rounded-full mix-blend-multiply opacity-90 pointer-events-none z-40"></div>
      <div className="fixed bottom-1/4 right-8 w-6 h-6 bg-ink-black rounded-full mix-blend-multiply opacity-70 blur-[1px] pointer-events-none z-40"></div>
      <div className="fixed bottom-16 right-32 w-12 h-12 bg-ink-black rounded-full mix-blend-multiply opacity-40 blur-[3px] pointer-events-none z-40"></div>
      <div className="fixed top-1/4 right-32 w-2 h-2 bg-ink-black rounded-full mix-blend-multiply opacity-50 pointer-events-none z-40"></div>

      {/* Torn Edge Graphic */}
      <div className="fixed top-0 right-0 bottom-0 w-16 md:w-32 z-50 pointer-events-none overflow-hidden drop-shadow-[-8px_0_12px_rgba(0,0,0,0.15)]">
        <svg 
          viewBox="0 0 100 1000" 
          preserveAspectRatio="none" 
          className="absolute inset-0 w-full h-full text-paper"
        >
          <path 
            fill="currentColor"
            d="M 100 0 
               L 80 0 
               Q 75 10 78 20 
               T 72 40 
               Q 85 50 80 70 
               T 75 100 
               Q 65 120 70 140 
               T 78 180 
               Q 68 200 75 240 
               T 80 300 
               Q 60 320 70 350 
               T 85 400 
               Q 75 420 80 460 
               T 65 520 
               Q 85 550 78 580 
               T 75 620 
               Q 65 650 72 700 
               T 82 780 
               Q 70 820 75 860 
               T 85 920 
               Q 70 950 80 980 
               T 75 1000 
               L 100 1000 Z" 
          />
        </svg>
      </div>
    </>
  );
}
