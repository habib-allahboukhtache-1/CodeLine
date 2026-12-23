"use client";

import React, { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';

export interface UniverseTopic {
  id: number;
  name: string;
  color: string;
  center: [number, number, number];
}

export interface UniverseStar {
  id: string;
  title: string;
  topicIndex: number;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  solved: boolean;
  solves: number;
  pos: [number, number, number];
}

export const UNIVERSE_TOPICS: UniverseTopic[] = [
  { id: 0, name: 'Math', color: '#4f9dff', center: [-245, -165, 0] },
  { id: 1, name: 'Dynamic programming', color: '#ff7a4d', center: [235, -145, 70] },
  { id: 2, name: 'Graphs', color: '#35d39a', center: [215, 135, -100] },
  { id: 3, name: 'Greedy and arrays', color: '#b084ff', center: [-215, 145, 100] },
];

interface UniverseCanvasProps {
  stars: UniverseStar[];
  selectedId: string | null;
  focusedTopic: number;
  lightMode: boolean;
  flyToStarId: string | null;
  onSelectStar: (star: UniverseStar | null) => void;
  onFlyComplete: () => void;
}

export function UniverseCanvas({
  stars,
  selectedId,
  focusedTopic,
  lightMode,
  flyToStarId,
  onSelectStar,
  onFlyComplete,
}: UniverseCanvasProps) {
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const propsRef = useRef({
    stars,
    selectedId,
    focusedTopic,
    lightMode,
    onSelectStar,
    onFlyComplete,
    router,
  });
  // Sync after render instead of writing the ref during render (React forbids
  // accessing refs while rendering).
  useEffect(() => {
    propsRef.current = {
      stars,
      selectedId,
      focusedTopic,
      lightMode,
      onSelectStar,
      onFlyComplete,
      router,
    };
  });

  const cameraRef = useRef({
    ry: 0,
    rx: -0.15,
    goal: null as number | null,
    drag: null as [number, number] | null,
    moved: 0,
    mx: -999,
    my: -999,
    hovStar: null as UniverseStar | null,
  });

  useEffect(() => {
    if (!flyToStarId) return;
    const target = stars.find((s) => s.id === flyToStarId);
    if (!target) return;
    const cam = cameraRef.current;
    let angle = Math.atan2(target.pos[0], target.pos[2]) + Math.PI;
    angle += Math.round((cam.ry - angle) / (Math.PI * 2)) * (Math.PI * 2);
    cam.goal = angle;
  }, [flyToStarId, stars]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let still = mq.matches;
    const handleMotionChange = (e: MediaQueryListEvent) => {
      still = e.matches;
    };
    mq.addEventListener('change', handleMotionChange);

    const dust: [number, number, number, number][] = Array.from({ length: 420 }, () => [
      (Math.random() - 0.5) * 1600,
      (Math.random() - 0.5) * 1100,
      (Math.random() - 0.5) * 1400,
      Math.random() * 1.4 + 0.3,
    ]);

    let shootingStar: {
      x: number;
      y: number;
      vx: number;
      vy: number;
      life: number;
      maxLife: number;
    } | null = null;
    let nextShootAt = performance.now() + 3500;

    let width = 0;
    let height = 0;
    let isVisible = true;
    let rafId = 0;

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    window.addEventListener('resize', resize);
    resize();

    const project = ([a, b, c]: [number, number, number]): [number, number, number] => {
      const { ry, rx } = cameraRef.current;
      const X = a * Math.cos(ry) - c * Math.sin(ry);
      const Z = a * Math.sin(ry) + c * Math.cos(ry);
      const Y = b * Math.cos(rx) - Z * Math.sin(rx);
      const D = b * Math.sin(rx) + Z * Math.cos(rx);
      const f = 900 / (900 + Math.max(D, -600));
      const wide = width > 760;
      const scale = wide ? Math.min(1.28, width / 1060) : width / 600;
      return [width * (wide ? 0.63 : 0.5) + X * f * scale, height * (wide ? 0.5 : 0.54) + Y * f * scale, f];
    };

    const draw = (t: number) => {
      if (!isVisible) {
        rafId = 0;
        return;
      }

      const cam = cameraRef.current;
      const { stars: curStars, selectedId: curSelId, focusedTopic: curFocus, lightMode: isLight } = propsRef.current;

      ctx.clearRect(0, 0, width, height);

      if (cam.goal !== null) {
        const diff = cam.goal - cam.ry;
        cam.ry += diff * 0.07;
        if (Math.abs(diff) < 0.01) {
          cam.goal = null;
          propsRef.current.onFlyComplete();
        }
      } else if (!cam.drag && !curSelId && !still) {
        cam.ry += 0.0011;
      }

      // Background dust stars
      ctx.fillStyle = isLight ? '#8f97bd' : '#cdd4ff';
      for (const s of dust) {
        const [sx, sy, f] = project([s[0], s[1], s[2]]);
        ctx.globalAlpha = Math.max(0, f - 0.45) * 0.7;
        ctx.beginPath();
        ctx.arc(sx, sy, s[3] * f, 0, Math.PI * 2);
        ctx.fill();
      }

      // Occasional shooting star
      if (!still) {
        if (!shootingStar && t >= nextShootAt && width > 0) {
          shootingStar = {
            x: width * (0.25 + Math.random() * 0.6),
            y: height * (0.08 + Math.random() * 0.25),
            vx: -7 - Math.random() * 3,
            vy: 3.5 + Math.random() * 2,
            life: 0,
            maxLife: 34,
          };
          nextShootAt = t + 4500 + Math.random() * 4500;
        }
        if (shootingStar) {
          shootingStar.x += shootingStar.vx;
          shootingStar.y += shootingStar.vy;
          shootingStar.life += 1;
          const alpha = 1 - shootingStar.life / shootingStar.maxLife;
          ctx.globalAlpha = Math.max(0, alpha * 0.85);
          ctx.strokeStyle = isLight ? '#4f9dff' : '#ffffff';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(shootingStar.x, shootingStar.y);
          ctx.lineTo(shootingStar.x - shootingStar.vx * 6, shootingStar.y - shootingStar.vy * 6);
          ctx.stroke();
          if (shootingStar.life >= shootingStar.maxLife) {
            shootingStar = null;
          }
        }
      }

      const projected = curStars.map((st) => project(st.pos));

      // Constellation lines, traveling pulses, and topic labels
      UNIVERSE_TOPICS.forEach((topic, tIdx) => {
        const indices = curStars
          .map((st, idx) => (st.topicIndex === tIdx ? idx : -1))
          .filter((idx) => idx >= 0);
        const on = curFocus < 0 || curFocus === tIdx;

        ctx.strokeStyle = topic.color;
        for (let k = 1; k < indices.length; k++) {
          const a = projected[indices[k - 1]];
          const b = projected[indices[k]];
          ctx.globalAlpha = on ? 0.6 : 0.12;
          ctx.lineWidth = 1.7;
          ctx.beginPath();
          ctx.moveTo(a[0], a[1]);
          ctx.lineTo(b[0], b[1]);
          ctx.stroke();

          if (!still && on) {
            const u = (t / 2600 + k * 0.3 + tIdx * 0.2) % 1;
            ctx.globalAlpha = 1;
            ctx.fillStyle = topic.color;
            ctx.beginPath();
            ctx.arc(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, 2.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Topic name positioned clear of the constellation's edges (above highest star)
        const [cx, cy] = project(topic.center);
        const minY = indices.length > 0 ? Math.min(...indices.map((idx) => projected[idx][1])) : cy;
        const avgX =
          indices.length > 0
            ? indices.reduce((sum, idx) => sum + projected[idx][0], 0) / indices.length
            : cx;
        ctx.globalAlpha = on ? 0.92 : 0.28;
        ctx.fillStyle = isLight ? '#12142b' : '#f2f4ff';
        ctx.font = '700 11px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(topic.name.toUpperCase(), avgX, Math.max(24, minY - 26));
      });

      // Problem stars
      cam.hovStar = null;
      curStars.forEach((st, idx) => {
        const [sx, sy, f] = projected[idx];
        const col = UNIVERSE_TOPICS[st.topicIndex]?.color || '#4f9dff';
        const on = curFocus < 0 || curFocus === st.topicIndex;
        const near = Math.hypot(cam.mx - sx, cam.my - sy) < 22;
        if (near && on) cam.hovStar = st;

        const hi = near || curSelId === st.id;
        const r = (hi ? 10.5 : 7) * f;
        const glow = r * (st.solved ? 6 : 3.2) * (1 + (still ? 0 : Math.sin(t / 500 + idx) * 0.12));

        const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, glow);
        grad.addColorStop(0, col + (st.solved ? 'ee' : '77'));
        grad.addColorStop(1, col + '00');
        ctx.globalAlpha = on ? 1 : 0.15;
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(sx, sy, glow, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = st.solved ? '#ffffff' : isLight ? '#ffffff' : '#0b0d1d';
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        if (hi) {
          ctx.fillStyle = isLight ? '#12142b' : '#ffffff';
          ctx.font = '600 13px Inter, system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(st.title, sx, sy - r - 22);
          ctx.fillStyle = col;
          ctx.font = '600 11px Inter, system-ui, sans-serif';
          ctx.fillText(st.difficulty, sx, sy - r - 8);
        }
      });

      ctx.globalAlpha = 1;
      canvas.style.cursor = cam.hovStar ? 'pointer' : cam.drag ? 'grabbing' : 'grab';
      rafId = requestAnimationFrame(draw);
    };

    // Pause canvas RAF when scrolled off-screen
    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        const nowVisible = entry.isIntersecting;
        if (nowVisible && !isVisible) {
          isVisible = true;
          if (!rafId) rafId = requestAnimationFrame(draw);
        } else if (!nowVisible) {
          isVisible = false;
          if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
          }
        }
      },
      { threshold: 0.05 }
    );
    io.observe(canvas);

    rafId = requestAnimationFrame(draw);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      io.disconnect();
      window.removeEventListener('resize', resize);
      mq.removeEventListener('change', handleMotionChange);
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const cam = cameraRef.current;
    cam.drag = [e.clientX, e.clientY];
    cam.moved = 0;
    cam.goal = null;
    cam.mx = e.nativeEvent.offsetX;
    cam.my = e.nativeEvent.offsetY;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const cam = cameraRef.current;
    cam.mx = e.nativeEvent.offsetX;
    cam.my = e.nativeEvent.offsetY;
    if (cam.drag) {
      cam.ry += (e.clientX - cam.drag[0]) * 0.005;
      cam.rx = Math.max(-0.8, Math.min(0.8, cam.rx + (e.clientY - cam.drag[1]) * 0.004));
      cam.moved += Math.abs(e.clientX - cam.drag[0]) + Math.abs(e.clientY - cam.drag[1]);
      cam.drag = [e.clientX, e.clientY];
    }
  };

  const handlePointerUp = () => {
    const cam = cameraRef.current;
    if (cam.moved < 6) {
      if (cam.hovStar) {
        if (!cam.hovStar.id.startsWith('demo-')) {
          propsRef.current.router.push(`/problems/${cam.hovStar.id}`);
        } else {
          propsRef.current.onSelectStar(cam.hovStar);
        }
      } else {
        propsRef.current.onSelectStar(null);
      }
    }
    cam.drag = null;
  };

  const handlePointerCancel = () => {
    cameraRef.current.drag = null;
  };

  const handlePointerLeave = () => {
    if (!cameraRef.current.drag) {
      cameraRef.current.mx = -999;
      cameraRef.current.my = -999;
    }
  };

  return (
    <canvas
      ref={canvasRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onPointerLeave={handlePointerLeave}
      className="absolute inset-0 w-full h-full touch-pan-y select-none"
      aria-label="Interactive 3D CodeLine constellation map"
    />
  );
}
