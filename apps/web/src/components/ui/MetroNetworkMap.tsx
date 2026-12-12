"use client";

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export interface NetworkStation {
  id: string;
  title: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  tags: string[];
  solves: number;
  solved: boolean;
  isNextStop: boolean;
  lineId: 'math' | 'dp' | 'graphs' | 'greedy';
}

interface LineDef {
  id: 'math' | 'dp' | 'graphs' | 'greedy';
  name: string;
  shortCode: string;
  color: string;
  points: [number, number][];
  labelPos: [number, number];
  trainDur: string;
}

const LINE_DEFS: LineDef[] = [
  {
    id: 'math',
    name: 'Math',
    shortCode: 'M',
    color: '#378ADD',
    points: [
      [56, 76],
      [230, 76],
      [314, 160], // 45-deg bend (Interchange 1: Math x DP)
      [510, 160], // Interchange 2: Math x Graphs
      [594, 76],  // 45-deg bend
      [804, 76],
    ],
    labelPos: [56, 48],
    trainDur: '18s',
  },
  {
    id: 'dp',
    name: 'DP',
    shortCode: 'D',
    color: '#D85A30',
    points: [
      [56, 224],
      [250, 224],
      [314, 160], // 45-deg bend (Interchange 1: Math x DP)
      [414, 260], // 45-deg bend
      [610, 260], // Interchange 3: DP x Graphs x Greedy
      [804, 260],
    ],
    labelPos: [56, 196],
    trainDur: '21s',
  },
  {
    id: 'graphs',
    name: 'Graphs',
    shortCode: 'G',
    color: '#2E8B57',
    points: [
      [370, 44],
      [486, 160], // 45-deg bend
      [510, 160], // Interchange 2: Math x Graphs
      [610, 260], // 45-deg bend (Interchange 3)
      [690, 340], // 45-deg bend
      [804, 340],
    ],
    labelPos: [388, 48],
    trainDur: '19s',
  },
  {
    id: 'greedy',
    name: 'Greedy & Arrays',
    shortCode: 'A',
    color: '#8B5CF6',
    points: [
      [56, 360],
      [330, 360],
      [430, 260], // 45-deg bend
      [610, 260], // Interchange 3
      [710, 160], // 45-deg bend
      [804, 160],
    ],
    labelPos: [56, 332],
    trainDur: '23s',
  },
];

const INTERCHANGES: { x: number; y: number; label: string }[] = [
  { x: 314, y: 160, label: 'Math · DP' },
  { x: 510, y: 160, label: 'Math · Graphs' },
  { x: 610, y: 260, label: 'DP · Graphs · Greedy' },
];

function pointsToPath(pts: [number, number][]): string {
  return pts.map(([x, y], idx) => `${idx === 0 ? 'M' : 'L'} ${x} ${y}`).join(' ');
}

function sampleAlongPath(pts: [number, number][], t: number): [number, number] {
  const segLengths: number[] = [];
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const dx = pts[i + 1][0] - pts[i][0];
    const dy = pts[i + 1][1] - pts[i][1];
    const len = Math.hypot(dx, dy);
    segLengths.push(len);
    total += len;
  }
  const target = Math.max(0, Math.min(1, t)) * total;
  let acc = 0;
  for (let i = 0; i < segLengths.length; i++) {
    const len = segLengths[i];
    if (acc + len >= target || i === segLengths.length - 1) {
      const localT = len === 0 ? 0 : (target - acc) / len;
      return [
        pts[i][0] + (pts[i + 1][0] - pts[i][0]) * localT,
        pts[i][1] + (pts[i + 1][1] - pts[i][1]) * localT,
      ];
    }
    acc += len;
  }
  return pts[pts.length - 1];
}

interface MetroNetworkMapProps {
  stations: NetworkStation[];
}

