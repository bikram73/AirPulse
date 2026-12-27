import { useEffect, useRef } from 'react';
import { AqiCategoryKey } from '../types/airpulse';

interface InteractiveAtmosphereProps {
  enabled: boolean;
  isDark: boolean;
  categoryKey: AqiCategoryKey | null;
}

interface Palette {
  primary: [number, number, number];
  secondary: [number, number, number];
  accent: [number, number, number];
}

const DARK_PALETTES: Record<AqiCategoryKey | 'neutral', Palette> = {
  neutral: {
    primary: [32, 214, 161],
    secondary: [66, 184, 255],
    accent: [99, 179, 237],
  },
  good: {
    primary: [32, 214, 161],
    secondary: [56, 189, 248],
    accent: [52, 211, 153],
  },
  satisfactory: {
    primary: [163, 217, 119],
    secondary: [32, 214, 161],
    accent: [74, 222, 128],
  },
  moderate: {
    primary: [245, 185, 66],
    secondary: [66, 184, 255],
    accent: [251, 191, 36],
  },
  poor: {
    primary: [255, 148, 77],
    secondary: [245, 185, 66],
    accent: [251, 146, 60],
  },
  'very-poor': {
    primary: [255, 112, 79],
    secondary: [255, 148, 77],
    accent: [248, 113, 113],
  },
  severe: {
    primary: [231, 71, 93],
    secondary: [255, 112, 79],
    accent: [244, 63, 94],
  },
};

const LIGHT_PALETTES: Record<AqiCategoryKey | 'neutral', Palette> = {
  neutral: {
    primary: [6, 130, 98],
    secondary: [3, 105, 161],
    accent: [13, 148, 136],
  },
  good: {
    primary: [5, 135, 102],
    secondary: [3, 105, 161],
    accent: [16, 150, 110],
  },
  satisfactory: {
    primary: [77, 124, 15],
    secondary: [5, 135, 102],
    accent: [21, 128, 61],
  },
  moderate: {
    primary: [180, 83, 9],
    secondary: [3, 105, 161],
    accent: [217, 119, 6],
  },
  poor: {
    primary: [194, 65, 12],
    secondary: [180, 83, 9],
    accent: [234, 88, 12],
  },
  'very-poor': {
    primary: [185, 28, 28],
    secondary: [194, 65, 12],
    accent: [220, 38, 38],
  },
  severe: {
    primary: [159, 18, 57],
    secondary: [185, 28, 28],
    accent: [190, 18, 60],
  },
};

const FLOW_SPEED_BY_KEY: Record<AqiCategoryKey | 'neutral', number> = {
  neutral: 1.0,
  good: 0.9,
  satisfactory: 0.95,
  moderate: 1.05,
  poor: 1.18,
  'very-poor': 1.3,
  severe: 1.42,
};

interface Particle {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  size: number;
  depth: number;
  tone: 0 | 1 | 2;
  alpha: number;
  life: number;
  maxLife: number;
  kind: 'stream' | 'mote';
}

interface Ripple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  strength: number;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpRgb(
  current: [number, number, number],
  target: [number, number, number],
  t: number,
) {
  current[0] = lerp(current[0], target[0], t);
  current[1] = lerp(current[1], target[1], t);
  current[2] = lerp(current[2], target[2], t);
}

function rgbStr(rgb: [number, number, number], alpha: number): string {
  return `rgba(${Math.round(rgb[0])}, ${Math.round(rgb[1])}, ${Math.round(rgb[2])}, ${alpha.toFixed(3)})`;
}

function isInteractiveTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest('button, a, input, select, textarea, label, [role="button"], [role="tab"]'),
  );
}

