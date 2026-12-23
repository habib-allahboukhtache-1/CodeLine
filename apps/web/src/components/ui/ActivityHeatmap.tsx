import React from 'react';

interface ActivityHeatmapProps {
  title?: string;
  subtitle?: string;
  data?: number[];
}

export function ActivityHeatmap({ title = "ACTIVITY HEATMAP", subtitle = "12 MONTHS OF COMPETITION", data }: ActivityHeatmapProps) {
  // Use provided data or generate mock data for 52 weeks * 7 days.
  // The mock is a deterministic hash of the day index: calling Math.random()
  // during render would repaint the whole heatmap on every re-render.
  const days = data || [...Array(52 * 7).keys()].map((i) => {
    const r = Math.abs(Math.sin(i * 127.1 + 311.7)) % 1;
    if (r < 0.5) return 0;
    if (r < 0.7) return 1;
    if (r < 0.85) return 2;
    if (r < 0.95) return 3;
    return 4;
  });

  return (
    <div className="w-full flex flex-col py-8 border-b border-ink-black bg-paper">
      <div className="mb-4 font-mono text-sm uppercase tracking-wider text-ink-black px-4 md:px-8">
        <div>{title}</div>
        <div>{subtitle}</div>
      </div>
      
      <div className="flex overflow-x-auto px-4 md:px-8 pb-2">
        <div className="grid grid-rows-7 grid-flow-col gap-1 min-w-max">
          {days.map((intensity, i) => (
            <div 
              key={i} 
              className={`w-3 h-3 md:w-3.5 md:h-3.5 rounded-[1px] ${
                intensity === 0 ? 'bg-ink-black/10' :
                intensity === 1 ? 'bg-stamp-green/40' :
                intensity === 2 ? 'bg-stamp-green/60' :
                intensity === 3 ? 'bg-stamp-green/80' :
                'bg-stamp-green'
              }`}
            />
          ))}
        </div>
      </div>

      <div className="mt-4 flex items-center font-mono text-xs text-ink-black px-4 md:px-8">
        <span className="mr-2 uppercase">Color Intensity</span>
        <div className="flex gap-1">
          <div className="w-3 h-3 rounded-[1px] bg-ink-black/10" />
          <div className="w-3 h-3 rounded-[1px] bg-stamp-green/40" />
          <div className="w-3 h-3 rounded-[1px] bg-stamp-green/60" />
          <div className="w-3 h-3 rounded-[1px] bg-stamp-green/80" />
          <div className="w-3 h-3 rounded-[1px] bg-stamp-green" />
        </div>
      </div>
    </div>
  );
}