export function MetroNetworkMap({ stations }: MetroNetworkMapProps) {
  const router = useRouter();
  const [hoveredLine, setHoveredLine] = useState<string | null>(null);
  const [activeStation, setActiveStation] = useState<{
    station: NetworkStation;
    x: number;
    y: number;
    color: string;
  } | null>(null);
  const [mobileSelectedId, setMobileSelectedId] = useState<string | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const lineStations = useMemo(() => {
    return LINE_DEFS.map((line) => {
      const list = stations.filter((s) => s.lineId === line.id);
      const positioned = list.map((st, idx) => {
        // Spread stations cleanly along [0.08 .. 0.94] avoiding exact interchange overlaps when possible
        const t = list.length === 1 ? 0.22 : 0.08 + (idx / (list.length - 1)) * 0.84;
        let [x, y] = sampleAlongPath(line.points, t);

        // Nudge slightly away from interchange hubs so stations never sit directly on top of an interchange ring
        for (const hub of INTERCHANGES) {
          if (Math.hypot(x - hub.x, y - hub.y) < 22) {
            const shiftedT = Math.min(0.95, t + 0.06);
            [x, y] = sampleAlongPath(line.points, shiftedT);
          }
        }

        return {
          station: st,
          x,
          y,
          code: `${line.shortCode}${idx + 1}`,
        };
      });

      return { line, positioned };
    });
  }, [stations]);

  return (
    <div className="w-full">
      {/* Desktop / Tablet: Connected SVG Transit Map */}
      <div
        className="hidden md:block relative w-full rounded-2xl border border-[var(--cl-border)] bg-[var(--cl-surface)] overflow-hidden"
        onMouseLeave={() => {
          setHoveredLine(null);
          setActiveStation(null);
        }}
      >
        <svg
          viewBox="0 0 860 410"
          className="w-full h-auto block select-none"
          role="img"
          aria-label="CodeLine 4-line problem transit map"
        >
          {/* Subtle transit grid */}
          <defs>
            <pattern id="metro-grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path
                d="M 40 0 L 0 0 0 40"
                fill="none"
                stroke="var(--cl-border)"
                strokeWidth="0.8"
                opacity="0.55"
              />
            </pattern>
          </defs>
          <rect width="860" height="410" fill="url(#metro-grid)" />

          {/* 4 Transit Lines */}
          {lineStations.map(({ line }, idx) => {
            const pathD = pointsToPath(line.points);
            const isDimmed = hoveredLine !== null && hoveredLine !== line.id;
            return (
              <g
                key={line.id}
                style={{
                  opacity: isDimmed ? 0.2 : 1,
                  transition: 'opacity 180ms ease',
                }}
                onMouseEnter={() => setHoveredLine(line.id)}
              >
                {/* Invisible wider hit target for easy line hovering */}
                <path
                  d={pathD}
                  fill="none"
                  stroke="transparent"
                  strokeWidth="26"
                  className="cursor-pointer"
                />

                {/* Visible thick rounded metro line */}
                <path
                  id={`metro-line-${line.id}`}
                  d={pathD}
                  fill="none"
                  stroke={line.color}
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="metro-path-draw"
                  style={{ animationDelay: `${idx * 90}ms` }}
                />

                {/* Line Name Pill */}
                <g transform={`translate(${line.labelPos[0]}, ${line.labelPos[1]})`}>
                  <rect
                    x="-4"
                    y="-14"
                    width={line.name.length * 7.6 + 22}
                    height="22"
                    rx="11"
                    fill={line.color}
                  />
                  <text
                    x="7"
                    y="1"
                    fill="#FFFFFF"
                    fontSize="11"
                    fontWeight="700"
                    className="font-sans"
                  >
                    {line.name}
                  </text>
                </g>

                {/* Gliding Train */}
                {!reducedMotion && (
                  <g>
                    <circle r="5" fill="#FFFFFF" stroke={line.color} strokeWidth="2.5">
                      <animateMotion
                        dur={line.trainDur}
                        repeatCount="indefinite"
                        path={pathD}
                      />
                    </circle>
                  </g>
                )}
              </g>
            );
          })}

          {/* Interchange Stations */}
          {INTERCHANGES.map((hub, idx) => (
            <g key={idx} transform={`translate(${hub.x}, ${hub.y})`} className="pointer-events-none">
              <circle r="11" fill="var(--cl-bg)" stroke="var(--cl-text)" strokeWidth="3" />
              <circle r="4" fill="var(--cl-text)" />
            </g>
          ))}

          {/* Problem Stations */}
          {lineStations.map(({ line, positioned }, lineIdx) => {
            const isDimmed = hoveredLine !== null && hoveredLine !== line.id;
            return (
              <g
                key={`nodes-${line.id}`}
                style={{
                  opacity: isDimmed ? 0.2 : 1,
                  transition: 'opacity 180ms ease',
                }}
              >
                {positioned.map(({ station, x, y, code }, stIdx) => {
                  const popDelay = 340 + lineIdx * 60 + stIdx * 45;
                  return (
                    <g
                      key={station.id}
                      transform={`translate(${x}, ${y})`}
                      className="cursor-pointer group"
                      role="link"
                      tabIndex={0}
                      aria-label={`${station.title} (${station.difficulty})`}
                      onMouseEnter={() => {
                        setHoveredLine(line.id);
                        setActiveStation({ station, x, y, color: line.color });
                      }}
                      onFocus={() => {
                        setHoveredLine(line.id);
                        setActiveStation({ station, x, y, color: line.color });
                      }}
                      onClick={() => router.push(`/problems/${station.id}`)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          router.push(`/problems/${station.id}`);
                        }
                      }}
                    >
                      {/* Next Stop Pulse */}
                      {station.isNextStop && (
                        <circle
                          r="13"
                          fill="none"
                          stroke={line.color}
                          strokeWidth="2.5"
                          className="metro-next-ring"
                        />
                      )}

                      {/* Station Circle */}
                      <g className="metro-node-pop" style={{ animationDelay: `${popDelay}ms` }}>
                        <circle
                          r={station.isNextStop ? 9.5 : 8}
                          fill={station.solved ? line.color : 'var(--cl-bg)'}
                          stroke={line.color}
                          strokeWidth="3.5"
                          className="transition-transform duration-150 group-hover:scale-125"
                          style={{ transformOrigin: '0px 0px' }}
                        />
                        {station.solved && (
                          <path
                            d="M -3.2 0.2 L -0.8 2.6 L 3.4 -2.4"
                            fill="none"
                            stroke="#FFFFFF"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        )}
                      </g>

                      {/* Station Code (clean, non-overlapping) */}
                      <text
                        y="22"
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight="600"
                        fill="var(--cl-muted)"
                        className="font-mono pointer-events-none"
                      >
                        {code}
                      </text>
                    </g>
                  );
                })}
              </g>
            );
          })}
        </svg>

        {/* Floating Station Card on Hover */}
        {activeStation && (
          <div
            className="absolute z-20 w-64 rounded-xl border border-[var(--cl-border)] bg-[var(--cl-bg)] p-4 shadow-lg pointer-events-auto"
            style={{
              left: `clamp(12px, calc(${(activeStation.x / 860) * 100}% - 128px), calc(100% - 268px))`,
              top:
                activeStation.y > 230
                  ? `max(12px, calc(${(activeStation.y / 410) * 100}% - 168px))`
                  : `min(calc(100% - 170px), calc(${(activeStation.y / 410) * 100}% + 22px))`,
            }}
          >
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span
                className="text-[11px] font-semibold uppercase tracking-wider"
                style={{ color: activeStation.color }}
              >
                {activeStation.station.difficulty}
              </span>
              <span className="font-mono text-[11px] text-[var(--cl-muted)]">
                {activeStation.station.solves} solves
              </span>
            </div>

            <h3 className="text-sm font-bold text-[var(--cl-text)] leading-snug mb-2">
              {activeStation.station.title}
            </h3>

            {activeStation.station.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-3">
                {activeStation.station.tags.slice(0, 3).map((tag) => (
                  <span
                    key={tag}
                    className="px-2 py-0.5 rounded-full bg-[var(--cl-surface)] border border-[var(--cl-border)] text-[11px] text-[var(--cl-muted)]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            <Link
              href={`/problems/${activeStation.station.id}`}
              className="inline-flex items-center justify-center w-full py-1.5 rounded-lg bg-[var(--cl-cta-bg)] text-[var(--cl-cta-text)] text-xs font-semibold hover:opacity-90 transition-opacity"
            >
              {activeStation.station.solved ? 'Review Solution →' : 'Solve →'}
            </Link>
          </div>
        )}
      </div>

      {/* Mobile (< md): Vertical Transit Lines with Tap-to-Expand */}
      <div className="md:hidden flex flex-col gap-4">
        {lineStations.map(({ line, positioned }) => (
          <div
            key={`mob-${line.id}`}
            className="rounded-xl border border-[var(--cl-border)] bg-[var(--cl-surface)] p-4"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <span
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{ backgroundColor: line.color }}
                />
                <h3 className="text-sm font-bold text-[var(--cl-text)]">{line.name}</h3>
              </div>
              <span className="font-mono text-xs text-[var(--cl-muted)]">
                {positioned.length} {positioned.length === 1 ? 'stop' : 'stops'}
              </span>
            </div>

            {positioned.length === 0 ? (
              <p className="text-xs text-[var(--cl-muted)]">No stations on this line yet.</p>
            ) : (
              <div className="relative pl-3">
                <div
                  aria-hidden="true"
                  className="absolute left-[19px] top-2 bottom-2 w-1.5 rounded-full"
                  style={{ backgroundColor: line.color }}
                />
                <div className="flex flex-col gap-3">
                  {positioned.map(({ station }) => {
                    const expanded = mobileSelectedId === station.id;
                    return (
                      <div key={station.id} className="relative z-10 flex items-start gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            setMobileSelectedId(expanded ? null : station.id)
                          }
                          aria-expanded={expanded}
                          className="mt-0.5 w-4 h-4 rounded-full shrink-0 flex items-center justify-center cursor-pointer"
                          style={{
                            backgroundColor: station.solved ? line.color : 'var(--cl-bg)',
                            border: `3px solid ${line.color}`,
                          }}
                          aria-label={`Inspect ${station.title}`}
                        >
                          {station.solved && (
                            <span className="text-[9px] font-bold text-white leading-none">✓</span>
                          )}
                        </button>

                        <div className="min-w-0 flex-1">
                          <button
                            type="button"
                            onClick={() =>
                              setMobileSelectedId(expanded ? null : station.id)
                            }
                            className="w-full text-left flex items-center justify-between gap-2 cursor-pointer"
                          >
                            <span className="text-sm font-medium text-[var(--cl-text)] truncate">
                              {station.title}
                            </span>
                            <span className="text-xs text-[var(--cl-muted)] shrink-0">
                              {station.difficulty}
                            </span>
                          </button>

                          {expanded && (
                            <div className="mt-2 p-3 rounded-lg border border-[var(--cl-border)] bg-[var(--cl-bg)] space-y-2">
                              <div className="flex items-center justify-between text-xs text-[var(--cl-muted)]">
                                <span>{station.tags.slice(0, 3).join(' · ') || line.name}</span>
                                <span className="font-mono">{station.solves} solves</span>
                              </div>
                              <Link
                                href={`/problems/${station.id}`}
                                className="inline-flex items-center justify-center w-full py-1.5 rounded-md bg-[var(--cl-cta-bg)] text-[var(--cl-cta-text)] text-xs font-semibold"
                              >
                                Solve →
                              </Link>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