export function InteractiveAtmosphere({
  enabled,
  isDark,
  categoryKey,
}: InteractiveAtmosphereProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const auraOneRef = useRef<HTMLDivElement | null>(null);
  const auraTwoRef = useRef<HTMLDivElement | null>(null);
  const glowRef = useRef<HTMLDivElement | null>(null);
  const staticDrawRef = useRef<(() => void) | null>(null);

  const stateRef = useRef({
    enabled,
    isDark,
    key: (categoryKey ?? 'neutral') as AqiCategoryKey | 'neutral',
  });

  useEffect(() => {
    stateRef.current.enabled = enabled;
    stateRef.current.isDark = isDark;
    stateRef.current.key = (categoryKey ?? 'neutral') as AqiCategoryKey | 'neutral';
  }, [enabled, isDark, categoryKey]);

  // Update soft ambient CSS aura gradients whenever theme or AQI category changes
  useEffect(() => {
    const key = categoryKey ?? 'neutral';
    const pal = (isDark ? DARK_PALETTES : LIGHT_PALETTES)[key];
    const pAlpha = isDark ? 0.16 : 0.28;
    const sAlpha = isDark ? 0.14 : 0.24;
    const gAlpha = isDark ? 0.12 : 0.22;

    if (auraOneRef.current) {
      auraOneRef.current.style.background = `radial-gradient(circle at center, ${rgbStr(pal.primary, pAlpha)} 0%, transparent 66%)`;
    }
    if (auraTwoRef.current) {
      auraTwoRef.current.style.background = `radial-gradient(circle at center, ${rgbStr(pal.secondary, sAlpha)} 0%, transparent 66%)`;
    }
    if (glowRef.current) {
      glowRef.current.style.background = `radial-gradient(circle at center, ${rgbStr(pal.primary, gAlpha)} 0%, ${rgbStr(pal.secondary, gAlpha * 0.5)} 38%, transparent 70%)`;
    }
    staticDrawRef.current?.();
  }, [isDark, categoryKey, enabled]);

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const makeParticle = (kind: 'stream' | 'mote', randomPos = true): Particle => {
      const depth = 0.4 + Math.random() * 0.9;
      const x = randomPos ? Math.random() * width : -12;
      const y = Math.random() * height;
      const maxLife = kind === 'stream' ? 180 + Math.random() * 240 : 260 + Math.random() * 320;
      const r = Math.random();
      const tone: 0 | 1 | 2 = r < 0.46 ? 0 : r < 0.84 ? 1 : 2;
      return {
        x,
        y,
        prevX: x,
        prevY: y,
        vx: 0,
        vy: 0,
        size: kind === 'mote' ? (1.1 + Math.random() * 2.1) * depth : 0.85 + Math.random() * 0.95,
        depth,
        tone,
        alpha: kind === 'mote' ? 0.25 + Math.random() * 0.45 : 0.14 + Math.random() * 0.22,
        life: randomPos ? Math.floor(Math.random() * maxLife) : 0,
        maxLife,
        kind,
      };
    };

    const areaFactor = Math.max(0.65, Math.min(1.45, (width * height) / (1440 * 900)));
    const streamCount = Math.round(58 * areaFactor);
    const moteCount = Math.round(42 * areaFactor);
    const particles: Particle[] = [
      ...Array.from({ length: streamCount }, () => makeParticle('stream', true)),
      ...Array.from({ length: moteCount }, () => makeParticle('mote', true)),
    ];
    const motes = particles.filter((p) => p.kind === 'mote');

    const ripples: Ripple[] = [];
    const pointer = {
      x: width * 0.5,
      y: height * 0.35,
      tx: width * 0.5,
      ty: height * 0.35,
      vx: 0,
      vy: 0,
      active: false,
      lastMove: 0,
    };

    const initPal = (stateRef.current.isDark ? DARK_PALETTES : LIGHT_PALETTES)[
      stateRef.current.key
    ];
    const currentPal: Palette = {
      primary: [...initPal.primary],
      secondary: [...initPal.secondary],
      accent: [...initPal.accent],
    };

    let scrollY = window.scrollY;
    let time = 0;
    let rafId = 0;
    let paused = document.hidden;

    const handlePointerMove = (e: PointerEvent) => {
      const dx = e.clientX - pointer.tx;
      const dy = e.clientY - pointer.ty;
      pointer.vx = Math.max(-28, Math.min(28, dx));
      pointer.vy = Math.max(-28, Math.min(28, dy));
      pointer.tx = e.clientX;
      pointer.ty = e.clientY;
      pointer.active = true;
      pointer.lastMove = performance.now();

      if (glowRef.current) {
        glowRef.current.style.transform = `translate3d(${e.clientX - 240}px, ${e.clientY - 240}px, 0)`;
        glowRef.current.style.opacity = '1';
      }
    };

    const handlePointerLeave = () => {
      pointer.active = false;
      if (glowRef.current) {
        glowRef.current.style.opacity = '0';
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (isInteractiveTarget(e.target)) return;
      ripples.push({
        x: e.clientX,
        y: e.clientY,
        radius: 8,
        maxRadius: Math.min(Math.max(width, height) * 0.34, 340),
        strength: 1,
      });
      if (ripples.length > 5) ripples.shift();
    };

    const handleScroll = () => {
      scrollY = window.scrollY;
    };

    const handleVisibility = () => {
      paused = document.hidden;
      if (!paused && !prefersReduced && !rafId) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    const handleResize = () => {
      resize();
    };

    window.addEventListener('resize', handleResize, { passive: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('pointerleave', handlePointerLeave);
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);

    const drawStaticFrame = () => {
      ctx.clearRect(0, 0, width, height);
      const dark = stateRef.current.isDark;
      const pal = (dark ? DARK_PALETTES : LIGHT_PALETTES)[stateRef.current.key];
      ctx.lineCap = 'round';
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const color = p.tone === 0 ? pal.primary : p.tone === 1 ? pal.secondary : pal.accent;
        if (p.kind === 'mote') {
          ctx.beginPath();
          ctx.arc(p.x, p.y, dark ? p.size : p.size * 1.25, 0, Math.PI * 2);
          ctx.fillStyle = rgbStr(
            color,
            Math.min(0.85, p.alpha * (dark ? 0.55 : 1.05)),
          );
          ctx.fill();
        } else {
          const angle = Math.sin(p.x * 0.0022) * Math.cos(p.y * 0.0024) * 0.85;
          const len = dark ? 28 : 36;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + Math.cos(angle) * len, p.y + Math.sin(angle) * len);
          ctx.strokeStyle = rgbStr(
            color,
            Math.min(0.58, p.alpha * (dark ? 0.7 : 1.55)),
          );
          ctx.lineWidth = dark ? p.size : p.size + 0.6;
          ctx.stroke();
        }
      }
    };

    if (prefersReduced) {
      staticDrawRef.current = drawStaticFrame;
      drawStaticFrame();
      return () => {
        staticDrawRef.current = null;
        window.removeEventListener('resize', handleResize);
        window.removeEventListener('pointermove', handlePointerMove);
        document.removeEventListener('pointerleave', handlePointerLeave);
        window.removeEventListener('pointerdown', handlePointerDown);
        window.removeEventListener('scroll', handleScroll);
        document.removeEventListener('visibilitychange', handleVisibility);
      };
    }

    const draw = () => {
      if (paused) {
        rafId = 0;
        return;
      }

      time += 0.007;
      const dark = stateRef.current.isDark;
      const targetPal = (dark ? DARK_PALETTES : LIGHT_PALETTES)[stateRef.current.key];
      const speedMult = FLOW_SPEED_BY_KEY[stateRef.current.key];

      lerpRgb(currentPal.primary, targetPal.primary, 0.04);
      lerpRgb(currentPal.secondary, targetPal.secondary, 0.04);
      lerpRgb(currentPal.accent, targetPal.accent, 0.04);

      pointer.x = lerp(pointer.x, pointer.tx, 0.14);
      pointer.y = lerp(pointer.y, pointer.ty, 0.14);
      pointer.vx *= 0.88;
      pointer.vy *= 0.88;
      const pointerWarmth =
        pointer.active && performance.now() - pointer.lastMove < 4500 ? 1 : 0;

      ctx.clearRect(0, 0, width, height);

      // Update & draw subtle click air-pressure pulse ripples
      for (let r = ripples.length - 1; r >= 0; r--) {
        const rip = ripples[r];
        rip.radius += 4.6;
        rip.strength = Math.max(0, 1 - rip.radius / rip.maxRadius);
        if (rip.strength <= 0.01) {
          ripples.splice(r, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(rip.x, rip.y, rip.radius, 0, Math.PI * 2);
        ctx.strokeStyle = rgbStr(
          currentPal.primary,
          rip.strength * (dark ? 0.30 : 0.52),
        );
        ctx.lineWidth = dark ? 1.4 : 2.0;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(rip.x, rip.y, Math.max(1, rip.radius - 14), 0, Math.PI * 2);
        ctx.strokeStyle = rgbStr(
          currentPal.secondary,
          rip.strength * (dark ? 0.16 : 0.32),
        );
        ctx.lineWidth = dark ? 0.9 : 1.3;
        ctx.stroke();
      }

      // Draw gentle connecting filaments between close motes near the pointer
      const connectDist = pointerWarmth ? 142 : 108;
      const connectDistSq = connectDist * connectDist;
      for (let i = 0; i < motes.length; i++) {
        const a = motes[i];
        const adx = a.x - pointer.x;
        const ady = a.y - pointer.y;
        const nearCursor = pointerWarmth && adx * adx + ady * ady < 250 * 250;
        if (!nearCursor && i % 2 !== 0) continue;

        for (let j = i + 1; j < motes.length; j++) {
          const b = motes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dSq = dx * dx + dy * dy;
          if (dSq < connectDistSq) {
            const proximity = 1 - Math.sqrt(dSq) / connectDist;
            const fade = dark
              ? proximity * (nearCursor ? 0.24 : 0.08)
              : proximity * (nearCursor ? 0.44 : 0.20);
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = rgbStr(currentPal.secondary, fade);
            ctx.lineWidth = nearCursor ? (dark ? 0.95 : 1.3) : (dark ? 0.65 : 0.95);
            ctx.stroke();
          }
        }
      }

      // Update & draw atmospheric streamlines and suspended motes
      const scrollShift = (scrollY * 0.0007) % (Math.PI * 2);
      ctx.lineCap = 'round';

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.prevX = p.x;
        p.prevY = p.y;
        p.life += 1;

        // Smooth atmospheric laminar curl field
        const nx = p.x * 0.0018;
        const ny = p.y * 0.002 + scrollShift * 0.35;
        const angle =
          Math.sin(nx + time * 0.7) * Math.cos(ny - time * 0.55) * 1.1 +
          Math.sin((nx + ny) * 0.65 + time * 0.4) * 0.38;

        const baseSpeed = (p.kind === 'stream' ? 1.15 : 0.42) * p.depth * speedMult;
        let fx = (Math.cos(angle) * 0.85 + 0.42) * baseSpeed;
        let fy = Math.sin(angle) * baseSpeed * 0.82;

        // Pointer air-current swirl / wake
        if (pointerWarmth) {
          const dx = p.x - pointer.x;
          const dy = p.y - pointer.y;
          const dist = Math.hypot(dx, dy);
          const radius = 175;
          if (dist > 0.5 && dist < radius) {
            const influence = (1 - dist / radius) * (1 - dist / radius);
            const dirX = dx / dist;
            const dirY = dy / dist;
            // Gentle tangential swirl + outward parting + cursor drag
            fx += (dirX * 1.65 - dirY * 0.95 + pointer.vx * 0.14) * influence * p.depth;
            fy += (dirY * 1.65 + dirX * 0.95 + pointer.vy * 0.14) * influence * p.depth;
          }
        }

        // Click air-pressure ripples
        for (let r = 0; r < ripples.length; r++) {
          const rip = ripples[r];
          const dx = p.x - rip.x;
          const dy = p.y - rip.y;
          const dist = Math.hypot(dx, dy);
          const band = Math.abs(dist - rip.radius);
          if (band < 38 && dist > 1) {
            const wave = (1 - band / 38) * rip.strength * 2.8;
            fx += (dx / dist) * wave;
            fy += (dy / dist) * wave;
          }
        }

        p.vx = lerp(p.vx, fx, 0.12);
        p.vy = lerp(p.vy, fy, 0.12);
        p.x += p.vx;
        p.y += p.vy;

        // Wrap around edges gracefully
        let wrapped = false;
        if (p.x > width + 24) {
          p.x = -16;
          wrapped = true;
        } else if (p.x < -24) {
          p.x = width + 16;
          wrapped = true;
        }
        if (p.y > height + 24) {
          p.y = -16;
          wrapped = true;
        } else if (p.y < -24) {
          p.y = height + 16;
          wrapped = true;
        }
        if (wrapped || p.life > p.maxLife) {
          const reset = makeParticle(p.kind, p.life > p.maxLife);
          p.x = wrapped ? p.x : reset.x;
          p.y = wrapped ? p.y : reset.y;
          p.prevX = p.x;
          p.prevY = p.y;
          p.life = 0;
        }

        // Smooth fade in / fade out over particle life
        const lifeT = p.life / p.maxLife;
        const lifeFade =
          lifeT < 0.15 ? lifeT / 0.15 : lifeT > 0.85 ? (1 - lifeT) / 0.15 : 1;
        const color =
          p.tone === 0
            ? currentPal.primary
            : p.tone === 1
              ? currentPal.secondary
              : currentPal.accent;

        const baseAlpha = p.alpha * lifeFade * (dark ? 1 : 1.75);

        if (p.kind === 'stream') {
          const tailScale = (dark ? 9.5 : 13.0) * p.depth;
          ctx.beginPath();
          ctx.moveTo(p.x - p.vx * tailScale, p.y - p.vy * tailScale);
          ctx.lineTo(p.x, p.y);
          ctx.strokeStyle = rgbStr(
            color,
            Math.min(dark ? 0.42 : 0.56, baseAlpha),
          );
          ctx.lineWidth = dark ? p.size : p.size + 0.55;
          ctx.stroke();
        } else {
          const dotRadius = dark ? p.size : p.size * 1.22;
          // Soft ambient halo for closer motes
          if (p.depth > (dark ? 0.95 : 0.72)) {
            ctx.beginPath();
            ctx.arc(p.x, p.y, dotRadius * 2.9, 0, Math.PI * 2);
            ctx.fillStyle = rgbStr(color, Math.min(0.28, baseAlpha * (dark ? 0.14 : 0.18)));
            ctx.fill();
          }
          ctx.beginPath();
          ctx.arc(p.x, p.y, dotRadius, 0, Math.PI * 2);
          ctx.fillStyle = rgbStr(color, Math.min(0.85, baseAlpha * (dark ? 1.15 : 0.95)));
          ctx.fill();
        }
      }

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('pointerleave', handlePointerLeave);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('scroll', handleScroll);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 overflow-hidden pointer-events-none select-none"
    >
      {/* Subtle drifting atmospheric aura blobs tuned to live AQI category */}
      <div
        ref={auraOneRef}
        className={`atmosphere-drift-a absolute -top-[18%] -left-[12%] w-[58vw] h-[58vw] max-w-[780px] max-h-[780px] rounded-full blur-3xl will-change-transform ${
          isDark ? '' : 'mix-blend-multiply'
        }`}
      />
      <div
        ref={auraTwoRef}
        className={`atmosphere-drift-b absolute -bottom-[20%] -right-[10%] w-[54vw] h-[54vw] max-w-[720px] max-h-[720px] rounded-full blur-3xl will-change-transform ${
          isDark ? '' : 'mix-blend-multiply'
        }`}
      />

      {/* Subtle architectural coordinate grid mask */}
      <div className="atmosphere-grid absolute inset-0" />

      {/* Cursor-following ambient halo */}
      <div
        ref={glowRef}
        className={`fixed top-0 left-0 w-[480px] h-[480px] rounded-full opacity-0 transition-opacity duration-500 will-change-transform ${
          isDark ? '' : 'mix-blend-multiply'
        }`}
      />

      {/* Interactive wind & particulate streamline canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 block" />
    </div>
  );
}
